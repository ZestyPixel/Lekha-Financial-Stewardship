import { House, Target, Moon, Sun, Landmark } from "lucide-react";
import styles from "./HamburgerMenu.module.css";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../../context/useTheme";

function Hamburger({ isOpen, onClose }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation("translation", { keyPrefix: "sidebar" });

  return (
    <aside className={`${styles.sidebar} ${isOpen ? styles.active : ""}`}>
      <Link to="/homepage" onClick={onClose}>
        <button className={styles.navBtn} type="button" aria-label={t("home")}>
          <House size={24} />
          <div className={styles.tooltip}>{t("home")}</div>
        </button>
      </Link>

      <Link to="/goals" onClick={onClose}>
        <button className={styles.navBtn} type="button" aria-label={t("goals")}>
          <Target size={24} />
          <div className={styles.tooltip}>{t("goals")}</div>
        </button>
      </Link>

      <button
        className={styles.navBtn}
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? t("lightMode") : t("darkMode")}
      >
        {isDark ? <Sun size={24} /> : <Moon size={24} />}
        <div className={styles.tooltip}>
          {isDark ? t("lightMode") : t("darkMode")}
        </div>
      </button>

      <Link to="/debt" onClick={onClose}>
        <button className={styles.navBtn} type="button" aria-label={t("debt")}>
          <Landmark size={24} />
          <div className={styles.tooltip}>{t("debt")}</div>
        </button>
      </Link>
    </aside>
  );
}

export default Hamburger;
