const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const { validateBody, validateObjectId } = require("../middlewares/validate");
const {
  addAssetSchema,
  updateAssetSchema,
  addTransactionSchema,
  addGoalSchema,
  updateGoalSchema,
  addDebtSchema,
  updateDebtSchema,
} = require("../validators/schemas");
const financeController = require("../controllers/financeController");

const router = express.Router();

router.post(
  "/addasset",
  authMiddleware,
  validateBody(addAssetSchema),
  financeController.addAsset,
);
router.put(
  "/assets/:id",
  authMiddleware,
  validateObjectId("id"),
  validateBody(updateAssetSchema),
  financeController.updateAsset,
);
router.delete(
  "/assets/:id",
  authMiddleware,
  validateObjectId("id"),
  financeController.deleteAsset,
);

router.post(
  "/addtransaction",
  authMiddleware,
  validateBody(addTransactionSchema),
  financeController.addTransaction,
);

router.post(
  "/addgoal",
  authMiddleware,
  validateBody(addGoalSchema),
  financeController.addGoal,
);
router.put(
  "/goals/:id",
  authMiddleware,
  validateObjectId("id"),
  validateBody(updateGoalSchema),
  financeController.updateGoal,
);
router.delete(
  "/goals/:id",
  authMiddleware,
  validateObjectId("id"),
  financeController.deleteGoal,
);

router.post(
  "/adddebt",
  authMiddleware,
  validateBody(addDebtSchema),
  financeController.addDebt,
);
router.put(
  "/debts/:id",
  authMiddleware,
  validateObjectId("id"),
  validateBody(updateDebtSchema),
  financeController.updateDebt,
);
router.delete(
  "/debts/:id",
  authMiddleware,
  validateObjectId("id"),
  financeController.deleteDebt,
);

router.get(
  "/getFinancialScore",
  authMiddleware,
  financeController.getFinancialScore,
);

module.exports = router;
