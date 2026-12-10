import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import styles from "./LandingPage.module.css";
import formStyles from "../../styles/forms.module.css";

export default function LandingPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [demoError, setDemoError] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleDemoLogin() {
    setDemoError("");
    setDemoLoading(true);
    try {
      const result = await login("demouser@mail.com", "123");
      if (result.success) {
        navigate("/homepage");
      } else {
        setDemoError(result.error || "Demo login failed");
      }
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <p className={styles.headerTitle}>{t("landing.welcome")}</p>
      </div>

      {demoError && (
        <div className={styles.errorWrap}>
          <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
            {demoError}
          </div>
        </div>
      )}

      <div className={styles.buttonRow}>
        <Link to="/login">
          <button className={styles.outlineBtn} type="button">
            {t("landing.login")}
          </button>
        </Link>

        <button
          className={styles.demoBtn}
          type="button"
          onClick={handleDemoLogin}
          disabled={demoLoading}
        >
          {demoLoading ? t("common.signingIn") : t("landing.demoAccount")}
        </button>

        <Link to="/signUpForm">
          <button className={styles.outlineBtn} type="button">
            {t("landing.signUp")}
          </button>
        </Link>
      </div>
    </div>
  );
}
