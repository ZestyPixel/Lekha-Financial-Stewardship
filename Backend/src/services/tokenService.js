const { sign } = require("jsonwebtoken");

function createAccessToken(userId) {
  return sign({ userId }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "15m",
  });
}

function createRefreshToken(userId) {
  return sign({ userId }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: "7d",
  });
}

function sendAccessToken(res, { accessToken, email, name, userId }) {
  return res.json({
    accessToken,
    email,
    name,
    userId,
  });
}

function getRefreshCookieOptions() {
  const isProduction =
    process.env.NODE_ENV === "production" || process.env.RENDER === "true";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/refresh_token",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function sendRefreshToken(res, refreshToken) {
  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());
}

function clearRefreshTokenCookie(res) {
  const { maxAge: _maxAge, ...clearOpts } = getRefreshCookieOptions();
  res.clearCookie("refreshToken", clearOpts);
}

module.exports = {
  createAccessToken,
  createRefreshToken,
  sendAccessToken,
  sendRefreshToken,
  clearRefreshTokenCookie,
};
