import { useTranslation } from "react-i18next";
import { getNumberLocale } from "../../../utils/functions";
import cardStyles from "../../../styles/cards.module.css";

export default function LastTransaction({ data }) {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "dashboard" });

  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);
  const numericAmount = Number(data?.amount);
  const hasTransaction = Boolean(data) && Number.isFinite(numericAmount);
  const formattedTotal = hasTransaction
    ? new Intl.NumberFormat(locale).format(numericAmount)
    : null;

  return (
    <div className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed}`}>
      <div>
        <div className={cardStyles.cardHeading}>{t("lastTransaction")}</div>
        {hasTransaction ? (
          <p className={cardStyles.cardBody}>
            {t("type")} {data?.category ? t(data.category) : "—"} <br />
            {t("amount")} ₹{formattedTotal}
          </p>
        ) : (
          <p className={cardStyles.cardBody}>{t("noTransactionsYet")}</p>
        )}
      </div>
    </div>
  );
}
