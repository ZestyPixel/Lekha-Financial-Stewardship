import { formatCurrency } from "../../utils/functions";

export default function AssetCard({
  id,
  Type,
  Value,
  HeldBy,
  onEdit,
  onDelete,
  busy = false,
}) {
  return (
    <div className="Total-expenses-trans card-trans crud-card">
      <div>
        <div className="heading-trans">{Type}</div>
        <p className="Total-expense-amount-trans">
          Value : {formatCurrency(Value)} <br />
          Held By : {HeldBy || "—"}
        </p>
      </div>
      {id && (
        <div className="crud-card-actions">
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
