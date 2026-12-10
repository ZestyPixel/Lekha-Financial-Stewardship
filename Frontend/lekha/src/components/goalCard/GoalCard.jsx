import { useTranslation } from "react-i18next";
import { formatCurrency } from "../../utils/functions";
import cardStyles from "../../styles/cards.module.css";

export default function GoalCard({
  id,
  Goal,
  Target,
  Saved,
  Date: TargetDate,
  Progress,
  Priority,
  onEdit,
  onDelete,
  busy = false,
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || i18n.language;
  const priorityKey = Priority ? String(Priority).toLowerCase() : "medium";

  return (
    <div className={cardStyles.blueCard}>
      <div>
        <div className={cardStyles.cardHeading}>{Goal}</div>
        <p className={cardStyles.cardBody}>
          {t("cards.goal.saved")} {formatCurrency(Saved, lang)} /{" "}
          {formatCurrency(Target, lang)} <br />
          {t("cards.goal.deadline")} {TargetDate} <br />
          {t("cards.goal.progress")} {Progress}% <br />
          {t("cards.goal.priority")}{" "}
          {t(`goals.priorities.${priorityKey}`, { defaultValue: Priority })}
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
            {t("goals.editProgress")}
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
