import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import styles from "./Footer.module.css";

function Footer() {
  const { t } = useTranslation("translation", {
    keyPrefix: "dashboard.footer",
  });

  return (
    <div className={styles.mainFooter}>
      <div className={styles.columns}>
        <div className={styles.column}>
          <h4 className={styles.columnTitle}>{t("usefulLinks")}</h4>
          <Link to="/homepage" className={styles.linkItem}>
            {t("about")}
          </Link>
          <Link to="/wealth" className={styles.linkItem}>
            {t("services")}
          </Link>
          <Link to="/goals" className={styles.linkItem}>
            {t("blog")}
          </Link>
          <Link to="/profile" className={styles.linkItem}>
            {t("contact")}
          </Link>
        </div>

        <div className={styles.column}>
          <h4 className={styles.columnTitle}>{t("contactUs")}</h4>
          <p className={styles.textItem}>{t("address")}</p>
        </div>

        <div className={styles.column}>
          <h4 className={styles.columnTitle}>{t("policy")}</h4>
          <p className={styles.textItem}>{t("cookiePolicy")}</p>
          <p className={styles.textItem}>{t("returnPolicy")}</p>
          <p className={styles.textItem}>{t("securityPolicy")}</p>
        </div>
      </div>

      <hr className={styles.divider} />

      <div className={styles.socialRow}>
        <a
          className={styles.socialLink}
          href="https://github.com/ZestyPixel/Lekha-Financial-Stewardship"
          target="_blank"
          rel="noreferrer"
          aria-label="Facebook"
        >
          <img
            className={styles.socialIcon}
            src="/images/facebook-circular-logo.png"
            alt="Facebook"
          />
        </a>
        <a
          className={styles.socialLink}
          href="https://github.com/ZestyPixel/Lekha-Financial-Stewardship"
          target="_blank"
          rel="noreferrer"
          aria-label="X"
        >
          <img
            className={styles.socialIcon}
            src="/images/32px-X_icon.svg.png"
            alt="X"
          />
        </a>
        <a
          className={styles.socialLink}
          href="https://github.com/ZestyPixel/Lekha-Financial-Stewardship"
          target="_blank"
          rel="noreferrer"
          aria-label="YouTube"
        >
          <img
            className={styles.socialIcon}
            src="/images/youtube.png"
            alt="YouTube"
          />
        </a>
      </div>

      <p className={styles.copyright}>{t("copyright")}</p>
    </div>
  );
}

export default Footer;
