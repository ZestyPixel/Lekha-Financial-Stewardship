import { useFormik } from "formik";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import { useEffect, useState } from "react";
import formStyles from "../../styles/forms.module.css";

export default function LoginForm() {
  const { t } = useTranslation();

  const validate = (values) => {
    const errors = {};
    if (!values.email) {
      errors.email = t("validation.required");
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email.trim())
    ) {
      errors.email = t("validation.invalidEmail");
    }

    if (!values.password) {
      errors.password = t("validation.required");
    } else if (values.password.length > 128) {
      errors.password = t("validation.maxChars128");
    }

    return errors;
  };

  useEffect(() => {
    window.scroll({ top: 0, behavior: "smooth" });
  }, []);

  const navigate = useNavigate();
  const { login, verifyLoginOtp } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [otpEmail, setOtpEmail] = useState(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validate,
    onSubmit: async (values, { setSubmitting }) => {
      setLoginError("");
      try {
        const result = await login(values.email.trim(), values.password);
        if (result.otpRequired) {
          setOtpEmail(result.email);
          return;
        }
        if (result.success) {
          navigate("/homepage");
        } else {
          setLoginError(result.error || "Login failed");
        }
      } catch {
        setLoginError("Login failed. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setOtpError("");
    setVerifying(true);
    try {
      const result = await verifyLoginOtp(otpEmail, otp);
      if (result.success) {
        navigate("/homepage");
      } else {
        setOtpError(result.error || "Verification failed");
      }
    } finally {
      setVerifying(false);
    }
  }

  if (otpEmail) {
    return (
      <div className={formStyles.formCard}>
        <h1 className={formStyles.formTitle}>{t("login.otp.title")}</h1>
        <form className={formStyles.form} onSubmit={handleVerifyOtp}>
          <p style={{ textAlign: "center", margin: "0 0 16px" }}>
            {t("login.otp.message")} <b>{otpEmail}</b>
          </p>
          <div className={formStyles.formGroup}>
            <label htmlFor="otp" className={formStyles.label}>
              {t("login.otp.label")}
            </label>
            <input
              id="otp"
              name="otp"
              className={formStyles.input}
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder={t("login.otp.placeholder")}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              autoFocus
            />
            {otpError ? (
              <div className={formStyles.fieldError}>{otpError}</div>
            ) : null}
          </div>
          <button
            className={formStyles.primaryBtn}
            type="submit"
            disabled={verifying || otp.length !== 6}
          >
            {verifying ? t("login.otp.verifying") : t("login.otp.verifyButton")}
          </button>
          <div className={formStyles.authFooter}>
            <p>
              <span
                className={formStyles.authLink}
                onClick={() => {
                  setOtpEmail(null);
                  setOtp("");
                  setOtpError("");
                }}
              >
                {t("login.otp.backToLogin")}
              </span>
            </p>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className={formStyles.formCard}>
      <h1 className={formStyles.formTitle}>{t("login.title")}</h1>
      <form className={formStyles.form} onSubmit={formik.handleSubmit}>
        {loginError && (
          <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
            {loginError}
          </div>
        )}

        <div className={formStyles.formGroup}>
          <label htmlFor="email" className={formStyles.label}>
            {t("login.email")}
          </label>
          <input
            id="email"
            name="email"
            className={formStyles.input}
            type="email"
            placeholder={t("login.emailPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.email}
          />
          {formik.touched.email && formik.errors.email ? (
            <div className={formStyles.fieldError}>{formik.errors.email}</div>
          ) : null}
        </div>

        <div className={formStyles.formGroup}>
          <label htmlFor="password" className={formStyles.label}>
            {t("login.password")}
          </label>
          <input
            id="password"
            name="password"
            className={formStyles.input}
            type={showPassword ? "text" : "password"}
            placeholder={t("login.passwordPlaceholder")}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.password}
          />
          {formik.touched.password && formik.errors.password ? (
            <div className={formStyles.fieldError}>
              {formik.errors.password}
            </div>
          ) : null}
        </div>

        <div className={formStyles.checkboxRow}>
          <input
            className={formStyles.checkbox}
            type="checkbox"
            id="show-pass"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          <label htmlFor="show-pass">{t("login.showPassword")}</label>
        </div>

        <button
          type="submit"
          className={formStyles.primaryBtn}
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting ? t("common.signingIn") : t("login.submitButton")}
        </button>

        <div className={formStyles.authFooter}>
          <Link to="/signUpForm">
            <p>
              {t("login.noAccount")}{" "}
              <span className={formStyles.authLink}>
                {t("login.signUpLink")}
              </span>
            </p>
          </Link>
        </div>
      </form>
    </div>
  );
}
