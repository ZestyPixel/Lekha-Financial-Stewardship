const User = require("../models/user");
const { formatCurrency } = require("../services/dataCleaningService");
const { generateOtpCode, storeOtp } = require("../services/otpService");
const { isTrustedDevice } = require("../services/deviceTrustService");
const { sendEmail } = require("../services/emailService");

async function securityMiddleware(req, res, next) {
  try {
    const id = req.userId;
    const {
      amount,
      fundName,
      transactionType,
      destAccountNumber,
      destIfsc,
      destBankName,
      transactionDate,
      purchaseDate,
      description,
      category,
    } = req.body;

    const numericAmount = Number(amount);
    let riskScore = 0;
    const reasons = [];
    const user = await User.findById(id);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    const { email } = user;

    const lastLogin = user.behavioralBaseline?.lastLoginTime
      ? new Date(user.behavioralBaseline.lastLoginTime).getTime()
      : 0;
    if (lastLogin > 0 && (Date.now() - lastLogin) / 1000 < 20) {
      riskScore += 25;
      reasons.push("Action too fast after login");
    }

    if (!isTrustedDevice(req, user)) {
      riskScore += 20;
      reasons.push("New device detected");
    }

    const hour = new Date().getHours();
    if (hour >= 0 && hour <= 6) {
      riskScore += 20;
      reasons.push("Unusual late-night transaction");
    }

    const txCount = user.behavioralBaseline?.transactionCount || 0;
    const avgAmount = user.behavioralBaseline?.averageTransactionAmount || 0;
    if (
      (txCount >= 3 || (!txCount && avgAmount > 100)) &&
      numericAmount > 2 * avgAmount
    ) {
      riskScore += 20;
      reasons.push("Unusual transaction amount");
    }

    if (numericAmount > 0 && numericAmount % 10000 === 0) {
      riskScore += 20;
      reasons.push("Round number transaction pattern");
    }

    let decision = "ALLOW";
    if (riskScore >= 65) {
      decision = "BLOCK";
    } else if (riskScore >= 40) {
      decision = "WARN";
    }

    const displayDate =
      purchaseDate || transactionDate || new Date().toISOString().slice(0, 10);
    const formattedAmount = Number.isFinite(numericAmount)
      ? formatCurrency(numericAmount)
      : "₹0";
    const reasonList = reasons
      .map((reason) => `<b><li>${reason}</li></b>`)
      .join("");

    let body;
    let subjectLine;

    if (transactionType === "lumpsum") {
      if (decision === "ALLOW") {
        subjectLine = "✅ Transaction Successful !";
        body = `Your lumpsum investment dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> has been successfully processed.`;
      } else if (decision === "WARN") {
        subjectLine = "⚠️ Verification Required for Your Transaction";
        body = `Your lumpsum investment dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> requires verification due to: <ul>${reasonList}</ul> Please confirm with the code below or contact support if this was not you.`;
      } else {
        subjectLine = "🚨 Transaction Blocked !";
        body = `Your lumpsum investment dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> has been blocked due to: <ul>${reasonList}</ul> Please review this immediately or contact support if you believe this is an error.`;
      }
    } else if (transactionType === "sip") {
      if (decision === "ALLOW") {
        subjectLine = "✅ Transaction Successful !";
        body = `Your SIP registration request dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> has been successfully processed.`;
      } else if (decision === "WARN") {
        subjectLine = "⚠️ Verification Required for Your SIP";
        body = `Your SIP registration request dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> requires verification due to: <ul>${reasonList}</ul> Please confirm with the code below or contact support if this was not you.`;
      } else {
        subjectLine = "🚨 Transaction Blocked !";
        body = `Your SIP registration request dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> has been blocked due to: <ul>${reasonList}</ul> Please review the transaction or contact support if you believe this is an error.`;
      }
    } else if (transactionType === "Transfer") {
      if (decision === "ALLOW") {
        subjectLine = "✅ Transaction Successful !";
        body = `Your bank transfer dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> to Account Number: <b>${destAccountNumber}</b>, IFSC: <b>${destIfsc}</b>, Bank: <b>${destBankName}</b> has been successfully processed.`;
      } else if (decision === "WARN") {
        subjectLine = "⚠️ Verification Required for Your Transfer";
        body = `Your bank transfer dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> to Account Number: <b>${destAccountNumber}</b>, IFSC: <b>${destIfsc}</b>, Bank: <b>${destBankName}</b> requires verification due to: <ul>${reasonList}</ul> Please confirm with the code below or contact support if this was not you.`;
      } else {
        subjectLine = "🚨 Transaction Blocked !";
        body = `Your bank transfer dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> to Account Number: <b>${destAccountNumber}</b>, IFSC: <b>${destIfsc}</b>, Bank: <b>${destBankName}</b> has been blocked due to: <ul>${reasonList}</ul> Please review the transaction or contact support if you believe this is an error.`;
      }
    } else if (transactionType === "MakeTransaction") {
      if (decision === "ALLOW") {
        subjectLine = "✅ Transaction Successful !";
        body = `Your transaction dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> for <b>${description}</b> (${category}) has been successfully processed.`;
      } else if (decision === "WARN") {
        subjectLine = "⚠️ Verification Required for Your Transaction";
        body = `Your transaction dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> for <b>${description}</b> (${category}) requires verification due to: <ul>${reasonList}</ul> Please confirm with the code below or contact support if this was not you.`;
      } else {
        subjectLine = "🚨 Transaction Blocked !";
        body = `Your transaction dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> for <b>${description}</b> (${category}) has been blocked due to: <ul>${reasonList}</ul> Please review the transaction or contact support if you believe this is an error.`;
      }
    } else {
      if (decision === "ALLOW") {
        subjectLine = "✅ Transaction Successful !";
        body = `Your redemption request dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> from <b>${fundName}</b> has been successfully processed.`;
      } else if (decision === "WARN") {
        subjectLine = "⚠️ Verification Required for Your Redemption";
        body = `Your redemption request dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> from <b>${fundName}</b> requires verification due to: <ul>${reasonList}</ul> Please confirm with the code below or contact support if this was not you.`;
      } else {
        subjectLine = "🚨 Transaction Blocked !";
        body = `Your redemption request dated <b>${displayDate}</b> amounting <b>${formattedAmount}</b> in <b>${fundName}</b> has been blocked due to: <ul>${reasonList}</ul> Please review the transaction or contact support if you believe this is an error.`;
      }
    }

    req.security = {
      riskScore,
      decision,
      reasons,
      email,
      subjectLine,
      emailBody: body,
    };

    next();
  } catch (err) {
    console.error("Security middleware error:", err);
    res.status(500).json({ message: "Security middleware failed" });
  }
}

async function sendSecurityEmail({ userId, security, route, payload }) {
  const { email, subjectLine, decision } = security;
  let body = security.emailBody;

  let otpCode = null;
  if (decision === "WARN") {
    otpCode = generateOtpCode();
    body += `
      <p>Your verification code to confirm this transaction is:
      <b style="font-size: 18px; letter-spacing: 2px;">${otpCode}</b></p>
      <p>This code expires in 5 minutes.</p>
    `;
  }

  try {
    await sendEmail({ to: email, subject: subjectLine, html: body });
  } catch (error) {
    console.error("Error sending security email:", error);
  }

  if (otpCode) {
    await storeOtp({
      userId,
      plainCode: otpCode,
      purpose: "transaction",
      pendingAction: {
        route,
        payload: {
          ...payload,
          riskScore: security.riskScore,
          riskReasons: security.reasons,
        },
      },
    });
  }
}

module.exports = { securityMiddleware, sendSecurityEmail };
