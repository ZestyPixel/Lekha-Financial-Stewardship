const Session = require("../models/session");

const DURESS_FINANCES = {
  bankBalance: 12345,
  totalAssets: 25845,
  investedAssets: 13500,
  netWorth: 25845,
  totalRemainingBalance: 0,
  totalMonthlyEMI: 0,
  essentialExpenses: 8000,
  savingsRate: 0.1,
  discretionaryRate: 0.15,
  dtiRatio: 0,
  investmentRatio: 0.52,
  emergencyMonths: 1.2,
  hasBadDebt: false,
  score: 45,
  breakdown: [
    "- Low emergency runway (1.2 months)",
    "- Below average savings rate",
    "+ No high-interest debt",
  ],
};

const DURESS_ASSETS = [
  { type: "Bank Account", currentValue: 12345 },
  { type: "Mutual Funds", currentValue: 8000 },
  { type: "Stocks", currentValue: 3500 },
  { type: "Gold", currentValue: 2000 },
];

function getDuressTransactions() {
  return [
    {
      amount: 500,
      category: "Food",
      type: "Lumpsum",
      status: "Completed",
      createdAt: new Date(Date.now() - 86400000),
    },
    {
      amount: 200,
      category: "Lifestyle",
      type: "Transfer",
      status: "Completed",
      createdAt: new Date(Date.now() - 172800000),
    },
  ];
}

async function isDuressSession(userId) {
  const session = await Session.findOne({ userId }).select("duressMode").lean();
  return Boolean(session?.duressMode);
}

module.exports = {
  DURESS_FINANCES,
  DURESS_ASSETS,
  getDuressTransactions,
  isDuressSession,
};
