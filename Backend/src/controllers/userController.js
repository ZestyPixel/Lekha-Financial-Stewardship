const User = require("../models/user");
const Transaction = require("../models/transactions");
const Asset = require("../models/assets");
const Goal = require("../models/goals");
const Profile = require("../models/profile");
const Debt = require("../models/debt");
const Finances = require("../models/consolidatedFinances");
const {
  DURESS_FINANCES,
  DURESS_ASSETS,
  getDuressTransactions,
  isDuressSession,
} = require("../services/duressService");

async function getUserData(req, res) {
  try {
    const userId = req.userId;

    const userData = await User.findById(userId).select(
      "-password -duressPin -refreshToken",
    );
    if (!userData) {
      return res.status(404).json({ error: "User not found" });
    }

    const profile = await Profile.findOne({ userId });

    if (await isDuressSession(userId)) {
      return res.json({
        data: { name: userData.name, email: userData.email },
        transaction: getDuressTransactions(),
        asset: DURESS_ASSETS.map((a) => ({ ...a, userId })),
        goal: [],
        profile,
        debt: [],
        finances: [DURESS_FINANCES],
      });
    }

    const [transaction, asset, goal, debt, finances] = await Promise.all([
      Transaction.find({ userId }),
      Asset.find({ userId }),
      Goal.find({ userId }),
      Debt.find({ userId }),
      Finances.find({ userId }),
    ]);

    return res.json({
      data: userData.toObject(),
      transaction,
      asset,
      goal,
      profile,
      debt,
      finances,
    });
  } catch (error) {
    console.error("Error in /getUserData:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function setProfile(req, res) {
  try {
    const userId = req.userId;
    const {
      age,
      riskProfile,
      monthlyIncome,
      bills,
      food,
      health,
      lifestyle,
      misc,
      obligations,
      savings,
      transport,
      emergencyNumber,
      emergencyEmail,
      number,
      duressPin,
    } = req.body;

    await Profile.findOneAndUpdate(
      { userId },
      {
        age,
        riskProfile,
        monthlyIncome,
        bills,
        food,
        health,
        lifestyle,
        misc,
        obligations,
        savings,
        transport,
        emergencyNumber,
        emergencyEmail,
        number,
      },
      { upsert: true, new: true },
    );

    if (duressPin) {
      const user = await User.findById(userId);
      if (user) {
        user.duressPin = String(duressPin);
        await user.save();
      }
    }

    return res.json({ success: true });
  } catch (error) {
    console.error("Error in /setprofile:", error);
    return res.status(500).json({ success: false, error: "Failed to save profile" });
  }
}

module.exports = { getUserData, setProfile };
