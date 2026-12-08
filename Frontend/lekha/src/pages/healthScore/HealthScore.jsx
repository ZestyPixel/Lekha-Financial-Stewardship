import "./HealthScore.css";
import { useFinance } from "../../context/useFinance";
import Loading from "../../components/loading/Loading";

export default function HealthScore() {
  const { scoreData, loading } = useFinance();

  if (loading && !scoreData) {
    return <Loading text="Calculating your financial health score..." />;
  }

  const reasons = Array.isArray(scoreData?.breakdown)
    ? scoreData.breakdown
    : [];

  return (
    <div className="division">
      {reasons.length === 0 ? (
        <p style={{ textAlign: "center", opacity: 0.75, padding: "2rem" }}>
          Complete your profile, assets, or expenses to see your detailed health
          score breakdown.
        </p>
      ) : (
        <ul>
          {reasons.map((el, i) => {
            let type = "";
            if (el.startsWith("+")) type = "green";
            else if (el.startsWith("~")) type = "orange";
            else if (el.startsWith("-")) type = "red";
            return (
              <li key={i} className={`reason ${type}`}>
                {el}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
