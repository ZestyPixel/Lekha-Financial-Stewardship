const express = require("express");
const authController = require("../controllers/authController");
const { authLimiter } = require("../middlewares/rateLimiters");
const { validateBody } = require("../middlewares/validate");
const {
  registerSchema,
  loginSchema,
  otpLoginVerifySchema,
} = require("../validators/schemas");

const router = express.Router();

router.post(
  "/register",
  authLimiter,
  validateBody(registerSchema),
  authController.register,
);
router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login,
);
router.post(
  "/verify-otp-login",
  authLimiter,
  validateBody(otpLoginVerifySchema),
  authController.verifyOtpLogin,
);
router.post("/logout", authController.logout);
router.post("/refresh_token", authController.refreshToken);

module.exports = router;
