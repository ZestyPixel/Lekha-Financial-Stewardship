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
          <p className={styles.loaderText}>{t("reviewing")}...</p>
          <div className={styles.loaderTrack}>
            <div className={styles.loaderFill} />
          </div>
        </div>
      )}

      {error && (
        <div className={`${formStyles.banner} ${formStyles.bannerError}`}>
          {error}
        </div>
      )}

      {!loading && answer && (
        <div className={styles.resultCard}>
          <div className={styles.headerBadgeRow}>
            <h3 className={styles.panelHeading}>{t("verdictTitle")}</h3>
            <span className={styles.badge}>
              {answer.decision} • {answer.risk} {t("riskSuffix")}
            </span>
          </div>

          <p className={styles.row}>
            <span className={styles.keyLabel}>{t("decision")}</span>{" "}
            {answer.decision}
          </p>
          <p className={styles.row}>
            <span className={styles.keyLabel}>{t("riskLevel")}</span>{" "}
            {answer.risk}
          </p>
          <p className={styles.row}>
            <span className={styles.keyLabel}>{t("analysis")}</span>{" "}
            {answer.reason}
          </p>
          {answer.impact && (
            <p className={styles.row}>
              <span className={styles.keyLabel}>{t("impact")}</span>{" "}
              {answer.impact}
            </p>
          )}
          {answer.alternative && (
            <p className={styles.row}>
              <span className={styles.keyLabel}>{t("alternative")}</span>{" "}
              {answer.alternative}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
