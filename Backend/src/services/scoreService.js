const Profile = require("../models/profile");
const Asset = require("../models/assets");
const Debt = require("../models/debt");
const Finances = require("../models/consolidatedFinances");
const { DURESS_FINANCES, isDuressSession } = require("./duressService");

async function calculateAndSaveScore(userId) {
  if (await isDuressSession(userId)) {
    return {
      score: DURESS_FINANCES.score,
      breakdown: DURESS_FINANCES.breakdown,
    };
  }

  const [profile, assets, debts] = await Promise.all([
    Profile.findOne({ userId }),
    Asset.find({ userId }),
    Debt.find({ userId }),
  ]);

  if (!profile) {
    return {
      score: 0,
      breakdown: [
        "- Complete your monthly budget profile to calculate your financial health score",
      ],
    };
  }

  const salary = Number(profile.monthlyIncome) || 0;
  const bills = Number(profile.bills) || 0;
  const food = Number(profile.food) || 0;
  const health = Number(profile.health) || 0;
  const obligations = Number(profile.obligations) || 0;
  const lifestyle = Number(profile.lifestyle) || 0;
  const misc = Number(profile.misc) || 0;
  const transport = Number(profile.transport) || 0;
  const savings = Number(profile.savings) || 0;

  const bankBalance = assets
    .filter((a) => a.type === "Bank Account")
    .reduce((sum, a) => sum + (Number(a.currentValue) || 0), 0);

  const investedAssets = assets
    .filter((a) =>
      ["Stocks", "Mutual Funds", "Gold", "Real Estate"].includes(a.type),
    )
    .reduce((sum, a) => sum + (Number(a.currentValue) || 0), 0);

  const totalAssets = assets.reduce(
    (sum, a) => sum + (Number(a.currentValue) || 0),
    0,
  );

  const totalMonthlyEMI = debts.reduce(
    (sum, d) => sum + (Number(d.monthlyEMI) || 0),
    0,
  );
  const totalRemainingBalance = debts.reduce(
    (sum, d) => sum + (Number(d.remainingBalance) || 0),
    0,
  );

  const breakdown = [];
  let score = 0;

  const savingsRate = salary > 0 ? savings / salary : 0;
  const p1 = Math.min(20, Math.round((savingsRate / 0.2) * 20));
  score += p1;

  if (savingsRate >= 0.2) {
    breakdown.push("+ Excellent savings rate");
  } else if (savingsRate >= 0.1) {
    breakdown.push("~ Savings rate is decent but below the 20% target");
  } else {
    breakdown.push("- Savings rate is low; aim to save at least 20% of income");
  }

  const essentialExpenses = bills + food + health + obligations + transport;
  const emergencyMonths =
    essentialExpenses > 0 ? bankBalance / essentialExpenses : 0;
  const p2 = Math.min(20, Math.round((emergencyMonths / 6) * 20));
  score += p2;

  if (emergencyMonths >= 6) {
    breakdown.push("+ Strong emergency fund covering 6+ months of expenses");
  } else if (emergencyMonths >= 3) {
    breakdown.push("~ Emergency fund covers 3-6 months, keep building");
  } else {
    breakdown.push("- Emergency fund is critically low (under 3 months)");
  }

  const discretionaryRate = salary > 0 ? (lifestyle + misc) / salary : 0;
  let p3 = 20;
  if (discretionaryRate > 0.3) {
    const overshoot = discretionaryRate - 0.3;
    p3 = Math.max(0, Math.round(20 - (overshoot / 0.3) * 20));
  }
  score += p3;

  if (discretionaryRate <= 0.3) {
    breakdown.push("+ Lifestyle spending is well under control");
  } else if (discretionaryRate <= 0.5) {
    breakdown.push("~ Discretionary spending is above 30%, try to cut back");
  } else {
    breakdown.push(
      "- Lifestyle spending is excessive, review misc and lifestyle costs",
    );
  }

  const investmentRatio = totalAssets > 0 ? investedAssets / totalAssets : 0;
  const p4 = Math.min(20, Math.round((investmentRatio / 0.5) * 20));
  score += p4;

  if (investmentRatio >= 0.5) {
    breakdown.push("+ Great investment allocation, wealth is actively growing");
  } else if (investmentRatio >= 0.25) {
    breakdown.push("~ Some investments present but below the 50% target");
  } else {
    breakdown.push("- Most wealth is sitting idle, consider investing more");
  }

  const dtiRatio = salary > 0 ? totalMonthlyEMI / salary : 0;
  const p5 = Math.max(0, Math.round(20 - (dtiRatio / 0.4) * 20));
  score += p5;

  if (dtiRatio === 0) {
    breakdown.push("+ Debt-free, no EMI burden on income");
  } else if (dtiRatio <= 0.2) {
    breakdown.push("~ EMI obligations are manageable");
  } else {
    breakdown.push(
      "- High EMI-to-income ratio, debt is straining your finances.",
    );
  }

  const badDebtKeywords = ["credit card", "personal loan"];
  const hasBadDebt = debts.some((d) =>
    badDebtKeywords.some((keyword) =>
      (d.debtName || "").toLowerCase().includes(keyword),
    ),
  );
  if (hasBadDebt) {
    score -= 10;
    breakdown.push("- Active high-interest consumer debt");
  }

  const netWorth = totalAssets - totalRemainingBalance;
  if (netWorth < 0) {
    score -= 15;
    breakdown.push("- Negative net worth, liabilities exceed assets");
  }

  score = Math.max(0, Math.min(100, score));

  await Finances.findOneAndUpdate(
    { userId },
    {
      $set: {
        bankBalance,
        investedAssets,
        totalAssets,
        totalMonthlyEMI,
        totalRemainingBalance,
        savingsRate,
        essentialExpenses,
        emergencyMonths,
        discretionaryRate,
        investmentRatio,
        dtiRatio,
        netWorth,
        hasBadDebt,
        score,
        breakdown,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  return { score, breakdown };
}

module.exports = { calculateAndSaveScore };
