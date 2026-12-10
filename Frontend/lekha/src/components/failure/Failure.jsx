import { useEffect } from "react";
import styles from "../../styles/statusScreens.module.css";

export default function Failure({ message, reasons }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className={styles.screen}>
      <svg className={styles.icon} viewBox="0 0 120 120">
        <circle
          className={styles.circleFailure}
          cx="60"
          cy="60"
          r="54"
          fill="none"
        />
        <path
          className={styles.markFailure}
          fill="none"
          d="M40 40 L80 80 M80 40 L40 80"
        />
      </svg>

      <h1 className={styles.titleFailure}>{message}!</h1>

      {reasons?.length > 0 && (
        <div className={styles.reasons}>
          <ul>
            {reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
