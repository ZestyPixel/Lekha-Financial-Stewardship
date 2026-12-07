const Asset = require("../models/assets");
const Transaction = require("../models/transactions");
const Investment = require("../models/investment");
const Sip = require("../models/sip");
const { lookupFundByName } = require("./amfiService");

const ASSET_TYPE_MAP = {
  MutualFund: "Mutual Funds",
  Stocks: "Stocks",
};

function resolveAssetBucket(assetType) {
  return ASSET_TYPE_MAP[assetType] || "Gold";
}

async function applyLumpsumBalances(userId, payload) {
  const { amount, assetType } = payload;
  await Asset.findOneAndUpdate(
    { userId, type: resolveAssetBucket(assetType) },
    { $inc: { currentValue: amount } },
  );
  await Asset.findOneAndUpdate(
    { userId, type: "Bank Account" },
    { $inc: { currentValue: -amount } },
  );
}

async function applySipBalances(userId, payload) {
  const { amount, assetType } = payload;
  await Asset.findOneAndUpdate(
    { userId, type: resolveAssetBucket(assetType) },
    { $inc: { currentValue: amount } },
  );
  await Asset.findOneAndUpdate(
    { userId, type: "Bank Account" },
    { $inc: { currentValue: -amount } },
  );
}

async function applyTransferWithdrawBalances(userId, payload) {
  const { transactionType, amount, sourceType } = payload;
  if (transactionType === "Transfer" || transactionType === "MakeTransaction") {
    await Asset.findOneAndUpdate(
      { userId, type: "Bank Account" },
      { $inc: { currentValue: -amount } },
    );
  } else {
    await Asset.findOneAndUpdate(
      { userId, type: resolveAssetBucket(sourceType) },
      { $inc: { currentValue: -amount } },
    );
    await Asset.findOneAndUpdate(
      { userId, type: "Bank Account" },
      { $inc: { currentValue: amount } },
    );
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
}

async function executeTransferWithdraw({
  userId,
  payload,
  securityDecision,
  riskScore,
  riskReasons,
}) {
  const { transactionType, amount, sourceType, category, investmentId } =
    payload;

  await applyTransferWithdrawBalances(userId, payload);

  if (transactionType === "Redeem" && investmentId) {
    const investment = await Investment.findById(investmentId);
    if (investment) {
      investment.redeemedAmount += amount;
      investment.status =
        investment.redeemedAmount >= investment.currentValue
          ? "Redeemed"
          : "PartiallyRedeemed";
      await investment.save();
    }
  }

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
    fundName: payload.fundName,
    assetType: payload.assetType || sourceType,
    status: "Completed",
    riskScore,
    riskReasons,
    securityDecision,
  });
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
  executeLumpsum,
  executeSip,
  executeTransferWithdraw,
  executeTransactionByRoute,
};
