import { useTranslation } from "react-i18next";
import styles from "./HisaabAdvisorPanel.module.css";
import formStyles from "../../styles/forms.module.css";

export default function HisaabAdvisorPanel({ loading, error, answer }) {
  const { t } = useTranslation("translation", { keyPrefix: "wealth.hisaab" });

  if (!loading && !error && !answer) return null;

  return (
    <div className={styles.wrapper}>
      {loading && (
        <div className={styles.loaderCard}>
          <p className={styles.loaderText}>{t("reviewing")}</p>
          <div className={styles.loaderFill} />
        </div>
      )}

      {error && (
        <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
          {error}
        </div>
      )}

      {!loading && answer && (
        <div className={styles.resultCard}>
          <p className={styles.row}>
            <strong className={styles.keyLabel}>{t("decision")}</strong>{" "}
            {answer.decision}
          </p>
          <p className={styles.row}>
            <strong className={styles.keyLabel}>{t("risk")}</strong>{" "}
            {answer.risk}
          </p>
          <p className={styles.row}>
            <strong className={styles.keyLabel}>{t("reason")}</strong>{" "}
            {answer.reason}
          </p>
          {answer.impact && (
            <p className={styles.row}>
              <strong className={styles.keyLabel}>{t("impact")}</strong>{" "}
              {answer.impact}
            </p>
          )}
          {answer.alternative && (
            <p className={styles.row}>
              <strong className={styles.keyLabel}>{t("alternative")}</strong>{" "}
              {answer.alternative}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
