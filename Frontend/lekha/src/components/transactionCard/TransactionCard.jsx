import { formatCurrency } from "../../utils/functions";
import "./TransactionCard.css";

export default function TransactionCard({
  Key,
  Amount,
  Category,
  Description,
  CreatedAt,
  Status,
  onReport,
}) {
  return (
    <div className="Total-expenses-trans card-trans crud-card">
      <div>
        <div className="heading-trans">{Category || "Transaction"}</div>
        <p className="Total-expense-amount-trans">
          Amount : {formatCurrency(Amount)} <br />
          {Description ? (
            <>
              Note : {Description} <br />
            </>
          ) : null}
          Date :{" "}
          {CreatedAt ? new Date(CreatedAt).toLocaleDateString("en-IN") : "—"}{" "}
          <br />
          {Status === "Completed" ? (
            <>Status : {Status}</>
          ) : (
            <b>
              <i>Status : {Status}</i>
            </b>
          )}
        </p>
      </div>
      {Key && (
        <div style={{ margin: "8px 20px 0" }}>
          <button
            type="button"
            className="report-button"
            onClick={() => onReport(Key)}
          >
            Report Transaction
            <div className="report-tooltip">Report Transaction As Fraud</div>
          </button>
        </div>
      )}
    </div>
  );
}
