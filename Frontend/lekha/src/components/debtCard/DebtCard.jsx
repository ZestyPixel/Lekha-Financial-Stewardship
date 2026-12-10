import { formatCurrency } from "../../utils/functions";
import { useTranslation } from "react-i18next";
import cardStyles from "../../styles/cards.module.css";

export default function DebtCard({
  id,
  Name,
  Total,
  Remaining,
  EMI,
  Progress,
  onPayEmi,
  onEdit,
  onDelete,
  busy = false,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;

  return (
    <div className={cardStyles.blueCard}>
      <div>
        <div className={cardStyles.cardHeading}>{Name}</div>
        <p className={cardStyles.cardBody}>
          {t("cards.debt.totalAmount")} {formatCurrency(Total, lang)} <br />
          {t("cards.debt.remainingBalance")} {formatCurrency(Remaining, lang)}{" "}
          <br />
          {t("cards.debt.monthlyEmi")} {formatCurrency(EMI, lang)} <br />
          {t("cards.debt.paidOff")} {Progress}%
        </p>
      </div>
      {id && (
        <div className={cardStyles.cardActions}>
          {Number(Remaining) > 0 && (
            <button
              type="button"
              className={`${cardStyles.cardBtn} ${cardStyles.cardBtnSuccess}`}
              onClick={onPayEmi}
              disabled={busy}
            >
              {t("debt.payEmi")} (
              {formatCurrency(
                Math.min(Number(EMI) || 0, Number(Remaining) || 0),
                lang,
              )}
              )
            </button>
          )}
          <button
            type="button"
            className={cardStyles.cardBtn}
            onClick={onEdit}
            disabled={busy}
          >
            {t("common.edit")}
          </button>
          <button
            type="button"
            className={`${cardStyles.cardBtn} ${cardStyles.cardBtnDanger}`}
            onClick={onDelete}
            disabled={busy}
          >
            {t("common.delete")}
          </button>
        </div>
      )}
    </div>
  );
}
