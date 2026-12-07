const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const financeController = require("../controllers/financeController");

const router = express.Router();

router.post("/addasset", authMiddleware, financeController.addAsset);
router.post("/addtransaction", authMiddleware, financeController.addTransaction);
router.post("/addgoal", authMiddleware, financeController.addGoal);
router.post("/adddebt", authMiddleware, financeController.addDebt);
router.get(
  "/getFinancialScore",
  authMiddleware,
  financeController.getFinancialScore,
);

module.exports = router;
