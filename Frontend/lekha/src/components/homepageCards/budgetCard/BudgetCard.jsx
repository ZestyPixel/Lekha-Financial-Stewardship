import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  filterCurrentMonthExpenses,
  getNumberLocale,
} from "../../../utils/functions";
import cardStyles from "../../../styles/cards.module.css";
import styles from "./BudgetCard.module.css";

const FILL_CLASS = {
  good: styles.fillGood,
  caution: styles.fillCaution,
  warning: styles.fillWarning,
  danger: styles.fillDanger,
};

export default function BudgetCard({ DataP, DataT }) {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "dashboard" });
  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);

  const expenses = useMemo(() => {
    const result = {
      houUtil: 0,
      foodDin: 0,
      trans: 0,
      lifeLeis: 0,
      healthWell: 0,
      finObl: 0,
      savInv: 0,
      misc: 0,
    };

    filterCurrentMonthExpenses(DataT).forEach(({ category, amount }) => {
      const amt = Number(amount) || 0;
      switch (category) {
        case "Housing":
          result.houUtil += amt;
          break;
        case "Food":
          result.foodDin += amt;
          break;
        case "Transportation":
          result.trans += amt;
          break;
        case "Lifestyle":
          result.lifeLeis += amt;
          break;
        case "Health":
          result.healthWell += amt;
          break;
        case "Financial":
          result.finObl += amt;
          break;
        case "Savings":
          result.savInv += amt;
          break;
        case "Miscellaneous":
          result.misc += amt;
          break;
        default:
          break;
      }
    });

    return result;
  }, [DataT]);

  const chartData = [
    { name: t("bills"), spent: expenses.houUtil, budget: DataP?.bills ?? 0 },
    { name: t("food"), spent: expenses.foodDin, budget: DataP?.food ?? 0 },
    {
      name: t("transport"),
      spent: expenses.trans,
      budget: DataP?.transport ?? 0,
    },
    {
      name: t("lifestyle"),
      spent: expenses.lifeLeis,
      budget: DataP?.lifestyle ?? 0,
    },
    { name: t("health"), spent: expenses.healthWell, budget: DataP?.health ?? 0 },
    {
      name: t("obligations"),
      spent: expenses.finObl,
      budget: DataP?.obligations ?? 0,
    },
    {
      name: t("savingsInvestments"),
      spent: expenses.savInv,
      budget: DataP?.savings ?? 0,
    },
    { name: t("misc"), spent: expenses.misc, budget: DataP?.misc ?? 0 },
  ].map((d) => ({
    ...d,
    pct: d.budget > 0 ? Math.round((d.spent / d.budget) * 100) : 0,
  }));

  function statusKey(pct) {
    if (pct >= 100) return "danger";
    if (pct >= 80) return "warning";
    if (pct >= 60) return "caution";
    return "good";
  }

  return (
    <div
      className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed} ${styles.budgetCard}`}
    >
      <div className={styles.budgetGrid}>
        {chartData.map((d) => {
          const status = statusKey(d.pct);
          const cappedPct = Math.min(d.pct, 100);
          const overflowPct = d.pct > 100 ? Math.min(d.pct - 100, 50) : 0;
          const formattedPct = new Intl.NumberFormat(locale).format(d.pct);

          return (
            <div key={d.name} className={styles.budgetItem}>
              <div className={styles.budgetHeader}>
                <span className={styles.budgetTitle}>{d.name}</span>
                <span className={`${styles.budgetPercent} ${styles[status]}`}>
                  {formattedPct}%
                </span>
              </div>

              <div className={styles.progressBar}>
                <div
                  className={`${styles.progressFill} ${FILL_CLASS[status]}`}
                  style={{ width: `${cappedPct}%` }}
                />
                {overflowPct > 0 && (
                  <div
                    className={styles.progressOverflow}
                    style={{ width: `${overflowPct}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
