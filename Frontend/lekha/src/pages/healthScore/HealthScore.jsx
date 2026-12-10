import { useTranslation } from "react-i18next";
import styles from "./HealthScore.module.css";
import { useFinance } from "../../context/useFinance";
import Loading from "../../components/loading/Loading";

export default function HealthScore() {
  const { t } = useTranslation("translation", { keyPrefix: "healthScorePage" });
  const { scoreData, loading } = useFinance();

  if (loading && !scoreData) {
    return <Loading text={t("calculating")} />;
  }

  const reasons = Array.isArray(scoreData?.breakdown)
    ? scoreData.breakdown
    : [];

  return (
    <div className={styles.division}>
      {reasons.length === 0 ? (
        <p className={styles.emptyState}>{t("empty")}</p>
      ) : (
        <ul className={styles.list}>
          {reasons.map((el, i) => {
            let tone = "";
            if (el.startsWith("+")) tone = styles.green;
            else if (el.startsWith("~")) tone = styles.orange;
            else if (el.startsWith("-")) tone = styles.red;
            return (
              <li key={i} className={`${styles.reason} ${tone}`}>
                {el}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
