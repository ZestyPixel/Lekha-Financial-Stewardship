const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const { securityMiddleware } = require("../middlewares/securityMiddleware");
const { authLimiter } = require("../middlewares/rateLimiters");
const wealthController = require("../controllers/wealthController");

const router = express.Router();

router.get("/investments", authMiddleware, wealthController.getInvestments);
router.get("/sips", authMiddleware, wealthController.getSips);
router.get(
  "/active-investments",
  authMiddleware,
  wealthController.getActiveInvestments,
);

router.post(
  "/addlumpsum",
  authMiddleware,
  securityMiddleware,
  wealthController.addLumpsum,
);
router.post(
  "/addsip",
  authMiddleware,
  securityMiddleware,
  wealthController.addSip,
);
router.post(
  "/transferwithdraw",
  authMiddleware,
  securityMiddleware,
  wealthController.transferWithdraw,
);
router.post(
  "/verify-otp-transaction",
  authMiddleware,
  authLimiter,
  wealthController.verifyOtpTransaction,
);

module.exports = router;
