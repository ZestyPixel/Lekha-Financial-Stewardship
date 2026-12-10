import { Menu, UserCircle } from "lucide-react";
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
          className={styles.iconBtn}
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <Menu size={24} />
          <div className={styles.tooltip}>{t("app.title")}</div>
        </button>
      </div>

      <div className={styles.middle}>
        <Link to="/homepage" onClick={onCloseSidebar}>
          <p className={styles.title}>{t("app.title")}</p>
        </Link>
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
          <button
            className={styles.iconBtn}
            type="button"
            aria-label={t("profile.title")}
          >
            <UserCircle size={26} />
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
