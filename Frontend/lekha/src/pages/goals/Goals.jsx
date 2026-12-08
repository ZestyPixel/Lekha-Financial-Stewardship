import "./Goals.css";
import { useState, useEffect } from "react";
import { useFormik } from "formik";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import GoalCard from "../../components/goalCard/GoalCard";

function toDateInputValue(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function SetGoal() {
  const { requestWithAuth } = useAuth();
  const { goals, refreshFinanceData } = useFinance();

  const [editingGoal, setEditingGoal] = useState(null);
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

    if (!values.goalName || !values.goalName.trim()) {
      errors.goalName = "Required";
    } else if (values.goalName.trim().length > 100) {
      errors.goalName = "Must be 100 characters or less";
    }

    const target = Number(values.targetAmount);
    if (
      values.targetAmount === "" ||
      values.targetAmount === null ||
      !Number.isFinite(target)
    ) {
      errors.targetAmount = "Required";
    } else if (target <= 0) {
      errors.targetAmount = "Amount must be greater than 0";
    }

    const progress = Number(values.currentProgress);
    if (
      values.currentProgress === "" ||
      values.currentProgress === null ||
      !Number.isFinite(progress)
    ) {
      errors.currentProgress = "Required";
    } else if (progress < 0) {
      errors.currentProgress = "Cannot be negative";
    }

    if (!values.targetDate) {
      errors.targetDate = "Required";
    }

    if (!values.priority) {
      errors.priority = "Required";
    }

    return errors;
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      goalName: editingGoal?.goalName ?? "",
      targetAmount: editingGoal?.targetAmount ?? "",
      currentProgress: editingGoal?.currentProgress ?? 0,
      targetDate: toDateInputValue(editingGoal?.targetDate),
      priority: editingGoal?.priority ?? "Medium",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setBanner(null);
      try {
        const payload = {
          goalName: values.goalName.trim(),
          targetAmount: Number(values.targetAmount),
          currentProgress: Number(values.currentProgress),
          targetDate: values.targetDate,
          priority: values.priority,
        };

        const url = editingGoal ? `/goals/${editingGoal._id}` : "/addgoal";
        const method = editingGoal ? "PUT" : "POST";

        const response = await requestWithAuth(url, {
          method,
          body: JSON.stringify(payload),
        });
        const result = await response.json();

        if (response.ok && result.success) {
          await refreshFinanceData();
          setEditingGoal(null);
          resetForm();
          setBanner({
            type: "success",
            text: editingGoal
              ? "Goal updated successfully."
              : "Goal added successfully.",
          });
        } else {
          setBanner({
            type: "error",
            text: result.error || "Failed to save goal.",
          });
        }
      } catch (error) {
        console.error("Save Goal failed:", error);
        setBanner({ type: "error", text: "Failed to save goal." });
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function handleDelete(id) {
    if (!id) return;
    setBusyId(id);
    setBanner(null);
    try {
      const response = await requestWithAuth(`/goals/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (response.ok && result.success) {
        if (editingGoal?._id === id) {
          setEditingGoal(null);
        }
        await refreshFinanceData();
        setBanner({ type: "success", text: "Goal deleted." });
      } else {
        setBanner({
          type: "error",
          text: result.error || "Failed to delete goal.",
        });
      }
    } catch (error) {
      console.error("Delete Goal failed:", error);
      setBanner({ type: "error", text: "Failed to delete goal." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="card-container">
        {goals.length === 0 ? (
          <p style={{ opacity: 0.75, padding: "1rem" }}>
            No financial goals set yet. Create your first goal below.
          </p>
        ) : (
          goals.map((point) => {
            const target = Number(point.targetAmount) || 0;
            const saved = Number(point.currentProgress) || 0;
            const pct =
              target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
            return (
              <GoalCard
                key={point._id}
                id={point._id}
                Goal={point.goalName}
                Target={target}
                Saved={saved}
                Date={
                  point.targetDate
                    ? new Date(point.targetDate).toLocaleDateString("en-IN")
                    : "—"
                }
                Progress={pct}
                Priority={point.priority}
                busy={busyId === point._id}
                onEdit={() => {
                  setBanner(null);
                  setEditingGoal(point);
                }}
                onDelete={() => handleDelete(point._id)}
              />
            );
          })
        )}
      </div>

      <div className="box">
        <div className="login-title">
          {editingGoal ? "Update Financial Goal" : "Set Financial Goal"}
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
            <label htmlFor="goalName" className="email-and-password">
              Goal Name:
            </label>
            <input
              id="goalName"
              name="goalName"
              className="email-bar"
              type="text"
              placeholder="Ex: Emergency Fund, Car Downpayment"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.goalName}
            />
            {formik.touched.goalName && formik.errors.goalName ? (
              <div className="error">{formik.errors.goalName}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="targetAmount" className="email-and-password">
              Target Amount:
            </label>
            <input
              id="targetAmount"
              name="targetAmount"
              className="email-bar"
              type="number"
              placeholder="Ex: 50000"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.targetAmount}
            />
            {formik.touched.targetAmount && formik.errors.targetAmount ? (
              <div className="error">{formik.errors.targetAmount}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="currentProgress" className="email-and-password">
              Current Saved:
            </label>
            <input
              id="currentProgress"
              name="currentProgress"
              className="email-bar"
              type="number"
              placeholder="Ex: 5000"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.currentProgress}
            />
            {formik.touched.currentProgress && formik.errors.currentProgress ? (
              <div className="error">{formik.errors.currentProgress}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="targetDate" className="email-and-password">
              Target Date:
            </label>
            <input
              id="targetDate"
              name="targetDate"
              className="email-bar"
              type="date"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.targetDate}
            />
            {formik.touched.targetDate && formik.errors.targetDate ? (
              <div className="error">{formik.errors.targetDate}</div>
            ) : null}
          </div>

          <div className="form-group">
            <label htmlFor="priority" className="email-and-password">
              Priority Level:
            </label>
            <select
              id="priority"
              name="priority"
              className="email-bar"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.priority}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            {formik.touched.priority && formik.errors.priority ? (
              <div className="error">{formik.errors.priority}</div>
            ) : null}
          </div>

          <button
            type="submit"
            className="sign-up"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting
              ? "Saving..."
              : editingGoal
                ? "Save Goal Changes"
                : "Set Goal"}
          </button>

          {editingGoal && (
            <button
              type="button"
              className="form-secondary-btn"
              onClick={() => {
                setEditingGoal(null);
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
