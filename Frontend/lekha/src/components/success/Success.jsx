import { useEffect } from "react";
import styles from "../../styles/statusScreens.module.css";

export default function Success({ message }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className={styles.screen}>
      <svg className={styles.icon} viewBox="0 0 120 120">
        <circle
          className={styles.circleSuccess}
          cx="60"
          cy="60"
          r="54"
          fill="none"
        />
        <path
          className={styles.markSuccess}
          fill="none"
          d="M35 65 L55 85 L90 40"
        />
      </svg>

      <h1 className={styles.titleSuccess}>{message}</h1>
    </div>
  );
}
