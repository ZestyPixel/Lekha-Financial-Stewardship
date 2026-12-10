export const NUMBER_LOCALE_MAP = {
  en: "en-IN",
  hi: "hi-IN-u-nu-deva",
  bn: "bn-IN-u-nu-beng",
  mr: "mr-IN-u-nu-deva",
  pn: "pa-IN-u-nu-guru",
  ur: "ur-PK",
};

export const getNumberLocale = (lang) => {
  const code = String(lang || "en").split("-")[0].toLowerCase();
  return NUMBER_LOCALE_MAP[code] || "en-IN";
};

export const formatCurrency = (value, lang) => {
  const num = Number(value);
  const locale = lang ? getNumberLocale(lang) : "en-IN";
  return new Intl.NumberFormat(locale, {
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
