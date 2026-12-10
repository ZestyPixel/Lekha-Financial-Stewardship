import { useTranslation } from "react-i18next";
import { formatCurrency, getNumberLocale } from "../../utils/functions";
import cardStyles from "../../styles/cards.module.css";
import styles from "./TransactionCard.module.css";

export default function TransactionCard({
  Key,
  Amount,
  Category,
  Description,
  CreatedAt,
  Status,
  onReport,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;
  const locale = getNumberLocale(lang);

  const displayCategory = Category
    ? t(`dashboard.${Category}`, { defaultValue: Category })
    : "—";
  const displayStatus = Status
    ? t(`dashboard.${Status}`, { defaultValue: Status })
    : "—";

  return (
    <div className={cardStyles.blueCard}>
      <div>
        <div className={cardStyles.cardHeading}>{displayCategory}</div>
        <p className={cardStyles.cardBody}>
          {t("cards.transaction.amount")} {formatCurrency(Amount, lang)} <br />
          {Description ? (
            <>
              {t("cards.transaction.note")} {Description} <br />
            </>
          ) : null}
          {t("cards.transaction.date")}{" "}
          {CreatedAt ? new Date(CreatedAt).toLocaleDateString(locale) : "—"}{" "}
          <br />
          {Status === "Completed" ? (
            <>
              {t("cards.transaction.status")} {displayStatus}
            </>
          ) : (
            <b>
              <i>
                {t("cards.transaction.status")} {displayStatus}
              </i>
            </b>
          )}
        </p>
      </div>
      {Key && (
        <div className={cardStyles.cardActions}>
          <button
            type="button"
            className={styles.reportBtn}
            onClick={() => onReport(Key)}
          >
            {t("cards.transaction.reportButton")}
            <div className={styles.reportTooltip}>
              {t("cards.transaction.reportTooltip")}
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
