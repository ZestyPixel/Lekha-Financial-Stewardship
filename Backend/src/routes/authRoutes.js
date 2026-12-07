const express = require("express");
const authController = require("../controllers/authController");
const { authLimiter } = require("../middlewares/rateLimiters");

const router = express.Router();

router.post("/register", authLimiter, authController.register);
router.post("/login", authLimiter, authController.login);
router.post("/verify-otp-login", authLimiter, authController.verifyOtpLogin);
router.post("/logout", authController.logout);
router.post("/refresh_token", authController.refreshToken);

module.exports = router;
