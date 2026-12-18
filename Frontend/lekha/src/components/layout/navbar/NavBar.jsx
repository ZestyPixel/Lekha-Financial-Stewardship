import { useAuth } from "../../../context/useAuth";
import styles from "./NavBar.module.css";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Navbar({ onToggleSidebar, onCloseSidebar }) {
  const { logout } = useAuth();
  const { t, i18n } = useTranslation();

  const changeLanguage = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  return (
    <div className={styles.header}>
      <div className={styles.left}>
        <button
          className={styles.hamburgerButton}
          type="button"
          onClick={onToggleSidebar}
        >
          <img
            className={styles.hamburgerIcon}
            src="/images/dehaze_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.svg"
            alt="menu"
          />
          <div className={styles.tooltip}>{t("app.title")}</div>
        </button>
      </div>

      <div className={styles.middle}>
        <p className={styles.title}>{t("app.title")}</p>
      </div>

      <div className={styles.right}>
        <select
          className={styles.langSwitcher}
          value={i18n.resolvedLanguage || "en"}
          onChange={changeLanguage}
          aria-label="Select language"
        >
          <option value="en">EN</option>
          <option value="hi">हि</option>
          <option value="bn">বা</option>
          <option value="mr">म</option>
          <option value="pn">ਪੰ</option>
          <option value="ur">اُ</option>
        </select>

        <Link to="/profile" onClick={onCloseSidebar}>
          <button className={styles.profileButton} type="button">
            <img
              className={styles.profileIcon}
              src="/images/Fa-Team-Fontawesome-FontAwesome-Circle-User.svg"
              alt="profile"
            />
            <div className={styles.tooltip}>{t("profile.title")}</div>
          </button>
        </Link>

        <button className={styles.logoutBtn} type="button" onClick={logout}>
          {t("landing.logout")}
        </button>
      </div>
    </div>
  );
}
