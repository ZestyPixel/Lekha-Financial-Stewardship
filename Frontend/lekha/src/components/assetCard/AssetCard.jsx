import { useTranslation } from "react-i18next";
import { formatCurrency } from "../../utils/functions";
import cardStyles from "../../styles/cards.module.css";

export default function AssetCard({
  id,
  Type,
  Value,
  HeldBy,
  onEdit,
  onDelete,
  busy = false,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;

  return (
    <div className={cardStyles.blueCard}>
      <div>
        <div className={cardStyles.cardHeading}>
          {t(`dashboard.${Type}`, { defaultValue: Type })}
        </div>
        <p className={cardStyles.cardBody}>
          {t("cards.asset.value")} {formatCurrency(Value, lang)} <br />
          {t("cards.asset.heldBy")} {HeldBy || "—"}
        </p>
      </div>
      {id && (
        <div className={cardStyles.cardActions}>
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
