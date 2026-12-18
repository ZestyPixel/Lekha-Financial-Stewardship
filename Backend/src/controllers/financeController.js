const Asset = require("../models/assets");
const Transaction = require("../models/transactions");
const Goal = require("../models/goals");
const Debt = require("../models/debt");
const { calculateAndSaveScore } = require("../services/scoreService");
const { verifyBankBalance } = require("../services/transactionService");
const { isDuressSession } = require("../services/duressService");

async function addAsset(req, res) {
  const { type, currentValue, institution } = req.body;
  const userId = req.userId;

  try {
    if (await isDuressSession(userId)) {
      return res.json({
        success: true,
        asset: { type, currentValue, institution },
      });
    }
    const update = {
      $inc: { currentValue },
      ...(institution ? { $set: { institution } } : {}),
    };

    const asset = await Asset.findOneAndUpdate({ userId, type }, update, {
      returnDocument: "after",
      upsert: true,
      setDefaultsOnInsert: true,
    });

    await calculateAndSaveScore(userId);
    return res.json({ success: true, asset });
  } catch (err) {
    console.error("Error in /addasset:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

async function updateAsset(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const asset = await Asset.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { returnDocument: "after", runValidators: true },
    );
    if (!asset) {
      return res.status(404).json({ success: false, error: "Asset not found" });
    }
    await calculateAndSaveScore(req.userId);
    return res.json({ success: true, asset });
  } catch (err) {
    console.error("Error in PUT /assets/:id:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to update asset" });
  }
}

async function deleteAsset(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const asset = await Asset.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!asset) {
      return res.status(404).json({ success: false, error: "Asset not found" });
    }
    await calculateAndSaveScore(req.userId);
    return res.json({ success: true });
  } catch (err) {
    console.error("Error in DELETE /assets/:id:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to delete asset" });
  }
}

async function addTransaction(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const { type, amount, category, description } = req.body;
    const userId = req.userId;
    const txnType = type || "Expense";

    if (txnType === "Expense") {
      const balanceCheck = await verifyBankBalance(userId, amount);
      if (!balanceCheck.ok) {
        return res
          .status(400)
          .json({ success: false, error: balanceCheck.error });
      }
      await Asset.findOneAndUpdate(
        { userId, type: "Bank Account" },
        { $inc: { currentValue: -amount } },
      );
    }

    const transaction = await Transaction.create({
      userId,
      type: txnType,
      amount,
      category,
      description,
      status: "Completed",
    });

    await calculateAndSaveScore(userId);
    return res.json({ success: true, transaction });
  } catch (err) {
    console.error("Error in /addtransaction:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add transaction" });
  }
}

async function addGoal(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const userId = req.userId;
    const { goalName, targetAmount, currentProgress, targetDate, priority } =
      req.body;
    const goal = await Goal.create({
      userId,
      goalName,
      targetAmount,
      currentProgress,
      targetDate,
      priority,
    });
    return res.json({ success: true, goal });
  } catch (err) {
    console.error("Error in /addgoal:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add goal" });
  }
}

async function updateGoal(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { returnDocument: "after", runValidators: true },
    );
    if (!goal) {
      return res.status(404).json({ success: false, error: "Goal not found" });
    }
    return res.json({ success: true, goal });
  } catch (err) {
    console.error("Error in PUT /goals/:id:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to update goal" });
  }
}

async function deleteGoal(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const goal = await Goal.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!goal) {
      return res.status(404).json({ success: false, error: "Goal not found" });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error("Error in DELETE /goals/:id:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to delete goal" });
  }
}

async function addDebt(req, res) {
  const userId = req.userId;
  const { debtName, totalAmount, remainingBalance, monthlyEMI } = req.body;

  try {
    if (await isDuressSession(userId)) {
      return res.json({ success: true });
    }
    const newDebt = await Debt.create({
      userId,
      debtName,
      totalAmount,
      remainingBalance,
      monthlyEMI,
    });

    await calculateAndSaveScore(userId);
    return res.json({ success: true, debt: newDebt });
  } catch (error) {
    console.error("Add debt error:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add debt" });
  }
}

async function updateDebt(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const debt = await Debt.findOne({ _id: req.params.id, userId: req.userId });
    if (!debt) {
      return res.status(404).json({ success: false, error: "Debt not found" });
    }

    const { debtName, totalAmount, remainingBalance, monthlyEMI, paymentAmount } =
      req.body;

    if (debtName !== undefined) debt.debtName = debtName;
    if (totalAmount !== undefined) debt.totalAmount = totalAmount;
    if (monthlyEMI !== undefined) debt.monthlyEMI = monthlyEMI;

    if (paymentAmount !== undefined) {
      debt.remainingBalance = Math.max(0, debt.remainingBalance - paymentAmount);
    } else if (remainingBalance !== undefined) {
      if (remainingBalance > debt.totalAmount) {
        return res.status(400).json({
          success: false,
          error: "Remaining balance cannot exceed total amount",
        });
      }
      debt.remainingBalance = remainingBalance;
    }

    await debt.save();
    await calculateAndSaveScore(req.userId);
    return res.json({ success: true, debt });
  } catch (err) {
    console.error("Error in PUT /debts/:id:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to update debt" });
  }
}

async function deleteDebt(req, res) {
  try {
    if (await isDuressSession(req.userId)) {
      return res.json({ success: true });
    }
    const debt = await Debt.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!debt) {
      return res.status(404).json({ success: false, error: "Debt not found" });
    }
    await calculateAndSaveScore(req.userId);
    return res.json({ success: true });
  } catch (err) {
    console.error("Error in DELETE /debts/:id:", err);
    return res
      .status(500)
      .json({ success: false, error: "Failed to delete debt" });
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
  updateAsset,
  deleteAsset,
  addTransaction,
  addGoal,
  updateGoal,
  deleteGoal,
  addDebt,
  updateDebt,
  deleteDebt,
  getFinancialScore,
};
