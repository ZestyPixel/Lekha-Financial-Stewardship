const crypto = require("node:crypto");

const DEVICE_COOKIE_NAME = "deviceId";
const MAX_TRUSTED_DEVICES = 10;

function getDeviceCookieOptions() {
  const isProduction =
    process.env.NODE_ENV === "production" || process.env.RENDER === "true";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: 365 * 24 * 60 * 60 * 1000,
  };
}

function hashDeviceSignature(deviceId, userAgent = "") {
  return crypto
    .createHash("sha256")
    .update(`${deviceId}|${userAgent}`)
    .digest("hex");
}

function isTrustedDevice(req, user) {
  const deviceId = req.cookies?.[DEVICE_COOKIE_NAME];
  if (!deviceId || !user?.behavioralBaseline?.trustedDevices?.length) {
    return false;
  }
  const sig = hashDeviceSignature(deviceId, req.headers["user-agent"] || "");
  return user.behavioralBaseline.trustedDevices.includes(sig);
}

function trustCurrentDevice(req, res, user) {
  let deviceId = req.cookies?.[DEVICE_COOKIE_NAME];
  if (!deviceId) {
    deviceId = crypto.randomBytes(24).toString("hex");
    res.cookie(DEVICE_COOKIE_NAME, deviceId, getDeviceCookieOptions());
  }

  const sig = hashDeviceSignature(deviceId, req.headers["user-agent"] || "");
  if (!user.behavioralBaseline) {
    user.behavioralBaseline = {};
  }
  const existing = Array.isArray(user.behavioralBaseline.trustedDevices)
    ? user.behavioralBaseline.trustedDevices
    : [];

  if (!existing.includes(sig)) {
    user.behavioralBaseline.trustedDevices = [...existing, sig].slice(
      -MAX_TRUSTED_DEVICES,
    );
  }
}

function updateTransactionBaseline(user, amount) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

  if (!user.behavioralBaseline) {
    user.behavioralBaseline = {};
  }

  const prevCount = user.behavioralBaseline.transactionCount || 0;
  const prevAvg =
    prevCount > 0 ? user.behavioralBaseline.averageTransactionAmount || 0 : 0;
  const nextCount = prevCount + 1;
  const nextAvg =
    Math.round(((prevAvg * prevCount + numericAmount) / nextCount) * 100) / 100;

  user.behavioralBaseline.transactionCount = nextCount;
  user.behavioralBaseline.averageTransactionAmount = nextAvg;
}

module.exports = {
  DEVICE_COOKIE_NAME,
  isTrustedDevice,
  trustCurrentDevice,
  updateTransactionBaseline,
};
