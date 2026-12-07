const Finances = require("../models/consolidatedFinances");
const Asset = require("../models/assets");
const Goal = require("../models/goals");
const Debt = require("../models/debt");
const Profile = require("../models/profile");
const {
  cleanAsset,
  cleanGoals,
  cleanDebts,
  cleanFinances,
  cleanProfile,
} = require("./dataCleaningService");
const {
  DURESS_FINANCES,
  DURESS_ASSETS,
  isDuressSession,
} = require("./duressService");

async function getFinancialSnapshotForAI(userId) {
  const duress = await isDuressSession(userId);
  const [data, assets, goals, debt, profile] = duress
    ? [
        DURESS_FINANCES,
        DURESS_ASSETS.filter((a) => a.type !== "Bank Account"),
        [],
        [],
        null,
      ]
    : await Promise.all([
        Finances.findOne({ userId }),
        Asset.find({ userId, type: { $ne: "Bank Account" } }),
        Goal.find({ userId }),
        Debt.find({ userId }),
        Profile.findOne({ userId }),
      ]);

  const cleanedFinances = cleanFinances(data);
  const cleanedAssets = assets.map(cleanAsset);
  const cleanedGoals = goals.map(cleanGoals);
  const cleanedDebts = debt.map(cleanDebts);
  const cleanedProfile = cleanProfile(profile);

  const bankBalance = cleanedFinances.bankBalance || 0;
  const monthlyIncome = cleanedProfile.monthlyIncome || 0;
  const totalExpenses =
    (cleanedProfile.bills || 0) +
    (cleanedProfile.food || 0) +
    (cleanedProfile.transport || 0) +
    (cleanedProfile.health || 0) +
    (cleanedProfile.lifestyle || 0) +
    (cleanedProfile.misc || 0) +
    (cleanedProfile.obligations || 0);
  const totalEMI = cleanedFinances.totalMonthlyEMI || 0;
  const monthlyFreeSurplus = monthlyIncome - totalExpenses - totalEMI;
  const emergencyMonths =
    Math.round((cleanedFinances.emergencyMonths || 0) * 10) / 10;
  const netWorth = cleanedFinances.netWorth || 0;
  const savingsRate =
    Math.round((cleanedFinances.savingsRate || 0) * 1000) / 10;
  const dtiRatio = Math.round((cleanedFinances.dtiRatio || 0) * 1000) / 10;
  const investmentRatio =
    Math.round((cleanedFinances.investmentRatio || 0) * 1000) / 10;
  const hasBadDebt = cleanedFinances.hasBadDebt || false;
  const score = cleanedFinances.score || 0;

  return {
    cleanedFinances,
    cleanedAssets,
    cleanedGoals,
    cleanedDebts,
    cleanedProfile,
    bankBalance,
    monthlyIncome,
    totalExpenses,
    totalEMI,
    monthlyFreeSurplus,
    emergencyMonths,
    netWorth,
    savingsRate,
    dtiRatio,
    investmentRatio,
    hasBadDebt,
    score,
  };
}

module.exports = { getFinancialSnapshotForAI };
