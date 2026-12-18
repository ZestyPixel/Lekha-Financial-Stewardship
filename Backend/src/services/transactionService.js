const Asset = require("../models/assets");
const Transaction = require("../models/transactions");
const Investment = require("../models/investment");
const Sip = require("../models/sip");
const { lookupFundByName } = require("./amfiService");
const { calculateAndSaveScore } = require("./scoreService");

const ASSET_TYPE_MAP = {
  MutualFund: "Mutual Funds",
  Stocks: "Stocks",
};

function resolveAssetBucket(assetType) {
  return ASSET_TYPE_MAP[assetType] || "Gold";
}

async function verifyBankBalance(userId, requiredAmount) {
  const bankAsset = await Asset.findOne({ userId, type: "Bank Account" });
  const available = bankAsset?.currentValue ?? 0;
  const amount = Number(requiredAmount);
  if (available < amount) {
    return {
      ok: false,
      error: `Insufficient bank balance. Available: ₹${available.toLocaleString("en-IN")}, Required: ₹${amount.toLocaleString("en-IN")}.`,
    };
  }
  return { ok: true, available };
}

async function applyLumpsumBalances(userId, payload) {
  const { amount, assetType } = payload;
  const balanceCheck = await verifyBankBalance(userId, amount);
  if (!balanceCheck.ok) {
    const err = new Error(balanceCheck.error);
    err.statusCode = 400;
    throw err;
  }

  await Asset.findOneAndUpdate(
    { userId, type: resolveAssetBucket(assetType) },
    { $inc: { currentValue: amount } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
  await Asset.findOneAndUpdate(
    { userId, type: "Bank Account" },
    { $inc: { currentValue: -amount } },
  );
}

async function applySipBalances(userId, payload) {
  const { amount, assetType } = payload;
  const balanceCheck = await verifyBankBalance(userId, amount);
  if (!balanceCheck.ok) {
    const err = new Error(balanceCheck.error);
    err.statusCode = 400;
    throw err;
  }

  await Asset.findOneAndUpdate(
    { userId, type: resolveAssetBucket(assetType) },
    { $inc: { currentValue: amount } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
  await Asset.findOneAndUpdate(
    { userId, type: "Bank Account" },
    { $inc: { currentValue: -amount } },
  );
}

async function applyTransferWithdrawBalances(userId, payload) {
  const { transactionType, amount, sourceType, investmentId } = payload;
  if (transactionType === "Transfer" || transactionType === "MakeTransaction") {
    const balanceCheck = await verifyBankBalance(userId, amount);
    if (!balanceCheck.ok) {
      const err = new Error(balanceCheck.error);
      err.statusCode = 400;
      throw err;
    }

    await Asset.findOneAndUpdate(
      { userId, type: "Bank Account" },
      { $inc: { currentValue: -amount } },
    );
  } else {
    let investment = null;
    if (transactionType === "Redeem" && investmentId) {
      investment = await Investment.findOne({ _id: investmentId, userId });
      if (!investment || investment.status === "Redeemed") {
        const err = new Error("Invalid or already redeemed investment.");
        err.statusCode = 400;
        throw err;
      }
      const redeemableAmount =
        investment.currentValue - investment.redeemedAmount;
      if (amount > redeemableAmount) {
        const err = new Error(
          `Cannot redeem more than ₹${redeemableAmount}. Available: ₹${redeemableAmount} of ₹${investment.currentValue} invested.`,
        );
        err.statusCode = 400;
        throw err;
      }
    }

    const effectiveSource = investment ? investment.assetType : sourceType;
    const targetBucket = resolveAssetBucket(effectiveSource);
    const sourceAsset = await Asset.findOne({ userId, type: targetBucket });
    if (sourceAsset) {
      sourceAsset.currentValue = Math.max(0, sourceAsset.currentValue - amount);
      await sourceAsset.save();
    }
    await Asset.findOneAndUpdate(
      { userId, type: "Bank Account" },
      { $inc: { currentValue: amount } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );

    if (investment) {
      investment.redeemedAmount += amount;
      investment.status =
        investment.redeemedAmount >= investment.currentValue
          ? "Redeemed"
          : "PartiallyRedeemed";
      await investment.save();
    }
  }
}

async function createLumpsumInvestment(userId, payload) {
  const investmentData = {
    userId,
    fundName: payload.fundName,
    assetType: payload.assetType,
    amountInvested: payload.amount,
    currentValue: payload.amount,
    purchaseDate: payload.purchaseDate || new Date(),
  };

  if (payload.assetType === "MutualFund") {
    const mfData = await lookupFundByName(payload.fundName);
    if (mfData && mfData.nav > 0) {
      investmentData.schemeCode = mfData.schemeCode;
      investmentData.isin = mfData.isin;
      investmentData.schemeName = mfData.schemeName;
      investmentData.navAtPurchase = mfData.nav;
      investmentData.unitsPurchased = parseFloat(
        (payload.amount / mfData.nav).toFixed(4),
      );
    }
  }

  await Investment.create(investmentData);
}

async function executeLumpsum({
  userId,
  payload,
  securityDecision,
  riskScore,
  riskReasons,
}) {
  await applyLumpsumBalances(userId, payload);

  await Transaction.create({
    userId,
    type: "Lumpsum",
    amount: payload.amount,
    category: "Investment",
    fundName: payload.fundName,
    assetType: payload.assetType,
    status: "Completed",
    riskScore,
    riskReasons,
    securityDecision,
  });

  await createLumpsumInvestment(userId, payload);
  await calculateAndSaveScore(userId);
}

async function executeSip({
  userId,
  payload,
  securityDecision,
  riskScore,
  riskReasons,
}) {
  await applySipBalances(userId, payload);

  await Transaction.create({
    userId,
    type: "SIP",
    amount: payload.amount,
    category: "Investment",
    fundName: payload.fundName,
    assetType: payload.assetType,
    status: "Completed",
    riskScore,
    riskReasons,
    securityDecision,
  });

  await Sip.create({
    userId,
    fundName: payload.fundName,
    assetType: payload.assetType,
    monthlyAmount: payload.amount,
    sipDate: payload.sipDate || 1,
  });

  await calculateAndSaveScore(userId);
}

async function executeTransferWithdraw({
  userId,
  payload,
  securityDecision,
  riskScore,
  riskReasons,
}) {
  const { transactionType, amount, sourceType, category, description } = payload;

  await applyTransferWithdrawBalances(userId, payload);

  const txnType =
    transactionType === "Transfer"
      ? "Transfer"
      : transactionType === "MakeTransaction"
        ? "Expense"
        : "Withdraw";

  const txnCategory =
    transactionType === "Transfer"
      ? "Transfer"
      : transactionType === "MakeTransaction"
        ? category
        : "Redemption";

  await Transaction.create({
    userId,
    type: txnType,
    amount,
    category: txnCategory,
    description,
    fundName: payload.fundName,
    assetType: payload.assetType || sourceType,
    status: "Completed",
    riskScore,
    riskReasons,
    securityDecision,
  });

  await calculateAndSaveScore(userId);
}

const ROUTE_EXECUTORS = {
  "/addlumpsum": executeLumpsum,
  "/addsip": executeSip,
  "/transferwithdraw": executeTransferWithdraw,
};

async function executeTransactionByRoute({
  userId,
  route,
  payload,
  securityDecision,
  riskScore,
  riskReasons,
}) {
  const executor = ROUTE_EXECUTORS[route];
  if (!executor) {
    throw new Error("Unknown transaction type.");
  }
  await executor({ userId, payload, securityDecision, riskScore, riskReasons });
}

module.exports = {
  ROUTE_EXECUTORS,
  verifyBankBalance,
  executeLumpsum,
  executeSip,
  executeTransferWithdraw,
  executeTransactionByRoute,
};
