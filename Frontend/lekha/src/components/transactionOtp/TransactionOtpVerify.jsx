import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/useAuth";
import styles from "./TransactionOtpVerify.module.css";
import formStyles from "../../styles/forms.module.css";

export default function TransactionOtpVerify({
  message,
  reasons,
  onVerified,
  onCancel,
}) {
  const { t } = useTranslation("translation", { keyPrefix: "transactionOtp" });
  const { verifyTransactionOtp } = useAuth();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setVerifying(true);
    try {
      const result = await verifyTransactionOtp(otp);
      if (!result.success) {
        setError(result.error || "Verification failed");
        return;
      }
      onVerified(result.data);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className={styles.screen}>
      <h1 className={styles.title}>{t("title")}</h1>
      {message && <p className={styles.message}>{message}</p>}

      {reasons?.length > 0 && (
        <div className={styles.reasons}>
          <ul>
            {reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <p className={styles.subtext}>{t("message")}</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <input
          id="transactionOtp"
          name="transactionOtp"
          className={`${formStyles.input} ${styles.otpInput}`}
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder={t("placeholder")}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          autoFocus
        />
        {error ? <div className={formStyles.fieldError}>{error}</div> : null}

        <div className={styles.actions}>
          <button
            type="submit"
            className={formStyles.primaryBtn}
            disabled={verifying || otp.length !== 6}
          >
            {verifying ? t("verifying") : t("verifyButton")}
          </button>
          <button
            type="button"
            className={formStyles.secondaryBtn}
            onClick={onCancel}
            disabled={verifying}
          >
            {t("cancelButton")}
          </button>
        </div>
      </form>
    </div>
  );
}
