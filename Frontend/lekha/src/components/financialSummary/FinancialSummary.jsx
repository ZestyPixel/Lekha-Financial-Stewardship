import { useTranslation } from "react-i18next";
import { useFinance } from "../../context/useFinance";
import { formatCurrency } from "../../utils/functions";
import styles from "./FinancialSummary.module.css";

export default function FinancialSummary() {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "summary" });
  const lang = i18n.resolvedLanguage || i18n.language;
  const {
    userData,
    assets,
    debts,
    goals,
    profile: rawProfile,
    finances: financesList,
    loading,
  } = useFinance();

  if (loading && !userData) return null;

  const profile = rawProfile || {};
  const finances = financesList?.[0] || {};

  const isBank = (type) => {
    const lower = (type || "").toLowerCase();
    return (
      lower.includes("bank") ||
      lower.includes("account") ||
      lower.includes("cash")
    );
  };

  const bankBalance = assets
    .filter((a) => isBank(a.type))
    .reduce((sum, a) => sum + (Number(a.currentValue) || 0), 0);

  const investedAssets = assets
    .filter((a) => !isBank(a.type))
    .reduce((sum, a) => sum + (Number(a.currentValue) || 0), 0);

  const totalAssets = assets.reduce(
    (sum, a) => sum + (Number(a.currentValue) || 0),
    0,
  );

  const totalRemainingDebt = debts.reduce(
    (sum, d) => sum + (Number(d.remainingBalance) || 0),
    0,
  );

  const totalMonthlyEMI = debts.reduce(
    (sum, d) => sum + (Number(d.monthlyEMI) || 0),
    0,
  );

  const netWorth = totalAssets - totalRemainingDebt;

  const monthlyIncome = Number(profile.monthlyIncome) || 0;
  const totalBudgetedExpenses =
    (Number(profile.bills) || 0) +
    (Number(profile.food) || 0) +
    (Number(profile.health) || 0) +
    (Number(profile.lifestyle) || 0) +
    (Number(profile.transport) || 0) +
    (Number(profile.obligations) || 0) +
    (Number(profile.misc) || 0);

  const monthlySurplus = Math.max(
    monthlyIncome - totalBudgetedExpenses - totalMonthlyEMI,
    0,
  );

  const rawSavingsRate =
    monthlyIncome > 0
      ? (Number(profile.savings) || 0) / monthlyIncome
      : (finances.savingsRate ?? 0);
  const savingsRatePercent =
    rawSavingsRate <= 1 && rawSavingsRate > 0
      ? (rawSavingsRate * 100).toFixed(1)
      : Number(rawSavingsRate || 0).toFixed(1);

  const emergencyMonths =
    totalBudgetedExpenses > 0
      ? (bankBalance / totalBudgetedExpenses).toFixed(1)
      : "0.0";

  return (
    <div className={styles.summaryCard}>
      <div className={styles.ribbon}>
        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("netWorth")}</span>
          <span className={`${styles.ribbonVal} ${styles.heroVal}`}>
            {formatCurrency(netWorth, lang)}
          </span>
        </div>

        <div className={styles.separator} />

        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("bankBalance")}</span>
          <span className={`${styles.ribbonVal} ${styles.textBlue}`}>
            {formatCurrency(bankBalance, lang)}
          </span>
        </div>

        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("investedAssets")}</span>
          <span className={styles.ribbonVal}>
            {formatCurrency(investedAssets, lang)}
          </span>
        </div>

        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("totalDebt")}</span>
          <span className={`${styles.ribbonVal} ${styles.textRed}`}>
            {formatCurrency(totalRemainingDebt, lang)}
          </span>
        </div>

        <div className={styles.separator} />

        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("monthlySurplus")}</span>
          <span className={`${styles.ribbonVal} ${styles.textGreen}`}>
            {formatCurrency(monthlySurplus, lang)}
          </span>
        </div>

        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("savingsRate")}</span>
          <span className={styles.ribbonVal}>{savingsRatePercent}%</span>
        </div>

        <div className={styles.ribbonItem}>
          <span className={styles.ribbonLabel}>{t("emergencyBuffer")}</span>
          <span className={styles.ribbonVal}>
            {emergencyMonths} {t("monthsShort")}
          </span>
        </div>
      </div>

      <div className={styles.columns}>
        <div className={styles.col}>
          <div className={styles.colHeader}>
            <span>{t("cashflowBreakdown")}</span>
          </div>
          <div className={styles.colBody}>
            <div className={styles.row}>
              <span>{t("monthlyIncome")}</span>
              <b>{formatCurrency(monthlyIncome, lang)}</b>
            </div>
            <div className={styles.row}>
              <span>{t("expenses")}</span>
              <span>{formatCurrency(totalBudgetedExpenses, lang)}</span>
            </div>
            <div className={styles.row}>
              <span>{t("monthlyEmi")}</span>
              <span className={styles.textRed}>
                {formatCurrency(totalMonthlyEMI, lang)}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.col}>
          <div className={styles.colHeader}>
            <span>
              {t("activeDebts")} ({debts.length})
            </span>
            {debts.length > 0 && (
              <span className={`${styles.headerHint} ${styles.textRed}`}>
                {formatCurrency(totalRemainingDebt, lang)}
              </span>
            )}
          </div>
          <div className={styles.colBody}>
            {debts.length === 0 ? (
              <div className={`${styles.textGreen} ${styles.textSm}`}>
                {t("debtFree")}
              </div>
            ) : (
              debts.map((d, i) => (
                <div key={d._id || i} className={styles.row}>
                  <span className={styles.itemName}>{d.debtName}</span>
                  <span className={styles.textRed}>
                    {formatCurrency(d.remainingBalance || 0, lang)}{" "}
                    <small className={styles.textMuted}>
                      ({t("emiShort")}: {formatCurrency(d.monthlyEMI || 0, lang)})
                    </small>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={styles.col}>
          <div className={styles.colHeader}>
            <span>
              {t("goalsTargets")} ({goals.length})
            </span>
          </div>
          <div className={styles.colBody}>
            {goals.length === 0 ? (
              <div className={`${styles.textMuted} ${styles.textSm}`}>
                {t("noActiveGoals")}
              </div>
            ) : (
              goals.map((g, i) => {
                const target = Number(g.targetAmount) || 1;
                const current = Number(g.currentProgress) || 0;
                const pct = Math.min(Math.round((current / target) * 100), 100);
                return (
                  <div key={g._id || i} className={styles.row}>
                    <span className={styles.itemName}>{g.goalName}</span>
                    <span>
                      <b>{pct}%</b> {t("of")}{" "}
                      {formatCurrency(g.targetAmount || 0, lang)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
