import { useState, useEffect } from "react";
import { useFormik } from "formik";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import DebtCard from "../../components/debtCard/DebtCard";
import { useTranslation } from "react-i18next";

export default function AddDebt() {
  const { t } = useTranslation("translation", { keyPrefix: "debt" });
  const { requestWithAuth } = useAuth();
  const { debts, refreshFinanceData } = useFinance();

  const [editingDebt, setEditingDebt] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  const validate = (values) => {
    const errors = {};

    if (!values.debtName || !values.debtName.trim()) {
      errors.debtName = "Required";
    } else if (values.debtName.trim().length > 100) {
      errors.debtName = "Must be 100 characters or less";
    }

    const total = Number(values.totalAmount);
    if (
      values.totalAmount === "" ||
      values.totalAmount === null ||
      !Number.isFinite(total)
    ) {
      errors.totalAmount = "Required";
    } else if (total <= 0) {
      errors.totalAmount = "Amount must be greater than 0";
    }

    const remaining = Number(values.remainingBalance);
    if (
      values.remainingBalance === "" ||
      values.remainingBalance === null ||
      !Number.isFinite(remaining)
    ) {
      errors.remainingBalance = "Required";
    } else if (remaining < 0) {
      errors.remainingBalance = "Cannot be negative";
    } else if (Number.isFinite(total) && remaining > total) {
      errors.remainingBalance = "Cannot exceed total amount";
    }

    const emi = Number(values.monthlyEMI);
    if (
      values.monthlyEMI === "" ||
      values.monthlyEMI === null ||
      !Number.isFinite(emi)
    ) {
      errors.monthlyEMI = "Required";
    } else if (emi <= 0) {
      errors.monthlyEMI = "EMI must be greater than 0";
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
              ? "Debt updated successfully."
              : "Debt added successfully.",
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
          text: `Recorded EMI payment for ${debt.debtName}.`,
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
        setBanner({ type: "success", text: "Debt deleted." });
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
      <div className="card-container">
        {debts.length === 0 ? (
          <p style={{ opacity: 0.75, padding: "1rem" }}>
            No active debts recorded.
          </p>
        ) : (
          debts.map((item) => {
            const total = Number(item.totalAmount) || 0;
            const remaining = Number(item.remainingBalance) || 0;
            const progress =
              total > 0
                ? Math.max(
                    0,
                    Math.min(100, Math.round(((total - remaining) / total) * 100)),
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

      <div className="box">
        <div className="login-title">
          {editingDebt ? "Update Debt" : t("title")}
        </div>
        <form className="login-box" onSubmit={formik.handleSubmit}>
          {banner && (
            <div
              className={`form-banner ${
                banner.type === "error"
                  ? "form-banner-error"
                  : "form-banner-success"
              }`}
            >
              {banner.text}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="debtName" className="email-and-password">
              {t("debtName")}
            </label>
            <input
              id="debtName"
              name="debtName"
              className="email-bar"
              type="text"
              placeholder={t("debtNamePlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.debtName}
            />
            {formik.touched.debtName && formik.errors.debtName ? (
              <div className="error">{formik.errors.debtName}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="totalAmount" className="email-and-password">
              {t("totalAmount")}
            </label>
            <input
              id="totalAmount"
              name="totalAmount"
              className="email-bar"
              type="number"
              placeholder={t("totalAmountPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.totalAmount}
            />
            {formik.touched.totalAmount && formik.errors.totalAmount ? (
              <div className="error">{formik.errors.totalAmount}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="remainingBalance" className="email-and-password">
              {t("remainingBalance")}
            </label>
            <input
              id="remainingBalance"
              name="remainingBalance"
              className="email-bar"
              type="number"
              placeholder={t("remainingBalancePlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.remainingBalance}
            />
            {formik.touched.remainingBalance &&
            formik.errors.remainingBalance ? (
              <div className="error">{formik.errors.remainingBalance}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="monthlyEMI" className="email-and-password">
              {t("monthlyEmi")}
            </label>
            <input
              id="monthlyEMI"
              name="monthlyEMI"
              className="email-bar"
              type="number"
              placeholder={t("monthlyEmiPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.monthlyEMI}
            />
            {formik.touched.monthlyEMI && formik.errors.monthlyEMI ? (
              <div className="error">{formik.errors.monthlyEMI}</div>
            ) : null}
          </div>

          <button
            type="submit"
            className="sign-up"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting
              ? "Saving..."
              : editingDebt
                ? "Save Debt Changes"
                : t("submitButton")}
          </button>

          {editingDebt && (
            <button
              type="button"
              className="form-secondary-btn"
              onClick={() => {
                setEditingDebt(null);
                setBanner(null);
              }}
            >
              Cancel Edit
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
