const User = require("../models/user");
const Investment = require("../models/investment");
const Sip = require("../models/sip");
const Transaction = require("../models/transactions");
const { getNavBatch } = require("../services/amfiService");
const { isDuressSession } = require("../services/duressService");
const { sendSecurityEmail } = require("../middlewares/securityMiddleware");
const { verifyOtp } = require("../services/otpService");
const {
  trustCurrentDevice,
  updateTransactionBaseline,
} = require("../services/deviceTrustService");
const {
  verifyBankBalance,
  executeTransactionByRoute,
} = require("../services/transactionService");

async function getInvestments(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json([]);
    }

    const investments = await Investment.find({ userId: req.userId }).sort({
      createdAt: -1,
    });
    const investmentData = investments.map((inv) => inv.toObject());

    const mfInvestments = investmentData.filter(
      (inv) =>
        inv.assetType === "MutualFund" && inv.schemeCode && inv.unitsPurchased,
    );
    const schemeCodes = [
      ...new Set(mfInvestments.map((inv) => inv.schemeCode)),
    ];

    if (schemeCodes.length > 0) {
      const navMap = await getNavBatch(schemeCodes);

      for (const inv of investmentData) {
        if (
          inv.assetType === "MutualFund" &&
          inv.schemeCode &&
          inv.unitsPurchased
        ) {
          const latestNav = navMap.get(inv.schemeCode);
          if (latestNav) {
            const activeUnits =
              inv.unitsPurchased -
              (inv.redeemedAmount || 0) / (inv.navAtPurchase || 1);
            inv.latestNav = latestNav;
            inv.liveValue = parseFloat((activeUnits * latestNav).toFixed(2));
            inv.absoluteReturns = parseFloat(
              (
                inv.liveValue -
                (inv.amountInvested - (inv.redeemedAmount || 0))
              ).toFixed(2),
            );
            const invested = inv.amountInvested - (inv.redeemedAmount || 0);
            inv.returnsPercent =
              invested > 0
                ? parseFloat(
                    ((inv.absoluteReturns / invested) * 100).toFixed(2),
                  )
                : 0;
          }
        }
      }
    }

    return res.json(investmentData);
  } catch (err) {
    console.error("Failed to fetch investments:", err);
    return res.status(500).json({ error: "Failed to fetch investments" });
  }
}

async function getSips(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json([]);
    }
    const sips = await Sip.find({ userId: req.userId }).sort({ createdAt: -1 });
    return res.json(sips);
  } catch {
    return res.status(500).json({ error: "Failed to fetch SIPs" });
  }
}

async function updateSipStatus(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const sip = await Sip.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: { status: req.body.status } },
      { returnDocument: "after", runValidators: true },
    );
    if (!sip) {
      return res.status(404).json({ success: false, error: "SIP not found" });
    }
    return res.json({ success: true, sip });
  } catch (err) {
    console.error("Failed to update SIP status:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to update SIP status" });
  }
}

async function deleteSip(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const sip = await Sip.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!sip) {
      return res.status(404).json({ success: false, error: "SIP not found" });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error("Failed to delete SIP:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to delete SIP" });
  }
}

async function getActiveInvestments(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json([]);
    }
    const investments = await Investment.find({
      userId: req.userId,
      status: { $in: ["Active", "PartiallyRedeemed"] },
    }).sort({ createdAt: -1 });
    return res.json(investments);
  } catch {
    return res
      .status(500)
      .json({ error: "Failed to fetch active investments" });
  }
}

async function verifyPinAndDuress({
  req,
  res,
  user,
  txType,
  txCategory,
  assetType,
}) {
  const { pin } = req.body;
  if (user.duressPin) {
    const isDuress = await user.compareDuressPin(pin);
    if (isDuress) {
      await Transaction.create({
        userId: user._id,
        type: txType,
        amount: req.body.amount,
        category: txCategory,
        fundName: req.body.fundName,
        assetType,
        status: "Fake-Success",
        isDuress: true,
        riskScore: 0,
        riskReasons: [],
        securityDecision: "ALLOW",
      });
      res.json({
        success: true,
        security: { decision: "ALLOW", reasons: [], riskScore: 0 },
      });
      return { proceed: false };
    }
  }

  const compare = await user.comparePassword(pin);
  if (!compare) {
    req.security.reasons.push("Wrong Password");
    req.security.decision = "BLOCK";
    res.status(401).json({
      error: "Invalid credentials",
      security: req.security,
    });
    return { proceed: false };
  }

  return { proceed: true };
}

async function handleRiskGate({
  req,
  res,
  userId,
  txType,
  txCategory,
  assetType,
}) {
  if (req.security.decision === "BLOCK") {
    await Transaction.create({
      userId,
      type: txType,
      amount: req.body.amount,
      category: txCategory,
      fundName: req.body.fundName,
      assetType,
      status: "Blocked",
      riskScore: req.security.riskScore,
      riskReasons: req.security.reasons,
      securityDecision: "BLOCK",
    });
    await sendSecurityEmail({
      userId,
      security: req.security,
      route: req.originalUrl,
      payload: req.body,
    });
    res.status(403).json({
      success: false,
      blocked: true,
      error: "Transaction blocked due to high security risk.",
      security: req.security,
    });
    return { proceed: false };
  }

  if (req.security.decision === "WARN") {
    await sendSecurityEmail({
      userId,
      security: req.security,
      route: req.originalUrl,
      payload: req.body,
    });
    res.json({
      success: false,
      otpRequired: true,
      security: req.security,
      message: "We've emailed a verification code to confirm this transaction.",
    });
    return { proceed: false };
  }

  return { proceed: true };
}

