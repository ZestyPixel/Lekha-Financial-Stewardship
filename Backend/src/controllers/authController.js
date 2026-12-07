const bcrypt = require("bcrypt");
const { verify } = require("jsonwebtoken");
const User = require("../models/user");
const Session = require("../models/session");
const {
  createAccessToken,
  createRefreshToken,
  sendAccessToken,
  sendRefreshToken,
  clearRefreshTokenCookie,
} = require("../services/tokenService");
const {
  generateOtpCode,
  storeOtp,
  verifyOtp,
} = require("../services/otpService");
const { sendEmail } = require("../services/emailService");
const { trustCurrentDevice } = require("../services/deviceTrustService");

async function issueSessionTokens(res, user) {
  const refreshToken = createRefreshToken(user.id);
  const accessToken = createAccessToken(user.id);
  user.refreshToken = await bcrypt.hash(refreshToken, 10);
  if (!user.behavioralBaseline) {
    user.behavioralBaseline = {};
  }
  user.behavioralBaseline.lastLoginTime = Date.now();
  await user.save();

  sendRefreshToken(res, refreshToken);
  return sendAccessToken(res, {
    accessToken,
    email: user.email,
    name: user.name,
    userId: user._id,
  });
}

async function register(req, res) {
  const { name, email, password } = req.body;
  try {
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const checkIfExists = await User.findOne({ email: normalizedEmail });
    if (checkIfExists) {
      throw new Error("User Already Exists, Please Log In.");
    }

    const newUser = new User({
      name,
      email: normalizedEmail,
      password,
      behavioralBaseline: {
        averageTransactionAmount: 0,
        transactionCount: 0,
      },
    });
    await newUser.save();
    return res.status(201).json({ message: "User created successfully" });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.duressPin) {
      const isDuress = await user.compareDuressPin(password);
      if (isDuress) {
        await Session.findOneAndUpdate(
          { userId: user._id },
          { duressMode: true },
          { upsert: true },
        );
        return issueSessionTokens(res, user);
      }
    }

    const compare = await user.comparePassword(password);
    if (!compare) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const allowDemoLogin = process.env.ALLOW_DEMO_LOGIN !== "false";
    if (allowDemoLogin && user.email === "demouser@mail.com") {
      await Session.findOneAndUpdate(
        { userId: user._id },
        { duressMode: false },
        { upsert: true },
      );
      trustCurrentDevice(req, res, user);
      return issueSessionTokens(res, user);
    }

    const otpCode = generateOtpCode();
    try {
      await sendEmail({
        to: user.email,
        subject: "🔐 Your login verification code",
        html: `<p>Your verification code to complete login is:
                <b style="font-size: 18px; letter-spacing: 2px;">${otpCode}</b></p>
                <p>This code expires in 5 minutes. If you did not request this, ignore this email.</p>`,
      });
    } catch (error) {
      console.error("Error sending login OTP email:", error);
      return res
        .status(500)
        .json({ error: "Could not send verification email" });
    }

    await storeOtp({ userId: user._id, plainCode: otpCode, purpose: "login" });
    return res.json({
      otpRequired: true,
      email: user.email,
      message: "We've emailed a verification code to complete login.",
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Login failed" });
  }
}

async function verifyOtpLogin(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: "Email and OTP are required." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const result = await verifyOtp({
      userId: user._id,
      purpose: "login",
      submittedCode: otp,
    });
    if (!result.valid) {
      return res.status(400).json({ success: false, error: result.reason });
    }

    await Session.findOneAndUpdate(
      { userId: user._id },
      { duressMode: false },
      { upsert: true },
    );

    trustCurrentDevice(req, res, user);
    return issueSessionTokens(res, user);
  } catch (err) {
    console.error("Login OTP verification failed:", err);
    return res.status(500).json({ error: "OTP verification failed" });
  }
}

async function logout(req, res) {
  const token = req.cookies?.refreshToken;
  if (token) {
    try {
      const payload = verify(token, process.env.REFRESH_TOKEN_SECRET);
      if (payload?.userId) {
        await User.findByIdAndUpdate(payload.userId, {
          $set: { refreshToken: "" },
        });
      }
    } catch {
      // Ignore invalid or expired refresh cookie on logout
    }
  }

  clearRefreshTokenCookie(res);
  return res.json({ message: "Logged Out" });
}

async function refreshToken(req, res) {
  const token = req.cookies?.refreshToken;
  if (!token) return res.json({ accessToken: "" });

  try {
    let payload = null;
    try {
      payload = verify(token, process.env.REFRESH_TOKEN_SECRET);
    } catch {
      clearRefreshTokenCookie(res);
      return res.json({ accessToken: "" });
    }

    const user = await User.findById(payload.userId);
    if (!user || !user.refreshToken) {
      clearRefreshTokenCookie(res);
      return res.json({ accessToken: "" });
    }

    const isValid = await bcrypt.compare(token, user.refreshToken);
    if (!isValid) {
      user.refreshToken = "";
      await user.save();
      clearRefreshTokenCookie(res);
      return res.json({ accessToken: "" });
    }

    const accessToken = createAccessToken(user.id);
    const nextRefreshToken = createRefreshToken(user.id);
    user.refreshToken = await bcrypt.hash(nextRefreshToken, 10);
    await user.save();

    sendRefreshToken(res, nextRefreshToken);
    return sendAccessToken(res, {
      accessToken,
      email: user.email,
      name: user.name,
      userId: user._id,
    });
  } catch (err) {
    console.error("Refresh token error:", err);
    clearRefreshTokenCookie(res);
    return res
      .status(500)
      .json({ accessToken: "", error: "Token refresh failed" });
  }
}

module.exports = {
  register,
  login,
  verifyOtpLogin,
  logout,
  refreshToken,
};
