import { formatCurrency } from "../../utils/functions";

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
  return (
    <div className="Total-expenses-trans card-trans crud-card">
      <div>
        <div className="heading-trans">{Goal}</div>
        <p className="Total-expense-amount-trans">
          Saved : {formatCurrency(Saved)} / {formatCurrency(Target)} <br />
          Deadline : {TargetDate} <br />
          Progress : {Progress}% <br />
          Priority : {Priority}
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
            Edit / Update Progress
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
