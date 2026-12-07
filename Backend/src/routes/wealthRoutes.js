const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const { securityMiddleware } = require("../middlewares/securityMiddleware");
const { authLimiter } = require("../middlewares/rateLimiters");
const { validateBody, validateObjectId } = require("../middlewares/validate");
const {
  addLumpsumSchema,
  addSipSchema,
  transferWithdrawSchema,
  otpTransactionVerifySchema,
  updateSipStatusSchema,
} = require("../validators/schemas");
const wealthController = require("../controllers/wealthController");

const router = express.Router();

router.get("/investments", authMiddleware, wealthController.getInvestments);
router.get("/sips", authMiddleware, wealthController.getSips);
router.patch(
  "/sips/:id/status",
  authMiddleware,
  validateObjectId("id"),
  validateBody(updateSipStatusSchema),
  wealthController.updateSipStatus,
);
router.delete(
  "/sips/:id",
  authMiddleware,
  validateObjectId("id"),
  wealthController.deleteSip,
);
router.get(
  "/active-investments",
  authMiddleware,
  wealthController.getActiveInvestments,
);

router.post(
  "/addlumpsum",
  authMiddleware,
  validateBody(addLumpsumSchema),
  securityMiddleware,
  wealthController.addLumpsum,
);
router.post(
  "/addsip",
  authMiddleware,
  validateBody(addSipSchema),
  securityMiddleware,
  wealthController.addSip,
);
router.post(
  "/transferwithdraw",
  authMiddleware,
  validateBody(transferWithdrawSchema),
  securityMiddleware,
  wealthController.transferWithdraw,
);
router.post(
  "/verify-otp-transaction",
  authMiddleware,
  authLimiter,
  validateBody(otpTransactionVerifySchema),
  wealthController.verifyOtpTransaction,
);

module.exports = router;
