import { formatCurrency } from "../../utils/functions";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation("translation", { keyPrefix: "debt" });
  return (
    <div className="Total-expenses-trans card-trans card crud-card">
      <div>
        <div className="heading-trans">{Name}</div>
        <p className="Total-expense-amount-trans">
          {t("totalAmount")} {formatCurrency(Total)} <br />
          {t("remainingBalance")} {formatCurrency(Remaining)} <br />
          {t("monthlyEmi")} {formatCurrency(EMI)} <br />
          {t("paidOff")} {Progress}%
        </p>
      </div>
      {id && (
        <div className="crud-card-actions">
          {Number(Remaining) > 0 && (
            <button
              type="button"
              className="crud-btn crud-btn-success"
              onClick={onPayEmi}
              disabled={busy}
            >
              Pay EMI ({formatCurrency(Math.min(Number(EMI) || 0, Number(Remaining) || 0))})
            </button>
          )}
          <button
            type="button"
            className="crud-btn"
            onClick={onEdit}
            disabled={busy}
          >
            Edit
          </button>
          <button
            type="button"
            className="crud-btn crud-btn-danger"
            onClick={onDelete}
            disabled={busy}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
