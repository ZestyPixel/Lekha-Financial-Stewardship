import { useEffect } from "react";
import styles from "../../styles/statusScreens.module.css";

export default function Warning({ message, reasons }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className={styles.screen}>
      <svg className={styles.icon} viewBox="0 0 120 120">
        <circle
          className={styles.circleWarning}
          cx="60"
          cy="60"
          r="54"
          fill="none"
        />
        <line className={styles.bangBody} x1="60" y1="38" x2="60" y2="70" />
        <circle className={styles.bangDot} cx="60" cy="84" r="5" />
      </svg>

      <h1 className={styles.titleWarning}>{message}</h1>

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
