import { useState, useEffect } from "react";
import { useFormik } from "formik";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import formStyles from "../../styles/forms.module.css";

const REQUIRED_BUDGET_FIELDS = [
  "monthlyIncome",
  "bills",
  "food",
  "health",
  "lifestyle",
  "misc",
  "obligations",
  "savings",
  "transport",
];

const BUDGET_FIELD_KEYS = [
  { name: "bills", labelKey: "profile.budgets.bills", placeholderKey: "profile.budgets.billsPlaceholder" },
  { name: "food", labelKey: "profile.budgets.food", placeholderKey: "profile.budgets.foodPlaceholder" },
  { name: "health", labelKey: "profile.budgets.health", placeholderKey: "profile.budgets.healthPlaceholder" },
  { name: "lifestyle", labelKey: "profile.budgets.lifestyle", placeholderKey: "profile.budgets.lifestylePlaceholder" },
  { name: "obligations", labelKey: "profile.budgets.obligations", placeholderKey: "profile.budgets.obligationsPlaceholder" },
  { name: "transport", labelKey: "profile.budgets.transport", placeholderKey: "profile.budgets.transportPlaceholder" },
  { name: "misc", labelKey: "profile.budgets.misc", placeholderKey: "profile.budgets.miscPlaceholder" },
  { name: "savings", labelKey: "profile.budgets.savings", placeholderKey: "profile.budgets.savingsPlaceholder" },
];

function isBlank(val) {
  return val === "" || val === null || val === undefined;
}

