import { useState, useEffect, useMemo } from "react";
import { useFormik } from "formik";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import {
  formatCurrency,
  filterCurrentMonthExpenses,
  getNumberLocale,
} from "../../utils/functions";
import formStyles from "../../styles/forms.module.css";
import styles from "./MonthlyExpenses.module.css";

export default function MonthlyExpenses() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;
  const locale = getNumberLocale(lang);
  const { requestWithAuth } = useAuth();
  const { transactions, refreshFinanceData } = useFinance();
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, []);

  const currentMonthExpenses = useMemo(() => {
    return [...filterCurrentMonthExpenses(transactions)].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    );
  }, [transactions]);

  const { totalMonthSpent, categoryTotals } = useMemo(() => {
    let total = 0;
    const byCat = {};
    for (const tx of currentMonthExpenses) {
      const amt = Number(tx.amount) || 0;
      total += amt;
      const cat = tx.category || "Miscellaneous";
      byCat[cat] = (byCat[cat] || 0) + amt;
    }
    return { totalMonthSpent: total, categoryTotals: byCat };
  }, [currentMonthExpenses]);

  const validate = (values) => {
    const errors = {};

    const numericAmount = Number(values.amount);
    if (
      values.amount === "" ||
      values.amount === null ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      errors.amount = t("validation.amountGreaterThanZero");
    }

    if (!values.description || !values.description.trim()) {
      errors.description = t("validation.required");
    } else if (values.description.trim().length > 200) {
      errors.description = t("validation.maxChars200");
    }

    if (!values.category) {
      errors.category = t("validation.selectCategory");
    }

    return errors;
  };

  const formik = useFormik({
    initialValues: {
      description: "",
      amount: "",
      category: "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setBanner(null);
      try {
        const response = await requestWithAuth("/addtransaction", {
          method: "POST",
          body: JSON.stringify({
            type: "Expense",
            amount: Number(values.amount),
            description: values.description.trim(),
            category: values.category,
          }),
        });

        const result = await response.json();

        if (response.ok && result.success) {
          await refreshFinanceData();
          resetForm();
          setBanner({
            type: "success",
            text: t("monthlyExpenses.recordedSuccess"),
          });
        } else {
          setBanner({
            type: "error",
            text: result.error || "Failed to record expense.",
          });
        }
      } catch (error) {
        console.error("Add Transaction failed:", error);
        setBanner({ type: "error", text: "Failed to record expense." });
      } finally {
        setSubmitting(false);
      }
    },
  });

  const currentMonthLabel = new Date().toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <div className={styles.overviewBox}>
        <div className={styles.overviewHeader}>
          <h3 className={styles.overviewTitle}>
            {t("monthlyExpenses.overviewTitle")} — {currentMonthLabel}
          </h3>
          <strong>
            {t("dashboard.total")} {formatCurrency(totalMonthSpent, lang)}
          </strong>
        </div>

        {Object.keys(categoryTotals).length > 0 && (
          <div className={styles.categoryPills}>
            {Object.entries(categoryTotals).map(([cat, sum]) => (
              <span key={cat} className={styles.pill}>
                {t(`dashboard.${cat}`, { defaultValue: cat })}:{" "}
                {formatCurrency(sum, lang)}
              </span>
            ))}
          </div>
        )}

        {currentMonthExpenses.length === 0 ? (
          <p className={styles.emptyText}>
            {t("monthlyExpenses.noExpensesMonth")}
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t("monthlyExpenses.tableDate")}</th>
                  <th>{t("monthlyExpenses.tableCategory")}</th>
                  <th>{t("monthlyExpenses.tableDescription")}</th>
                  <th>{t("monthlyExpenses.tableAmount")}</th>
                </tr>
              </thead>
              <tbody>
                {currentMonthExpenses.map((tx, idx) => (
                  <tr key={tx._id || `exp-${idx}`}>
                    <td>
                      {tx.createdAt
                        ? new Date(tx.createdAt).toLocaleDateString(locale)
                        : "—"}
                    </td>
                    <td>
                      {t(`dashboard.${tx.category}`, {
                        defaultValue: tx.category,
                      })}
                    </td>
                    <td>{tx.description || "—"}</td>
                    <td>{formatCurrency(tx.amount, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={formStyles.formCard}>
        <h2 className={formStyles.formTitle}>{t("monthlyExpenses.title")}</h2>
        <form className={formStyles.form} onSubmit={formik.handleSubmit}>
          {banner && (
            <div
              className={`${formStyles.banner} ${
                banner.type === "error"
                  ? formStyles.bannerError
                  : formStyles.bannerSuccess
              }`}
            >
              {banner.text}
            </div>
          )}

          <div className={formStyles.formGroup}>
            <label htmlFor="amount" className={formStyles.label}>
              {t("monthlyExpenses.amount")}
            </label>
            <input
              id="amount"
              name="amount"
              className={formStyles.input}
              type="number"
              placeholder={t("monthlyExpenses.amountPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.amount}
            />
            {formik.touched.amount && formik.errors.amount && (
              <div className={formStyles.fieldError}>
                {formik.errors.amount}
              </div>
            )}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="description" className={formStyles.label}>
              {t("monthlyExpenses.description")}
            </label>
            <input
              id="description"
              name="description"
              className={formStyles.input}
              type="text"
              placeholder={t("monthlyExpenses.descriptionPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.description}
            />
            {formik.touched.description && formik.errors.description && (
              <div className={formStyles.fieldError}>
                {formik.errors.description}
              </div>
            )}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="category" className={formStyles.label}>
              {t("monthlyExpenses.category")}
            </label>
            <select
              id="category"
              name="category"
              className={formStyles.select}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.category}
            >
              <option value="" disabled>
                {t("monthlyExpenses.categoryDefault")}
              </option>
              <option value="Housing">
                {t("monthlyExpenses.categories.housing")}
              </option>
              <option value="Food">
                {t("monthlyExpenses.categories.food")}
              </option>
              <option value="Transportation">
                {t("monthlyExpenses.categories.transportation")}
              </option>
              <option value="Lifestyle">
                {t("monthlyExpenses.categories.lifestyle")}
              </option>
              <option value="Health">
                {t("monthlyExpenses.categories.health")}
              </option>
              <option value="Financial">
                {t("monthlyExpenses.categories.financial")}
              </option>
              <option value="Savings">
                {t("monthlyExpenses.categories.savings")}
              </option>
              <option value="Miscellaneous">
                {t("monthlyExpenses.categories.misc")}
              </option>
            </select>
            {formik.touched.category && formik.errors.category && (
              <div className={formStyles.fieldError}>
                {formik.errors.category}
              </div>
            )}
          </div>

          <button
            type="submit"
            className={formStyles.primaryBtn}
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting
              ? t("common.recording")
              : t("monthlyExpenses.submitButton")}
          </button>
        </form>
      </div>
    </div>
  );
}
