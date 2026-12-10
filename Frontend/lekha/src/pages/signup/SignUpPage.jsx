import { useFormik } from "formik";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import { useEffect, useState } from "react";
import formStyles from "../../styles/forms.module.css";

export default function SignupForm() {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [signupError, setSignupError] = useState("");

  const validate = (values) => {
    const errors = {};

    if (!values.name || !values.name.trim()) {
      errors.name = t("validation.required");
    } else if (values.name.trim().length > 80) {
      errors.name = t("validation.maxChars80");
    }

    if (!values.email) {
      errors.email = t("validation.required");
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email.trim())
    ) {
      errors.email = t("validation.invalidEmail");
    }

    if (!values.password) {
      errors.password = t("validation.required");
    } else if (values.password.length < 6) {
      errors.password = t("validation.minChars6");
    } else if (values.password.length > 128) {
      errors.password = t("validation.maxChars128");
    }

    if (!values.confirmPassword) {
      errors.confirmPassword = t("validation.required");
    } else if (values.confirmPassword !== values.password) {
      errors.confirmPassword = t("validation.passwordsMustMatch");
    }

    return errors;
  };

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, []);

  const navigate = useNavigate();
  const { register } = useAuth();

  const formik = useFormik({
    initialValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    validate,
    onSubmit: async (values, { setSubmitting }) => {
      setSignupError("");
      try {
        const result = await register(
          values.name.trim(),
          values.email.trim(),
          values.password,
        );

        if (result.success) {
          navigate("/login");
        } else {
          setSignupError(result.error || "Registration failed");
        }
      } catch (error) {
        console.error("Registration failed:", error);
        setSignupError("Registration failed. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className={formStyles.formCard}>
      <h1 className={formStyles.formTitle}>{t("signup.title")}</h1>
      <form className={formStyles.form} onSubmit={formik.handleSubmit}>
        {signupError && (
          <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
            {signupError}
          </div>
        )}

        <div className={formStyles.formGroup}>
          <label htmlFor="name" className={formStyles.label}>
            {t("signup.name")}
          </label>
          <input
            id="name"
            name="name"
            className={formStyles.input}
            type="text"
            placeholder={t("signup.namePlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.name}
          />
          {formik.touched.name && formik.errors.name && (
            <div className={formStyles.fieldError}>{formik.errors.name}</div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="email" className={formStyles.label}>
            {t("signup.email")}
          </label>
          <input
            id="email"
            name="email"
            className={formStyles.input}
            type="email"
            placeholder={t("signup.emailPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.email}
          />
          {formik.touched.email && formik.errors.email && (
            <div className={formStyles.fieldError}>{formik.errors.email}</div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="password" className={formStyles.label}>
            {t("signup.password")}
          </label>
          <input
            id="password"
            name="password"
            className={formStyles.input}
            type={showPassword ? "text" : "password"}
            placeholder={t("signup.passwordPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.password}
          />
          {formik.touched.password && formik.errors.password && (
            <div className={formStyles.fieldError}>
              {formik.errors.password}
            </div>
          )}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="confirmPassword" className={formStyles.label}>
            {t("signup.confirmPassword")}
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            className={formStyles.input}
            type={showPassword ? "text" : "password"}
            placeholder={t("signup.confirmPasswordPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.confirmPassword}
          />
          {formik.touched.confirmPassword && formik.errors.confirmPassword && (
            <div className={formStyles.fieldError}>
              {formik.errors.confirmPassword}
            </div>
          )}
        </div>

        <div className={formStyles.checkboxRow}>
          <input
            className={formStyles.checkbox}
            type="checkbox"
            id="show-signup-pass"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          <label htmlFor="show-signup-pass">{t("signup.showPassword")}</label>
        </div>

        <button
          type="submit"
          className={formStyles.primaryBtn}
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting
            ? t("common.creatingAccount")
            : t("signup.submitButton")}
        </button>

        <div className={formStyles.authFooter}>
          <p>
            {t("signup.hasAccount")}{" "}
            <Link to="/login">
              <span className={formStyles.authLink}>
                {t("signup.loginLink")}
              </span>
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