export default function Profile() {
  const { t } = useTranslation();
  const { requestWithAuth } = useAuth();
  const { profile, refreshFinanceData } = useFinance();
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, []);

  const validate = (values) => {
    const errors = {};

    for (const field of REQUIRED_BUDGET_FIELDS) {
      if (isBlank(values[field])) {
        errors[field] = t("validation.required");
      } else {
        const num = Number(values[field]);
        if (!Number.isFinite(num) || num < 0) {
          errors[field] = t("validation.cannotBeNegative");
        }
      }
    }

    if (!isBlank(values.age)) {
      const ageNum = Number(values.age);
      if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 120) {
        errors.age = t("validation.enterValidAge");
      }
    }

    if (
      values.emergencyEmail &&
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(
        values.emergencyEmail.trim(),
      )
    ) {
      errors.emergencyEmail = t("validation.invalidEmail");
    }

    return errors;
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      monthlyIncome: profile?.monthlyIncome ?? "",
      age: profile?.age ?? "",
      riskProfile: profile?.riskProfile ?? "",
      bills: profile?.bills ?? "",
      food: profile?.food ?? "",
      health: profile?.health ?? "",
      lifestyle: profile?.lifestyle ?? "",
      misc: profile?.misc ?? "",
      obligations: profile?.obligations ?? "",
      savings: profile?.savings ?? "",
      transport: profile?.transport ?? "",
      number: profile?.number ?? "",
      emergencyEmail: profile?.emergencyEmail ?? "",
      emergencyNumber: profile?.emergencyNumber ?? "",
      duressPin: "",
    },
    validate,
    onSubmit: async (values, { setFieldValue, setSubmitting }) => {
      setBanner(null);
      try {
        const response = await requestWithAuth("/setprofile", {
          method: "POST",
          body: JSON.stringify(values),
        });

        const result = await response.json();

        if (response.ok && result.success) {
          await refreshFinanceData();
          setFieldValue("duressPin", "");
          setBanner({
            type: "success",
            text: t("profile.savedSuccess"),
          });
        } else {
          setBanner({
            type: "error",
            text: result.error || "Failed to save profile.",
          });
        }
      } catch (error) {
        console.error("Set Budget failed:", error);
        setBanner({ type: "error", text: "Failed to save profile." });
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className={formStyles.formCard}>
      <h2 className={formStyles.formTitle}>{t("profile.title")}</h2>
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
          <label htmlFor="monthlyIncome" className={formStyles.label}>
            {t("profile.monthlyIncome")}
          </label>
          <input
            id="monthlyIncome"
            name="monthlyIncome"
            className={formStyles.input}
            type="number"
            min="0"
            placeholder={t("profile.monthlyIncomePlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.monthlyIncome}
          />
          {formik.touched.monthlyIncome && formik.errors.monthlyIncome && (
            <div className={formStyles.fieldError}>
              {formik.errors.monthlyIncome}
            </div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="number" className={formStyles.label}>
            {t("profile.number")}
          </label>
          <input
            id="number"
            name="number"
            className={formStyles.input}
            type="tel"
            placeholder={t("profile.numberPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.number}
          />
          {formik.touched.number && formik.errors.number && (
            <div className={formStyles.fieldError}>{formik.errors.number}</div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="emergencyEmail" className={formStyles.label}>
            {t("profile.emergencyEmail")}
          </label>
          <input
            id="emergencyEmail"
            name="emergencyEmail"
            className={formStyles.input}
            type="email"
            placeholder={t("profile.emergencyEmailPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.emergencyEmail}
          />
          {formik.touched.emergencyEmail && formik.errors.emergencyEmail && (
            <div className={formStyles.fieldError}>
              {formik.errors.emergencyEmail}
            </div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="emergencyNumber" className={formStyles.label}>
            {t("profile.emergencyNumber")}
          </label>
          <input
            id="emergencyNumber"
            name="emergencyNumber"
            className={formStyles.input}
            type="tel"
            placeholder={t("profile.emergencyNumberPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.emergencyNumber}
          />
          {formik.touched.emergencyNumber && formik.errors.emergencyNumber && (
            <div className={formStyles.fieldError}>
              {formik.errors.emergencyNumber}
            </div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="age" className={formStyles.label}>
            {t("profile.age")}
          </label>
          <input
            id="age"
            name="age"
            className={formStyles.input}
            type="number"
            min="0"
            placeholder={t("profile.agePlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.age}
          />
          {formik.touched.age && formik.errors.age && (
            <div className={formStyles.fieldError}>{formik.errors.age}</div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="riskProfile" className={formStyles.label}>
            {t("profile.riskProfile")}
          </label>
          <select
            id="riskProfile"
            name="riskProfile"
            className={formStyles.select}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.riskProfile}
          >
            <option value="">{t("profile.riskProfiles.selectType")}</option>
            <option value="Aggressive">
              {t("profile.riskProfiles.aggressive")}
            </option>
            <option value="Balanced">
              {t("profile.riskProfiles.balanced")}
            </option>
            <option value="Conservative">
              {t("profile.riskProfiles.conservative")}
            </option>
          </select>
          {formik.touched.riskProfile && formik.errors.riskProfile && (
            <div className={formStyles.fieldError}>
              {formik.errors.riskProfile}
            </div>
          )}
        </div>

        {BUDGET_FIELD_KEYS.map(({ name, labelKey, placeholderKey }) => (
          <div key={name} className={formStyles.formGroup}>
            <label htmlFor={name} className={formStyles.label}>
              {t(labelKey)}
            </label>
            <input
              id={name}
              name={name}
              className={formStyles.input}
              type="number"
              min="0"
              placeholder={t(placeholderKey)}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values[name]}
            />
            {formik.touched[name] && formik.errors[name] && (
              <div className={formStyles.fieldError}>{formik.errors[name]}</div>
            )}
          </div>
        ))}

        <div className={formStyles.formGroup}>
          <label htmlFor="duressPin" className={formStyles.label}>
            {t("profile.duressPin")}
          </label>
          <input
            id="duressPin"
            name="duressPin"
            className={formStyles.input}
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            placeholder={t("profile.duressPinPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.duressPin}
          />
          {formik.touched.duressPin && formik.errors.duressPin && (
            <div className={formStyles.fieldError}>
              {formik.errors.duressPin}
            </div>
          )}
        </div>

        <button
          type="submit"
          className={formStyles.primaryBtn}
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting ? t("common.saving") : t("profile.submitButton")}
        </button>
      </form>
    </div>
  );
}
