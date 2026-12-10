import { useState, useEffect } from "react";
import { useFormik } from "formik";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import { getNumberLocale } from "../../utils/functions";
import GoalCard from "../../components/goalCard/GoalCard";
import cardStyles from "../../styles/cards.module.css";
import formStyles from "../../styles/forms.module.css";

function toDateInputValue(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function SetGoal() {
  const { t, i18n } = useTranslation();
  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);
  const { requestWithAuth } = useAuth();
  const { goals, refreshFinanceData } = useFinance();

  const [editingGoal, setEditingGoal] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, []);

  const validate = (values) => {
    const errors = {};

    if (!values.goalName || !values.goalName.trim()) {
      errors.goalName = t("validation.required");
    } else if (values.goalName.trim().length > 100) {
      errors.goalName = t("validation.maxChars100");
    }

    const target = Number(values.targetAmount);
    if (
      values.targetAmount === "" ||
      values.targetAmount === null ||
      !Number.isFinite(target)
    ) {
      errors.targetAmount = t("validation.required");
    } else if (target <= 0) {
      errors.targetAmount = t("validation.amountGreaterThanZero");
    }

    const progress = Number(values.currentProgress);
    if (
      values.currentProgress === "" ||
      values.currentProgress === null ||
      !Number.isFinite(progress)
    ) {
      errors.currentProgress = t("validation.required");
    } else if (progress < 0) {
      errors.currentProgress = t("validation.cannotBeNegative");
    }

    if (!values.targetDate) {
      errors.targetDate = t("validation.required");
    }

    if (!values.priority) {
      errors.priority = t("validation.required");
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
              ? t("goals.updatedSuccess")
              : t("goals.addedSuccess"),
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
        setBanner({ type: "success", text: t("goals.deletedSuccess") });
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
      <div className={cardStyles.cardGrid}>
        {goals.length === 0 ? (
          <p className={cardStyles.emptyNotice}>{t("goals.empty")}</p>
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
                    ? new Date(point.targetDate).toLocaleDateString(locale)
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

      <div className={formStyles.formCard}>
        <h2 className={formStyles.formTitle}>
          {editingGoal ? t("goals.updateTitle") : t("goals.title")}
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
            <label htmlFor="goalName" className={formStyles.label}>
              {t("goals.goalName")}
            </label>
            <input
              id="goalName"
              name="goalName"
              className={formStyles.input}
              type="text"
              placeholder={t("goals.goalNamePlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.goalName}
            />
            {formik.touched.goalName && formik.errors.goalName ? (
              <div className={formStyles.fieldError}>
                {formik.errors.goalName}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="targetAmount" className={formStyles.label}>
              {t("goals.targetAmount")}
            </label>
            <input
              id="targetAmount"
              name="targetAmount"
              className={formStyles.input}
              type="number"
              placeholder={t("goals.targetAmountPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.targetAmount}
            />
            {formik.touched.targetAmount && formik.errors.targetAmount ? (
              <div className={formStyles.fieldError}>
                {formik.errors.targetAmount}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="currentProgress" className={formStyles.label}>
              {t("goals.currentSaved")}
            </label>
            <input
              id="currentProgress"
              name="currentProgress"
              className={formStyles.input}
              type="number"
              placeholder={t("goals.currentSavedPlaceholder")}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.currentProgress}
            />
            {formik.touched.currentProgress && formik.errors.currentProgress ? (
              <div className={formStyles.fieldError}>
                {formik.errors.currentProgress}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="targetDate" className={formStyles.label}>
              {t("goals.targetDate")}
            </label>
            <input
              id="targetDate"
              name="targetDate"
              className={formStyles.input}
              type="date"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.targetDate}
            />
            {formik.touched.targetDate && formik.errors.targetDate ? (
              <div className={formStyles.fieldError}>
                {formik.errors.targetDate}
              </div>
            ) : null}
          </div>

          <div className={formStyles.formGroup}>
            <label htmlFor="priority" className={formStyles.label}>
              {t("goals.priorityLevel")}
            </label>
            <select
              id="priority"
              name="priority"
              className={formStyles.select}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.priority}
            >
              <option value="High">{t("goals.priorities.high")}</option>
              <option value="Medium">{t("goals.priorities.medium")}</option>
              <option value="Low">{t("goals.priorities.low")}</option>
            </select>
            {formik.touched.priority && formik.errors.priority ? (
              <div className={formStyles.fieldError}>
                {formik.errors.priority}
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
              : editingGoal
                ? t("goals.saveChanges")
                : t("goals.submitButton")}
          </button>

          {editingGoal && (
            <button
              type="button"
              className={formStyles.secondaryBtn}
              onClick={() => {
                setEditingGoal(null);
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
