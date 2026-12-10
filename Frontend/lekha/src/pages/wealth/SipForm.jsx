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

function getDateSuffixKey(day) {
  if (day === 1) return "wealth.sipForm.dateSuffixSt";
  if (day === 2) return "wealth.sipForm.dateSuffixNd";
  if (day === 3) return "wealth.sipForm.dateSuffixRd";
  return "wealth.sipForm.dateSuffixTh";
}

export default function SIPInvestment() {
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

  const [sipActionBanner, setSipActionBanner] = useState(null);
  const [busySipId, setBusySipId] = useState(null);
  const [sips, setSips] = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const loadSips = useCallback(async () => {
    try {
      const res = await requestWithAuth("/sips");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to fetch SIPs", err);
      return [];
    }
  }, [requestWithAuth]);

  const fetchSips = useCallback(async () => {
    const list = await loadSips();
    setSips(list);
  }, [loadSips]);

  useEffect(() => {
    let cancelled = false;
    loadSips().then((list) => {
      if (!cancelled) {
        setSips(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadSips]);

  async function handleSipStatusChange(id, status) {
    if (!id) return;
    setBusySipId(id);
    setSipActionBanner(null);
    try {
      const res = await requestWithAuth(`/sips/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        await fetchSips();
        setSipActionBanner({
          type: "success",
          text: `${t("wealth.sipForm.statusUpdated")} (${status})`,
        });
      } else {
        setSipActionBanner({
          type: "error",
          text: result.error || "Failed to update SIP status.",
        });
      }
    } catch (err) {
      console.error("Update SIP status failed:", err);
      setSipActionBanner({
        type: "error",
        text: "Failed to update SIP status.",
      });
    } finally {
      setBusySipId(null);
    }
  }

  async function handleDeleteSip(id) {
    if (!id) return;
    setBusySipId(id);
    setSipActionBanner(null);
    try {
      const res = await requestWithAuth(`/sips/${id}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (res.ok && result.success) {
        await fetchSips();
        setSipActionBanner({
          type: "success",
          text: t("wealth.sipForm.deleted"),
        });
      } else {
        setSipActionBanner({
          type: "error",
          text: result.error || "Failed to delete SIP.",
        });
      }
    } catch (err) {
      console.error("Delete SIP failed:", err);
      setSipActionBanner({ type: "error", text: "Failed to delete SIP." });
    } finally {
      setBusySipId(null);
    }
  }

  const validate = (values) => {
    const errors = {};
    if (!values.amount || Number(values.amount) <= 0) {
      errors.amount = t("validation.enterValidMonthlyAmount");
    }
    if (!values.assetType) {
      errors.assetType = t("validation.required");
    }
    if (!values.fundName || !values.fundName.trim()) {
      errors.fundName = t("validation.required");
    } else if (values.fundName.trim().length > 150) {
      errors.fundName = t("validation.maxChars150");
    }
    if (!values.sipDate) {
      errors.sipDate = t("validation.required");
    }
    if (!values.pin) {
      errors.pin = t("validation.required");
    }
    return errors;
  };

  const formik = useFormik({
    initialValues: {
      transactionType: "sip",
      amount: "",
      assetType: "",
      fundName: "",
      sipDate: "",
      reason: "",
      pin: "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      try {
        await submitWealthTransaction({
          endpoint: "/addsip",
          values,
          resetForm,
          onAfterMutation: fetchSips,
          fallbackError: "SIP setup failed",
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
          action: "start sip",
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
            onAfterMutation: fetchSips,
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
          <h2 className={formStyles.formTitle}>{t("wealth.sipForm.title")}</h2>
          <form className={formStyles.form} onSubmit={formik.handleSubmit}>
            {formError && (
              <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
                {formError}
              </div>
            )}

            <div className={formStyles.formGroup}>
              <label htmlFor="amount" className={formStyles.label}>
                {t("wealth.sipForm.monthlyAmount")}
              </label>
              <input
                id="amount"
                name="amount"
                className={formStyles.input}
                type="number"
                placeholder={t("wealth.sipForm.amountPlaceholder")}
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
                <option value="Stocks">{t("wealth.assetTypes.stocks")}</option>
                <option value="Gold">{t("wealth.assetTypes.gold")}</option>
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
                placeholder={t("wealth.sipForm.fundNamePlaceholder")}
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
              <label htmlFor="sipDate" className={formStyles.label}>
                {t("wealth.sipForm.debitDate")}
              </label>
              <select
                id="sipDate"
                name="sipDate"
                className={formStyles.select}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.sipDate}
              >
                <option value="" disabled>
                  {t("wealth.sipForm.selectDate")}
                </option>
                {[1, 5, 7, 10, 15, 20, 25, 28].map((d) => (
                  <option key={d} value={d}>
                    {d} {t(getDateSuffixKey(d))}
                  </option>
                ))}
              </select>
              {formik.touched.sipDate && formik.errors.sipDate && (
                <div className={formStyles.fieldError}>
                  {formik.errors.sipDate}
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
                {t("wealth.sipForm.submitButton")}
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

      {sips.length > 0 && (
        <div className={wealthStyles.tableSection}>
          <h3 className={wealthStyles.tableTitle}>
            {t("wealth.sipForm.tableTitle")}
          </h3>
          {sipActionBanner && (
            <div
              className={`${formStyles.banner} ${
                sipActionBanner.type === "error"
                  ? formStyles.bannerError
                  : formStyles.bannerSuccess
              }`}
            >
              {sipActionBanner.text}
            </div>
          )}
          <div className={wealthStyles.tableScroll}>
            <table className={wealthStyles.table}>
              <thead>
                <tr>
                  <th>{t("wealth.transferForm.fundName").replace(/:$/, "")}</th>
                  <th>{t("common.type")}</th>
                  <th>{t("wealth.sipForm.monthly")}</th>
                  <th>{t("wealth.sipForm.sipDateCol")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("wealth.sipForm.started")}</th>
                  <th>{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {sips.map((sip) => {
                  const isBusy = busySipId === sip._id;
                  const statusClass =
                    wealthStyles[(sip.status || "active").toLowerCase()] || "";
                  return (
                    <tr key={sip._id}>
                      <td>{sip.fundName}</td>
                      <td>{sip.assetType}</td>
                      <td>
                        ₹{Number(sip.monthlyAmount).toLocaleString(locale)}
                      </td>
                      <td>{sip.sipDate}</td>
                      <td>
                        <span
                          className={`${wealthStyles.statusBadge} ${statusClass}`}
                        >
                          {sip.status}
                        </span>
                      </td>
                      <td>
                        {new Date(
                          sip.startDate || sip.createdAt,
                        ).toLocaleDateString(locale)}
                      </td>
                      <td>
                        <div className={wealthStyles.sipActionGroup}>
                          {sip.status === "Active" && (
                            <button
                              type="button"
                              className={wealthStyles.sipActionBtn}
                              disabled={isBusy}
                              onClick={() =>
                                handleSipStatusChange(sip._id, "Paused")
                              }
                            >
                              {t("common.pause")}
                            </button>
                          )}
                          {sip.status === "Paused" && (
                            <button
                              type="button"
                              className={wealthStyles.sipActionBtn}
                              disabled={isBusy}
                              onClick={() =>
                                handleSipStatusChange(sip._id, "Active")
                              }
                            >
                              {t("common.resume")}
                            </button>
                          )}
                          {sip.status !== "Stopped" && (
                            <button
                              type="button"
                              className={wealthStyles.sipActionBtn}
                              disabled={isBusy}
                              onClick={() =>
                                handleSipStatusChange(sip._id, "Stopped")
                              }
                            >
                              {t("common.stop")}
                            </button>
                          )}
                          <button
                            type="button"
                            className={`${wealthStyles.sipActionBtn} ${wealthStyles.sipActionDanger}`}
                            disabled={isBusy}
                            onClick={() => handleDeleteSip(sip._id)}
                          >
                            {t("common.delete")}
                          </button>
                        </div>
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
