import { useFormik } from "formik";
import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useWealthTransaction } from "../../hooks/useWealthTransaction";
import { getNumberLocale } from "../../utils/functions";
import Loading from "../../components/loading/Loading";
import TransactionOtpVerify from "../../components/transactionOtp/TransactionOtpVerify";
import HisaabAdvisorPanel from "../../components/wealth/HisaabAdvisorPanel";
import TransactionResult from "../../components/wealth/TransactionResult";
import formStyles from "../../styles/forms.module.css";
import wealthStyles from "./WealthLayout.module.css";

export default function LumpsumInvestment() {
  const { t, i18n } = useTranslation();
  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);

  const {
    requestWithAuth,
    resultState,
    otpContext,
    formError,
    hisaabLoading,
    hisaabError,
    answer,
    askHisaab,
    submitWealthTransaction,
    handleOtpVerified,
    cancelOtp,
  } = useWealthTransaction();

  const [investments, setInvestments] = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const loadInvestments = useCallback(async () => {
    try {
      const res = await requestWithAuth("/investments");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to fetch investments", err);
      return [];
    }
  }, [requestWithAuth]);

  const fetchInvestments = useCallback(async () => {
    const list = await loadInvestments();
    setInvestments(list);
  }, [loadInvestments]);

  useEffect(() => {
    let cancelled = false;
    loadInvestments().then((list) => {
      if (!cancelled) {
        setInvestments(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadInvestments]);

  const validate = (values) => {
    const errors = {};
    if (!values.amount || Number(values.amount) <= 0) {
      errors.amount = t("validation.enterValidAmount");
    }
    if (!values.assetType) {
      errors.assetType = t("validation.required");
    }
    if (!values.fundName || !values.fundName.trim()) {
      errors.fundName = t("validation.required");
    } else if (values.fundName.trim().length > 150) {
      errors.fundName = t("validation.maxChars150");
    }
    if (!values.purchaseDate) {
      errors.purchaseDate = t("validation.required");
    }
    if (!values.pin) {
      errors.pin = t("validation.required");
    }
    return errors;
  };

  const formik = useFormik({
    initialValues: {
      transactionType: "lumpsum",
      amount: "",
      assetType: "",
      fundName: "",
      purchaseDate: "",
      pin: "",
      reason: "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      try {
        await submitWealthTransaction({
          endpoint: "/addlumpsum",
          values,
          resetForm,
          onAfterMutation: fetchInvestments,
          fallbackError: "Lumpsum investment failed",
        });
      } finally {
        setSubmitting(false);
      }
    },
  });

  function handleAskHisaab() {
    const { amount, assetType, fundName, reason } = formik.values;
    askHisaab(() => {
      if (!amount || Number(amount) <= 0 || !assetType || !fundName.trim()) {
        return {
          ok: false,
          error: t("wealth.hisaab.fillFieldsError"),
        };
      }
      return {
        ok: true,
        query: {
          action: "lumpsum investment",
          amount: Number(amount),
          assetType,
          fundName: fundName.trim(),
          reason,
        },
      };
    });
  }

  if (formik.isSubmitting) {
    return <Loading />;
  }

  if (otpContext) {
    return (
      <TransactionOtpVerify
        message={otpContext.message}
        reasons={otpContext.reasons}
        onVerified={(data) =>
          handleOtpVerified(data, {
            resetForm: formik.resetForm,
            onAfterMutation: fetchInvestments,
          })
        }
        onCancel={cancelOtp}
      />
    );
  }

  if (resultState) {
    return (
      <TransactionResult
        decision={resultState.decision}
        reasons={resultState.reasons}
      />
    );
  }

  return (
    <div className={wealthStyles.pageWrap}>
      <div className={wealthStyles.topWorkspace}>
        <div className={formStyles.formCard}>
          <h2 className={formStyles.formTitle}>
            {t("wealth.lumpsumForm.title")}
          </h2>
          <form className={formStyles.form} onSubmit={formik.handleSubmit}>
            {formError && (
              <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
                {formError}
              </div>
            )}

            <div className={formStyles.formGroup}>
              <label htmlFor="amount" className={formStyles.label}>
                {t("wealth.lumpsumForm.amount")}
              </label>
              <input
                id="amount"
                name="amount"
                className={formStyles.input}
                type="number"
                placeholder={t("wealth.lumpsumForm.amountPlaceholder")}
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
              <label htmlFor="assetType" className={formStyles.label}>
                {t("wealth.common.assetType")}
              </label>
              <select
                id="assetType"
                name="assetType"
                className={formStyles.select}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.assetType}
              >
                <option value="" disabled>
                  {t("wealth.assetTypes.selectAssetType")}
                </option>
                <option value="MutualFund">
                  {t("wealth.assetTypes.mutualFund")}
                </option>
                <option value="Gold">
                  {t("wealth.assetTypes.goldDigital")}
                </option>
                <option value="Stocks">{t("wealth.assetTypes.stocks")}</option>
              </select>
              {formik.touched.assetType && formik.errors.assetType && (
                <div className={formStyles.fieldError}>
                  {formik.errors.assetType}
                </div>
              )}
            </div>

            <div className={formStyles.formGroup}>
              <label htmlFor="fundName" className={formStyles.label}>
                {t("wealth.common.fundName")}
              </label>
              <input
                id="fundName"
                name="fundName"
                className={formStyles.input}
                type="text"
                placeholder={t("wealth.lumpsumForm.fundNamePlaceholder")}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.fundName}
              />
              {formik.touched.fundName && formik.errors.fundName && (
                <div className={formStyles.fieldError}>
                  {formik.errors.fundName}
                </div>
              )}
            </div>

            <div className={formStyles.formGroup}>
              <label htmlFor="reason" className={formStyles.label}>
                {t("wealth.common.reason")}
              </label>
              <input
                id="reason"
                name="reason"
                className={formStyles.input}
                placeholder={t("wealth.common.reasonPlaceholder")}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.reason}
              />
              {formik.touched.reason && formik.errors.reason && (
                <div className={formStyles.fieldError}>
                  {formik.errors.reason}
                </div>
              )}
            </div>

            <div className={formStyles.formGroup}>
              <label htmlFor="purchaseDate" className={formStyles.label}>
                {t("wealth.lumpsumForm.purchaseDate")}
              </label>
              <input
                id="purchaseDate"
                name="purchaseDate"
                className={formStyles.input}
                type="date"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.purchaseDate}
              />
              {formik.touched.purchaseDate && formik.errors.purchaseDate && (
                <div className={formStyles.fieldError}>
                  {formik.errors.purchaseDate}
                </div>
              )}
            </div>

            <div className={formStyles.formGroup}>
              <label htmlFor="pin" className={formStyles.label}>
                {t("wealth.common.pin")}
              </label>
              <input
                id="pin"
                name="pin"
                className={formStyles.input}
                type="password"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.pin}
              />
              {formik.touched.pin && formik.errors.pin && (
                <div className={formStyles.fieldError}>{formik.errors.pin}</div>
              )}
            </div>

            <div className={formStyles.actionRow}>
              <button type="submit" className={formStyles.primaryBtn}>
                {t("wealth.lumpsumForm.submitButton")}
              </button>
              <button
                className={formStyles.advisorBtn}
                onClick={handleAskHisaab}
                type="button"
                disabled={hisaabLoading}
              >
                {hisaabLoading
                  ? t("common.reviewing")
                  : t("wealth.hisaab.askBefore")}
              </button>
            </div>
          </form>
        </div>

        <HisaabAdvisorPanel
          loading={hisaabLoading}
          error={hisaabError}
          answer={answer}
        />
      </div>

      {investments.length > 0 && (
        <div className={wealthStyles.tableSection}>
          <h3 className={wealthStyles.tableTitle}>
            {t("wealth.lumpsumForm.tableTitle")}
          </h3>
          <div className={wealthStyles.tableScroll}>
            <table className={wealthStyles.table}>
              <thead>
                <tr>
                  <th>{t("wealth.transferForm.fundName").replace(/:$/, "")}</th>
                  <th>{t("common.type")}</th>
                  <th>{t("wealth.lumpsumForm.invested")}</th>
                  <th>{t("wealth.lumpsumForm.units")}</th>
                  <th>{t("wealth.lumpsumForm.currentValue")}</th>
                  <th>{t("wealth.lumpsumForm.returns")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("common.date")}</th>
                </tr>
              </thead>
              <tbody>
                {investments.map((inv) => {
                  const hasReturns = inv.liveValue !== undefined;
                  const isPositive = (inv.absoluteReturns || 0) >= 0;
                  const statusClass =
                    wealthStyles[(inv.status || "active").toLowerCase()] || "";
                  return (
                    <tr key={inv._id}>
                      <td>{inv.schemeName || inv.fundName}</td>
                      <td>{inv.assetType}</td>
                      <td>
                        ₹{Number(inv.amountInvested).toLocaleString(locale)}
                      </td>
                      <td>
                        {inv.unitsPurchased
                          ? inv.unitsPurchased.toFixed(2)
                          : "—"}
                      </td>
                      <td>
                        {hasReturns
                          ? `₹${inv.liveValue.toLocaleString(locale)}`
                          : `₹${Number(inv.currentValue).toLocaleString(locale)}`}
                      </td>
                      <td>
                        {hasReturns ? (
                          <span
                            className={
                              isPositive
                                ? wealthStyles.returnPositive
                                : wealthStyles.returnNegative
                            }
                          >
                            {isPositive ? "+" : ""}₹
                            {inv.absoluteReturns.toLocaleString(locale)} (
                            {isPositive ? "+" : ""}
                            {inv.returnsPercent}%)
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span
                          className={`${wealthStyles.statusBadge} ${statusClass}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td>
                        {new Date(inv.purchaseDate).toLocaleDateString(locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
