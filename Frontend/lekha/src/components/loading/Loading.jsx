import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import styles from "./Loading.module.css";

export default function Loading({ text }) {
  const { t } = useTranslation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.spinner}></div>
      <div className={styles.label}>{text || t("app.loading")}</div>
    </div>
  );
}
