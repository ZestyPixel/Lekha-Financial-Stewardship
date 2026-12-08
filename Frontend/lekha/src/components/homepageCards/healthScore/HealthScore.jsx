import "./HealthScore.css";
import { useTranslation } from "react-i18next";
import { useFinance } from "../../../context/useFinance";

const localeMap = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
  mr: "mr-IN",
};

export default function HealthScore({ scoreData: propScoreData }) {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "dashboard" });
  const { scoreData: contextScoreData } = useFinance();

  const resolvedScoreData = propScoreData ?? contextScoreData;
  const rawScore = Number(resolvedScoreData?.score);
  const score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, rawScore))
    : 0;

  const getScoreConfig = (val) => {
    if (val >= 80) return { label: t("excellent"), color: "#4ade80" };
    if (val >= 60) return { label: t("good"), color: "#a3e635" };
    if (val >= 40) return { label: t("fair"), color: "#fbbf24" };
    if (val >= 20) return { label: t("poor"), color: "#fb923c" };
    return { label: "Critical", color: "#f87171" };
  };

  const { label, color } = getScoreConfig(score);

  const locale = localeMap[i18n.language] || "en-IN";
  const formattedScore = new Intl.NumberFormat(locale).format(score);
  const formattedMax = new Intl.NumberFormat(locale).format(100);
  const formattedZero = new Intl.NumberFormat(locale).format(0);

  return (
    <div className="health-card Total-expenses-trans card-trans card">
      <div className="heading-trans">{t("financialHealthScore")}</div>

      <div className="score-row">
        <span className="score-number" style={{ color }}>
          {resolvedScoreData ? formattedScore : "—"}
        </span>

        <div className="score-info">
          <span className="score-max">/{formattedMax}</span>
          <span className="score-label" style={{ color }}>
            {resolvedScoreData ? label : "Loading..."}
          </span>
        </div>
      </div>

      <div className="progress-section">
        <div className="progress-labels">
          <span>{formattedZero}</span>
          <span>{formattedMax}</span>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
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
