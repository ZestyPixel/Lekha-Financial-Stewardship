import { Landmark } from "lucide-react";
import styles from "./HamburgerMenu.module.css";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../../context/useTheme";

function Hamburger({ isOpen, onClose }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useTranslation("translation", { keyPrefix: "sidebar" });

  return (
    <div className={`${styles.sidebar} ${isOpen ? styles.active : ""}`}>
      <div>
        <Link to="/homepage" onClick={onClose}>
          <button className={styles.homeButton} type="button">
            <img
              className={styles.homeIcon}
              src="/images/home.svg"
              alt={t("home")}
            />
            <div className={styles.tooltip}>{t("home")}</div>
          </button>
        </Link>

        <div>
          <Link to="/goals" onClick={onClose}>
            <button className={styles.goalsButton} type="button">
              <img
                className={styles.goalsIcon}
                src="/images/GoalsIcon.jpeg"
                alt={t("goals")}
              />
              <div className={styles.tooltip}>{t("goals")}</div>
            </button>
          </Link>
        </div>

        <div>
          <button
            className={styles.darkModeButton}
            type="button"
            onClick={toggleTheme}
          >
            <img
              className={styles.darkIcon}
              src="/images/dark-mode-6682.svg"
              alt={isDark ? t("lightMode") : t("darkMode")}
            />
            <div className={styles.tooltip}>
              {isDark ? t("lightMode") : t("darkMode")}
            </div>
          </button>
        </div>

        <div>
          <Link to="/debt" onClick={onClose}>
            <button className={styles.debtButton} type="button">
              <Landmark size={28} />
              <div className={styles.tooltip}>{t("debt")}</div>
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Hamburger;
