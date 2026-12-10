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

function BankAccountFields({ formik, t }) {
  return (
    <>
      <div className={formStyles.formGroup}>
        <label htmlFor="destAccountNumber" className={formStyles.label}>
          {t("wealth.transferForm.accountNumber")}
        </label>
        <input
          id="destAccountNumber"
          name="destAccountNumber"
          className={formStyles.input}
          type="text"
          placeholder={t("wealth.transferForm.accountNumberPlaceholder")}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.destAccountNumber}
        />
        {formik.touched.destAccountNumber &&
          formik.errors.destAccountNumber && (
            <div className={formStyles.fieldError}>
              {formik.errors.destAccountNumber}
            </div>
          )}
      </div>
      <div className={formStyles.formGroup}>
        <label htmlFor="destIfsc" className={formStyles.label}>
          {t("wealth.transferForm.ifscCode")}
        </label>
        <input
          id="destIfsc"
          name="destIfsc"
          className={formStyles.input}
          type="text"
          placeholder={t("wealth.transferForm.ifscPlaceholder")}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.destIfsc}
        />
        {formik.touched.destIfsc && formik.errors.destIfsc && (
          <div className={formStyles.fieldError}>{formik.errors.destIfsc}</div>
        )}
      </div>
      <div className={formStyles.formGroup}>
        <label htmlFor="destBankName" className={formStyles.label}>
          {t("wealth.transferForm.bankName")}
        </label>
        <input
          id="destBankName"
          name="destBankName"
          className={formStyles.input}
          type="text"
          placeholder={t("wealth.transferForm.bankNamePlaceholder")}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.destBankName}
        />
        {formik.touched.destBankName && formik.errors.destBankName && (
          <div className={formStyles.fieldError}>
            {formik.errors.destBankName}
          </div>
        )}
      </div>
    </>
  );
}

