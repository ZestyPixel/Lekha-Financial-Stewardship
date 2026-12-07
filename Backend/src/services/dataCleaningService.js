function cleanAsset(asset) {
  return {
    type: asset.type,
    value: asset.currentValue,
    institution: asset.institution,
  };
}

function cleanGoals(goals) {
  return {
    goal: goals.goalName,
    targetAmount: goals.targetAmount,
    currentProgress: goals.currentProgress,
    deadline: goals.targetDate,
    priority: goals.priority,
  };
}

function cleanDebts(debt) {
  return {
    name: debt.debtName,
    amount: debt.totalAmount,
    remainingAmount: debt.remainingBalance,
    EMI: debt.monthlyEMI,
  };
}

function cleanFinances(finances) {
  if (!finances) {
    return {
      bankBalance: 0,
      totalAssets: 0,
      investedAssets: 0,
      netWorth: 0,
      totalRemainingBalance: 0,
      totalMonthlyEMI: 0,
      essentialExpenses: 0,
      savingsRate: 0,
      discretionaryRate: 0,
      dtiRatio: 0,
      investmentRatio: 0,
      emergencyMonths: 0,
      hasBadDebt: false,
      score: 0,
      breakdown: [],
    };
  }
  return {
    bankBalance: finances.bankBalance ?? 0,
    totalAssets: finances.totalAssets ?? 0,
    investedAssets: finances.investedAssets ?? 0,
    netWorth: finances.netWorth ?? 0,
    totalRemainingBalance: finances.totalRemainingBalance ?? 0,
    totalMonthlyEMI: finances.totalMonthlyEMI ?? 0,
    essentialExpenses: finances.essentialExpenses ?? 0,
    savingsRate: round(finances.savingsRate ?? 0),
    discretionaryRate: round(finances.discretionaryRate ?? 0),
    dtiRatio: round(finances.dtiRatio ?? 0),
    investmentRatio: round(finances.investmentRatio ?? 0),
    emergencyMonths: round(finances.emergencyMonths ?? 0),
    hasBadDebt: Boolean(finances.hasBadDebt),
    score: finances.score ?? 0,
    breakdown: Array.isArray(finances.breakdown) ? finances.breakdown : [],
  };
}

function round(n) {
  return Math.round((Number(n) || 0) * 10000) / 10000;
}

function cleanProfile(profile) {
  if (!profile) {
    return {
      monthlyIncome: 0,
      age: null,
      riskProfile: "Balanced",
      bills: 0,
      food: 0,
      transport: 0,
      health: 0,
      lifestyle: 0,
      misc: 0,
      obligations: 0,
      savings: 0,
      lastUpdated: null,
    };
  }
  return {
    monthlyIncome: profile.monthlyIncome ?? 0,
    age: profile.age ?? null,
    riskProfile: profile.riskProfile ?? "Balanced",
    bills: profile.bills ?? 0,
    food: profile.food ?? 0,
    transport: profile.transport ?? 0,
    health: profile.health ?? 0,
    lifestyle: profile.lifestyle ?? 0,
    misc: profile.misc ?? 0,
    obligations: profile.obligations ?? 0,
    savings: profile.savings ?? 0,
    lastUpdated: profile.updatedAt
      ? new Date(profile.updatedAt).toISOString().slice(0, 10)
      : null,
  };
}

function extractStockContext(data) {
  if (!data || typeof data !== "object" || !data.companyName) return null;

  const {
    companyName,
    industry = "N/A",
    currentPrice = {},
    percentChange = 0,
    yearHigh = "N/A",
    yearLow = "N/A",
    recosBar = {},
    riskMeter = {},
    stockDetailsReusableData = {},
    recentNews = [],
  } = data;

  const topNews = Array.isArray(recentNews)
    ? recentNews.slice(0, 3).map(({ headline, date }) => ({
        headline,
        date,
      }))
    : [];

  return {
    companyName,
    industry,
    currentPrice: {
      NSE: currentPrice?.NSE ?? "N/A",
      BSE: currentPrice?.BSE ?? "N/A",
    },
    percentChange,
    yearHigh,
    yearLow,
    analystConsensus: {
      averageRating: recosBar?.averageRating ?? "N/A",
      noOfRecommendations: recosBar?.noOfRecommendations ?? 0,
      meanValue: Number(recosBar?.meanValue) || 0,
    },
    risk: riskMeter?.categoryName ?? "Unknown",
    marketCap: stockDetailsReusableData?.marketCap ?? "N/A",
    ytdChange: stockDetailsReusableData?.priceYTDPricePercentChange ?? "N/A",
    recentNews: topNews,
  };
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

module.exports = {
  cleanAsset,
  cleanGoals,
  cleanDebts,
  cleanFinances,
  cleanProfile,
  extractStockContext,
  formatCurrency,
};
