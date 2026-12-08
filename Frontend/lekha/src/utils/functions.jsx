export const formatCurrency = (value) => {
  const num = Number(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
};

export const isCurrentMonthExpense = (tx, referenceDate = new Date()) => {
  if (!tx || tx.type !== "Expense") return false;
  if (tx.status && tx.status !== "Completed") return false;
  if (!tx.createdAt) return false;
  const txDate = new Date(tx.createdAt);
  if (Number.isNaN(txDate.getTime())) return false;
  return (
    txDate.getFullYear() === referenceDate.getFullYear() &&
    txDate.getMonth() === referenceDate.getMonth()
  );
};

export const filterCurrentMonthExpenses = (
  transactions,
  referenceDate = new Date(),
) => {
  if (!Array.isArray(transactions)) return [];
  return transactions.filter((tx) => isCurrentMonthExpense(tx, referenceDate));
};