export default function TransferWithdraw() {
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
    clearFeedback,
    askHisaab,
    submitWealthTransaction,
    handleOtpVerified,
    cancelOtp,
  } = useWealthTransaction();

  const [activeInvestments, setActiveInvestments] = useState([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const loadActiveInvestments = useCallback(async () => {
    try {
      const res = await requestWithAuth("/active-investments");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to fetch investments", err);
      return [];
    }
  }, [requestWithAuth]);

  const fetchActiveInvestments = useCallback(async () => {
    const list = await loadActiveInvestments();
    setActiveInvestments(list);
  }, [loadActiveInvestments]);

  const validate = (values) => {
    const errors = {};

    if (!values.transactionType) {
      errors.transactionType = t("validation.required");
    }

    if (!values.amount || Number(values.amount) <= 0) {
      errors.amount = t("validation.enterValidAmount");
    }

    if (values.transactionType === "Redeem" && !values.investmentId) {
      errors.investmentId = t("validation.selectInvestment");
    }

    if (values.transactionType === "Transfer") {
      if (!values.destinationType) {
        errors.destinationType = t("validation.requiredForTransfers");
      }
      if (!values.destAccountNumber || !values.destAccountNumber.trim()) {
        errors.destAccountNumber = t("validation.required");
      }
      if (!values.destIfsc || !values.destIfsc.trim()) {
        errors.destIfsc = t("validation.required");
      }
      if (!values.destBankName || !values.destBankName.trim()) {
        errors.destBankName = t("validation.required");
      }
    }

    if (values.transactionType === "MakeTransaction") {
      if (!values.description || !values.description.trim()) {
        errors.description = t("validation.required");
      } else if (values.description.trim().length > 200) {
        errors.description = t("validation.maxChars200");
      }

      if (!values.category) {
        errors.category = t("validation.selectCategory");
      }
    }

    if (!values.transactionDate) {
      errors.transactionDate = t("validation.required");
    }

    if (!values.pin) {
      errors.pin = t("validation.required");
    }

    return errors;
  };

  const formik = useFormik({
    initialValues: {
      transactionType: "",
      investmentId: "",
      sourceType: "",
      amount: "",
      assetType: "",
      destinationType: "BankAccount",
      destAccountNumber: "",
      destIfsc: "",
      destBankName: "",
      transactionDate: "",
      reason: "",
      fundName: "",
      description: "",
      category: "",
      pin: "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      try {
        await submitWealthTransaction({
          endpoint: "/transferwithdraw",
          values,
          resetForm,
          onAfterMutation:
            values.transactionType === "Redeem"
              ? fetchActiveInvestments
              : undefined,
          fallbackError: "Transaction failed",
        });
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (formik.values.transactionType !== "Redeem") return undefined;
    let cancelled = false;
    loadActiveInvestments().then((list) => {
      if (!cancelled) {
        setActiveInvestments(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [formik.values.transactionType, loadActiveInvestments]);

  function handleAskHisaab() {
    const { amount, assetType, reason, fundName, transactionType } =
      formik.values;
    askHisaab(() => {
      if (!amount || Number(amount) <= 0 || !transactionType) {
        return {
          ok: false,
          error: t("wealth.hisaab.fillFieldsError"),
        };
      }
      return {
        ok: true,
        query: {
          action: transactionType === "Redeem" ? "redeem" : "transfer",
          amount: Number(amount),
          assetType,
          reason,
          fundName,
        },
      };
    });
  }

  const isTransfer = formik.values.transactionType === "Transfer";
  const isRedeem = formik.values.transactionType === "Redeem";
  const isMakeTransaction = formik.values.transactionType === "MakeTransaction";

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
            onAfterMutation: fetchActiveInvestments,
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
            {t("wealth.transferForm.title")}
          </h2>
          <form className={formStyles.form} onSubmit={formik.handleSubmit}>
            {formError && (
              <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
                {formError}
              </div>
            )}

            <div className={formStyles.formGroup}>
              <label htmlFor="transactionType" className={formStyles.label}>
                {t("wealth.transferForm.transactionType")}
              </label>
              <select
                id="transactionType"
                name="transactionType"
                className={formStyles.select}
                onChange={(e) => {
                  formik.handleChange(e);
                  clearFeedback();
                  if (e.target.value === "Transfer") {
                    formik.setFieldValue("destinationType", "BankAccount");
                    formik.setFieldValue("fundName", "");
                  }
                }}
                onBlur={formik.handleBlur}
                value={formik.values.transactionType}
              >
                <option value="" disabled>
                  {t("wealth.transferForm.selectType")}
                </option>
                <option value="Transfer">
                  {t("wealth.transferForm.transfer")}
                </option>
                <option value="Redeem">
                  {t("wealth.transferForm.redeem")}
                </option>
                <option value="MakeTransaction">
                  {t("wealth.transferForm.makeTransaction")}
                </option>
              </select>
              {formik.touched.transactionType &&
                formik.errors.transactionType && (
                  <div className={formStyles.fieldError}>
                    {formik.errors.transactionType}
                  </div>
                )}
            </div>

            <div className={formStyles.formGroup}>
              <label htmlFor="amount" className={formStyles.label}>
                {t("wealth.transferForm.amount")}
              </label>
              <input
                id="amount"
                name="amount"
                className={formStyles.input}
                type="number"
                placeholder={t("wealth.transferForm.amountPlaceholder")}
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

            {isRedeem && (
              <div className={formStyles.formGroup}>
                <label htmlFor="investmentId" className={formStyles.label}>
                  {t("wealth.transferForm.redeemFrom")}
                </label>
                {activeInvestments.length === 0 ? (
                  <p className={formStyles.fieldError}>
                    {t("wealth.transferForm.noActiveInvestments")}
                  </p>
                ) : (
                  <select
                    id="investmentId"
                    name="investmentId"
                    className={formStyles.select}
                    onChange={(e) => {
                      formik.handleChange(e);
                      const selected = activeInvestments.find(
                        (inv) => inv._id === e.target.value,
                      );
                      if (selected) {
                        formik.setFieldValue("fundName", selected.fundName);
                        formik.setFieldValue("assetType", selected.assetType);
                        formik.setFieldValue("sourceType", selected.assetType);
                      }
                    }}
                    onBlur={formik.handleBlur}
                    value={formik.values.investmentId || ""}
                  >
                    <option value="" disabled>
                      {t("wealth.transferForm.redeemFromDefault")}
                    </option>
                    {activeInvestments.map((inv) => {
                      const available =
                        inv.currentValue - (inv.redeemedAmount || 0);
                      return (
                        <option key={inv._id} value={inv._id}>
                          {inv.fundName} ({inv.assetType}) — ₹
                          {available.toLocaleString(locale)}{" "}
                          {t("wealth.transferForm.available")}
                        </option>
                      );
                    })}
                  </select>
                )}
                {formik.touched.investmentId && formik.errors.investmentId && (
                  <div className={formStyles.fieldError}>
                    {formik.errors.investmentId}
                  </div>
                )}
              </div>
            )}

            {isTransfer && (
              <>
                <div className={formStyles.formGroup}>
                  <label htmlFor="destinationType" className={formStyles.label}>
                    {t("wealth.transferForm.destinationType")}
                  </label>
                  <select
                    id="destinationType"
                    name="destinationType"
                    className={formStyles.select}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    value={formik.values.destinationType}
                  >
                    <option value="BankAccount">
                      {t("wealth.transferForm.bankAccount")}
                    </option>
                  </select>
                  {formik.touched.destinationType &&
                    formik.errors.destinationType && (
                      <div className={formStyles.fieldError}>
                        {formik.errors.destinationType}
                      </div>
                    )}
                </div>

                {formik.values.destinationType === "BankAccount" && (
                  <BankAccountFields formik={formik} t={t} />
                )}
              </>
            )}

            {isMakeTransaction && (
              <>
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
              </>
            )}

            {(isTransfer || isRedeem) && (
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
            )}

            <div className={formStyles.formGroup}>
              <label htmlFor="transactionDate" className={formStyles.label}>
                {t("wealth.transferForm.transactionDate")}
              </label>
              <input
                id="transactionDate"
                name="transactionDate"
                className={formStyles.input}
                type="date"
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                value={formik.values.transactionDate}
              />
              {formik.touched.transactionDate &&
                formik.errors.transactionDate && (
                  <div className={formStyles.fieldError}>
                    {formik.errors.transactionDate}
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
                {isTransfer
                  ? t("wealth.transferForm.transferButton")
                  : isRedeem
                    ? t("wealth.transferForm.redeemButton")
                    : isMakeTransaction
                      ? t("wealth.transferForm.makeTransactionButton")
                      : t("wealth.transferForm.submitButton")}
              </button>
              {isRedeem && (
                <button
                  className={formStyles.advisorBtn}
                  type="button"
                  onClick={handleAskHisaab}
                  disabled={hisaabLoading}
                >
                  {hisaabLoading
                    ? t("common.reviewing")
                    : t("wealth.hisaab.askBefore")}
                </button>
              )}
            </div>
          </form>
        </div>

        <HisaabAdvisorPanel
          loading={hisaabLoading}
          error={hisaabError}
          answer={answer}
        />
      </div>
    </div>
  );
}