async function processWealthRoute({
  req,
  res,
  route,
  txType,
  txCategory,
  assetType,
  preValidate,
}) {
  try {
    const userId = req.userId;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    const authCheck = await verifyPinAndDuress({
      req,
      res,
      user,
      txType,
      txCategory,
      assetType,
    });
    if (!authCheck.proceed) return;

    if (preValidate) {
      const validationOk = await preValidate(req, res, userId);
      if (!validationOk) return;
    }

    const gateCheck = await handleRiskGate({
      req,
      res,
      userId,
      txType,
      txCategory,
      assetType,
    });
    if (!gateCheck.proceed) return;

    await executeTransactionByRoute({
      userId,
      route,
      payload: req.body,
      securityDecision: req.security.decision,
      riskScore: req.security.riskScore,
      riskReasons: req.security.reasons,
    });

    updateTransactionBaseline(user, req.body.amount);
    await user.save();

    await sendSecurityEmail({
      userId,
      security: req.security,
      route: req.originalUrl,
      payload: req.body,
    });

    return res.json({
      success: true,
      security: req.security,
    });
  } catch (err) {
    console.error(`Error in ${route}:`, err);
    return res
      .status(err.statusCode || 500)
      .json({ error: err.message || "Transaction failed" });
  }
}

async function ensureSufficientBankBalance(request, response, userId) {
  const check = await verifyBankBalance(userId, request.body.amount);
  if (!check.ok) {
    response.status(400).json({ success: false, error: check.error });
    return false;
  }
  return true;
}

async function addLumpsum(req, res) {
  return processWealthRoute({
    req,
    res,
    route: "/addlumpsum",
    txType: "Lumpsum",
    txCategory: "Investment",
    assetType: req.body.assetType,
    preValidate: ensureSufficientBankBalance,
  });
}

async function addSip(req, res) {
  return processWealthRoute({
    req,
    res,
    route: "/addsip",
    txType: "SIP",
    txCategory: "Investment",
    assetType: req.body.assetType,
    preValidate: ensureSufficientBankBalance,
  });
}

async function transferWithdraw(req, res) {
  const { transactionType, category, sourceType, assetType } = req.body;
  const txType =
    transactionType === "Transfer"
      ? "Transfer"
      : transactionType === "MakeTransaction"
        ? "Expense"
        : "Withdraw";
  const txCategory =
    transactionType === "Transfer"
      ? "Transfer"
      : transactionType === "MakeTransaction"
        ? category
        : "Redemption";

  return processWealthRoute({
    req,
    res,
    route: "/transferwithdraw",
    txType,
    txCategory,
    assetType: sourceType || assetType,
    preValidate: async (request, response, userId) => {
      if (
        request.body.transactionType === "Transfer" ||
        request.body.transactionType === "MakeTransaction"
      ) {
        return ensureSufficientBankBalance(request, response, userId);
      }

      if (request.body.transactionType !== "Redeem") return true;

      const { investmentId, amount } = request.body;
      if (!investmentId) {
        response
          .status(400)
          .json({ error: "Please select an investment to redeem from." });
        return false;
      }

      const investment = await Investment.findOne({ _id: investmentId, userId });
      if (!investment || investment.status === "Redeemed") {
        response
          .status(400)
          .json({ error: "Invalid or already redeemed investment." });
        return false;
      }

      const redeemableAmount =
        investment.currentValue - investment.redeemedAmount;
      if (amount > redeemableAmount) {
        response.status(400).json({
          error: `Cannot redeem more than ₹${redeemableAmount}. Available: ₹${redeemableAmount} of ₹${investment.currentValue} invested.`,
        });
        return false;
      }
      return true;
    },
  });
}

async function verifyOtpTransaction(req, res) {
  const userId = req.userId;
  const { otp } = req.body;

  try {
    const result = await verifyOtp({
      userId,
      purpose: "transaction",
      submittedCode: otp,
    });

    if (!result.valid) {
      return res.status(400).json({ success: false, error: result.reason });
    }
    if (!result.pendingAction?.route) {
      return res
        .status(400)
        .json({ success: false, error: "No pending transaction to confirm." });
    }

    const payload = result.pendingAction.payload;
    await executeTransactionByRoute({
      userId,
      route: result.pendingAction.route,
      payload,
      securityDecision: "OTP-Verified",
      riskScore: payload.riskScore,
      riskReasons: payload.riskReasons,
    });

    const user = await User.findById(userId);
    if (user) {
      updateTransactionBaseline(user, payload.amount);
      trustCurrentDevice(req, res, user);
      await user.save();
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("OTP-verified transaction failed:", err);
    return res
      .status(err.statusCode || 500)
      .json({ success: false, error: err.message || "Transaction failed." });
  }
}

module.exports = {
  getInvestments,
  getSips,
  updateSipStatus,
  deleteSip,
  getActiveInvestments,
  addLumpsum,
  addSip,
  transferWithdraw,
  verifyOtpTransaction,
};
