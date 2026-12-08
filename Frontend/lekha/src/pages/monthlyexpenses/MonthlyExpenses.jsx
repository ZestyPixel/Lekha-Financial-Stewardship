import { useState, useEffect, useMemo } from "react";
import { useFormik } from "formik";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import {
  formatCurrency,
  filterCurrentMonthExpenses,
} from "../../utils/functions";

export default function MonthlyExpenses() {
  const { requestWithAuth } = useAuth();
  const { transactions, refreshFinanceData } = useFinance();
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({
      top: 0,
      behavior: "smooth",
    });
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
      errors.amount = "Enter an expense amount greater than 0";
    }

    if (!values.description || !values.description.trim()) {
      errors.description = "Required";
    } else if (values.description.trim().length > 200) {
      errors.description = "Must be 200 characters or less";
    }

    if (!values.category) {
      errors.category = "Please select a category";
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
            text: "Expense recorded and deducted from Bank Account.",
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

  const currentMonthLabel = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <div className="expense-overview-box">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <h3 style={{ margin: 0 }}>Expenses — {currentMonthLabel}</h3>
          <strong>Total: {formatCurrency(totalMonthSpent)}</strong>
        </div>

        {Object.keys(categoryTotals).length > 0 && (
          <div className="expense-category-pills">
            {Object.entries(categoryTotals).map(([cat, sum]) => (
              <span key={cat} className="expense-pill">
                {cat}: {formatCurrency(sum)}
              </span>
            ))}
          </div>
        )}

        {currentMonthExpenses.length === 0 ? (
          <p style={{ opacity: 0.75, marginTop: "12px", marginBottom: 0 }}>
            No expenses recorded for {currentMonthLabel} yet.
          </p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: "12px" }}>
            <table className="expense-list-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {currentMonthExpenses.map((tx, idx) => (
                  <tr key={tx._id || `exp-${idx}`}>
                    <td>
                      {tx.createdAt
                        ? new Date(tx.createdAt).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td>{tx.category}</td>
                    <td>{tx.description || "—"}</td>
                    <td>{formatCurrency(tx.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="box">
        <div className="login-title">Track Expense</div>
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
            <label htmlFor="amount" className="email-and-password">
              Amount (₹):
            </label>
            <input
              id="amount"
              name="amount"
              className="email-bar"
              type="number"
              placeholder="Enter expense amount (Ex: 500)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.amount}
            />
            {formik.touched.amount && formik.errors.amount && (
              <div className="error">{formik.errors.amount}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description" className="email-and-password">
              Description:
            </label>
            <input
              id="description"
              name="description"
              className="email-bar"
              type="text"
              placeholder="Ex: Chai Garam, Groceries, Electricity Bill"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.description}
            />
            {formik.touched.description && formik.errors.description && (
              <div className="error">{formik.errors.description}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="category" className="email-and-password">
              Expense Category:
            </label>
            <select
              id="category"
              name="category"
              className="email-bar"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.category}
            >
              <option value="" disabled>
                Select a category
              </option>
              <option value="Housing">Housing & Utilities</option>
              <option value="Food">Food & Dining</option>
              <option value="Transportation">Transportation</option>
              <option value="Lifestyle">Lifestyle & Leisure</option>
              <option value="Health">Health & Wellness</option>
              <option value="Financial">Financial Obligations</option>
              <option value="Savings">Savings & Investments</option>
              <option value="Miscellaneous">Miscellaneous</option>
            </select>
            {formik.touched.category && formik.errors.category && (
              <div className="error">{formik.errors.category}</div>
            )}
          </div>

          <button
            type="submit"
            className="sign-up"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting ? "Recording..." : "Track Expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
