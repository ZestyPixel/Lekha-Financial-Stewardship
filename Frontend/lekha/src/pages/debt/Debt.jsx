import { useState, useEffect } from "react";
import { useFormik } from "formik";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import DebtCard from "../../components/debtCard/DebtCard";
import { useTranslation } from "react-i18next";
import cardStyles from "../../styles/cards.module.css";
import formStyles from "../../styles/forms.module.css";

export default function AddDebt() {
  const { t } = useTranslation();
  const { requestWithAuth } = useAuth();
  const { debts, refreshFinanceData } = useFinance();

  const [editingDebt, setEditingDebt] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, []);

  const validate = (values) => {
    const errors = {};

    if (!values.debtName || !values.debtName.trim()) {
      errors.debtName = t("validation.required");
    } else if (values.debtName.trim().length > 100) {
      errors.debtName = t("validation.maxChars100");
    }

    const total = Number(values.totalAmount);
    if (
      values.totalAmount === "" ||
      values.totalAmount === null ||
      !Number.isFinite(total)
    ) {
      errors.totalAmount = t("validation.required");
    } else if (total <= 0) {
      errors.totalAmount = t("validation.amountGreaterThanZero");
    }

    const remaining = Number(values.remainingBalance);
    if (
      values.remainingBalance === "" ||
      values.remainingBalance === null ||
      !Number.isFinite(remaining)
    ) {
      errors.remainingBalance = t("validation.required");
    } else if (remaining < 0) {
      errors.remainingBalance = t("validation.cannotBeNegative");
    } else if (Number.isFinite(total) && remaining > total) {
      errors.remainingBalance = t("validation.cannotExceedTotal");
    }

    const emi = Number(values.monthlyEMI);
    if (
      values.monthlyEMI === "" ||
      values.monthlyEMI === null ||
      !Number.isFinite(emi)
    ) {
      errors.monthlyEMI = t("validation.required");
    } else if (emi <= 0) {
      errors.monthlyEMI = t("validation.emiGreaterThanZero");
    }

    return errors;
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      debtName: editingDebt?.debtName ?? "",
      totalAmount: editingDebt?.totalAmount ?? "",
      remainingBalance: editingDebt?.remainingBalance ?? "",
      monthlyEMI: editingDebt?.monthlyEMI ?? "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setBanner(null);
      try {
        const payload = {
          debtName: values.debtName.trim(),
          totalAmount: Number(values.totalAmount),
          remainingBalance: Number(values.remainingBalance),
          monthlyEMI: Number(values.monthlyEMI),
        };

        const url = editingDebt ? `/debts/${editingDebt._id}` : "/adddebt";
        const method = editingDebt ? "PUT" : "POST";

        const response = await requestWithAuth(url, {
          method,
          body: JSON.stringify(payload),
        });
        const result = await response.json();

        if (response.ok && result.success) {
          await refreshFinanceData();
          setEditingDebt(null);
          resetForm();
          setBanner({
            type: "success",
            text: editingDebt
              ? t("debt.updatedSuccess")
              : t("debt.addedSuccess"),
          });
        } else {
          setBanner({
            type: "error",
            text: result.error || "Failed to save debt.",
          });
        }
      } catch (error) {
        console.error("Save Debt failed:", error);
        setBanner({ type: "error", text: "Failed to save debt." });
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function handlePayEmi(debt) {
    if (!debt?._id) return;
    const paymentAmount = Math.min(
      Number(debt.monthlyEMI) || 0,
      Number(debt.remainingBalance) || 0,
    );
    if (paymentAmount <= 0) return;

    setBusyId(debt._id);
    setBanner(null);
    try {
      const response = await requestWithAuth(`/debts/${debt._id}`, {
        method: "PUT",
        body: JSON.stringify({ paymentAmount }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        await refreshFinanceData();
        setBanner({
          type: "success",
          text: `${t("debt.emiPaidSuccess")} (${debt.debtName})`,
        });
      } else {
        setBanner({
          type: "error",
          text: result.error || "Failed to record EMI payment.",
        });
      }
    } catch (error) {
      console.error("Pay EMI failed:", error);
      setBanner({ type: "error", text: "Failed to record EMI payment." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    if (!id) return;
    setBusyId(id);
    setBanner(null);
    try {
      const response = await requestWithAuth(`/debts/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (response.ok && result.success) {
        if (editingDebt?._id === id) {
          setEditingDebt(null);
        }
        await refreshFinanceData();
        setBanner({ type: "success", text: t("debt.deletedSuccess") });
      } else {
        setBanner({
          type: "error",
          text: result.error || "Failed to delete debt.",
        });
      }
    } catch (error) {
      console.error("Delete Debt failed:", error);
      setBanner({ type: "error", text: "Failed to delete debt." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className={cardStyles.cardGrid}>
        {debts.length === 0 ? (
          <p className={cardStyles.emptyNotice}>{t("debt.empty")}</p>
        ) : (
          debts.map((item) => {
            const total = Number(item.totalAmount) || 0;
            const remaining = Number(item.remainingBalance) || 0;
            const progress =
              total > 0
                ? Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round(((total - remaining) / total) * 100),
                    ),
                  )
                : 0;
            return (
              <DebtCard
                key={item._id}
                id={item._id}
                Name={item.debtName}
                Total={total}
                Remaining={remaining}
                EMI={item.monthlyEMI}
                Progress={progress}
                busy={busyId === item._id}
                onPayEmi={() => handlePayEmi(item)}
                onEdit={() => {
                  setBanner(null);
                  setEditingDebt(item);
                }}
                onDelete={() => handleDelete(item._id)}
              />
            );
          })
        )}
      </div>

      <div className={formStyles.formCard}>
        <h2 className={formStyles.formTitle}>
          {editingDebt ? t("debt.updateTitle") : t("debt.title")}
        </h2>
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
            <label htmlFor="debtName" className={formStyles.label}>
              {t("debt.debtName")}
            </label>
            <input
              id="debtName"
              name="debtName"
              className={formStyles.input}
              type="text"
              placeholder={t("debt.debtNamePlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.debtName}
            />
            {formik.touched.debtName && formik.errors.debtName ? (
              <div className={formStyles.fieldError}>
                {formik.errors.debtName}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="totalAmount" className={formStyles.label}>
              {t("debt.totalAmount")}
            </label>
            <input
              id="totalAmount"
              name="totalAmount"
              className={formStyles.input}
              type="number"
              placeholder={t("debt.totalAmountPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.totalAmount}
            />
            {formik.touched.totalAmount && formik.errors.totalAmount ? (
              <div className={formStyles.fieldError}>
                {formik.errors.totalAmount}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="remainingBalance" className={formStyles.label}>
              {t("debt.remainingBalance")}
            </label>
            <input
              id="remainingBalance"
              name="remainingBalance"
              className={formStyles.input}
              type="number"
              placeholder={t("debt.remainingPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.remainingBalance}
            />
            {formik.touched.remainingBalance &&
            formik.errors.remainingBalance ? (
              <div className={formStyles.fieldError}>
                {formik.errors.remainingBalance}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="monthlyEMI" className={formStyles.label}>
              {t("debt.monthlyEmi")}
            </label>
            <input
              id="monthlyEMI"
              name="monthlyEMI"
              className={formStyles.input}
              type="number"
              placeholder={t("debt.emiPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.monthlyEMI}
            />
            {formik.touched.monthlyEMI && formik.errors.monthlyEMI ? (
              <div className={formStyles.fieldError}>
                {formik.errors.monthlyEMI}
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            className={formStyles.primaryBtn}
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting
              ? t("common.saving")
              : editingDebt
                ? t("debt.saveChanges")
                : t("debt.submitButton")}
          </button>

          {editingDebt && (
            <button
              type="button"
              className={formStyles.secondaryBtn}
              onClick={() => {
                setEditingDebt(null);
                setBanner(null);
              }}
            >
              {t("common.cancelEdit")}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
