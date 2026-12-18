import { useTranslation } from "react-i18next";
import { useFinance } from "../../../context/useFinance";
import { getNumberLocale } from "../../../utils/functions";
import cardStyles from "../../../styles/cards.module.css";
import styles from "./HealthScore.module.css";

export default function HealthScore({ scoreData: propScoreData }) {
  const { t } = useTranslation();
  const { t: tDash, i18n } = useTranslation("translation", {
    keyPrefix: "dashboard",
  });
  const { scoreData: contextScoreData } = useFinance();

  const resolvedScoreData = propScoreData ?? contextScoreData;
  const rawScore = Number(resolvedScoreData?.score);
  const score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, rawScore))
    : 0;

  const getScoreConfig = (val) => {
    if (val >= 80) return { label: tDash("excellent"), color: "#4ade80" };
    if (val >= 60) return { label: tDash("good"), color: "#a3e635" };
    if (val >= 40) return { label: tDash("fair"), color: "#fbbf24" };
    if (val >= 20) return { label: tDash("poor"), color: "#fb923c" };
    return { label: tDash("critical"), color: "#f87171" };
  };

  const { label, color } = getScoreConfig(score);

  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);
  const formattedScore = new Intl.NumberFormat(locale).format(score);
  const formattedMax = new Intl.NumberFormat(locale).format(100);
  const formattedZero = new Intl.NumberFormat(locale).format(0);

  return (
    <div
      className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed} ${styles.healthCard}`}
    >
      <div className={cardStyles.cardHeading}>
        {tDash("financialHealthScore")}
      </div>

      <div className={styles.scoreRow}>
        <span className={styles.scoreNumber} style={{ color }}>
          {resolvedScoreData ? formattedScore : "—"}
        </span>

        <div className={styles.scoreInfo}>
          <span className={styles.scoreMax}>/{formattedMax}</span>
          <span className={styles.scoreLabel} style={{ color }}>
            {resolvedScoreData ? label : t("common.loading")}
          </span>
        </div>
      </div>

      <div className={styles.progressSection}>
        <div className={styles.progressLabels}>
          <span>{formattedZero}</span>
          <span>{formattedMax}</span>
        </div>

        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{
              width: `${score}%`,
              background: color,
              boxShadow: `0 0 8px ${color}`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
