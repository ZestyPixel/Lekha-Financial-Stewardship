const Asset = require("../models/assets");
const Transaction = require("../models/transactions");
const Goal = require("../models/goals");
const Debt = require("../models/debt");
const { calculateAndSaveScore } = require("../services/scoreService");

async function addAsset(req, res) {
  const { type, currentValue } = req.body;
  const userId = req.userId;

  try {
    const asset = await Asset.findOneAndUpdate(
      { userId, type },
      { $inc: { currentValue } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    setTimeout(() => {
      res.json({ success: true, asset });
    }, 1000);
  } catch (err) {
    console.error("Error in /addasset:", err);
    res.status(500).json({ success: false, error: err.message });
  }
}

async function addTransaction(req, res) {
  try {
    const { type, amount, category } = req.body;
    const userId = req.userId;
    await Transaction.create({
      userId,
      type: type || "Expense",
      amount,
      category,
      status: "Completed",
    });
    return res.json({ success: true });
  } catch (err) {
    console.error("Error in /addtransaction:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add transaction" });
  }
}

async function addGoal(req, res) {
  try {
    const userId = req.userId;
    const { goalName, targetAmount, currentProgress, targetDate, priority } =
      req.body;
    await Goal.create({
      userId,
      goalName,
      targetAmount,
      currentProgress,
      targetDate,
      priority,
    });
    return res.json({ success: true });
  } catch (err) {
    console.error("Error in /addgoal:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add goal" });
  }
}

async function addDebt(req, res) {
  const userId = req.userId;
  const { debtName, totalAmount, remainingBalance, monthlyEMI } = req.body;

  try {
    const newDebt = await Debt.create({
      userId,
      debtName,
      totalAmount,
      remainingBalance,
      monthlyEMI,
    });

    return res.json({ success: true, debt: newDebt });
  } catch (error) {
    console.error("Add debt error:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add debt" });
  }
}

async function getFinancialScore(req, res) {
  try {
    const result = await calculateAndSaveScore(req.userId);
    return res.json(result);
  } catch (error) {
    console.error("Error in /getFinancialScore:", error);
    return res
      .status(500)
      .json({ error: "Failed to calculate financial score" });
  }
}

module.exports = {
  addAsset,
  addTransaction,
  addGoal,
  addDebt,
  getFinancialScore,
};
