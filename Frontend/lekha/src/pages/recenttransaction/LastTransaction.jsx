import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import TransactionCard from "../../components/transactionCard/TransactionCard";
import ReportModal from "../../components/reportModal/ReportModal";
import Loading from "../../components/loading/Loading";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import cardStyles from "../../styles/cards.module.css";

export default function RecentTransactions() {
  const { t } = useTranslation("translation", {
    keyPrefix: "cards.transaction",
  });
  const { requestWithAuth } = useAuth();
  const { transactions, loading } = useFinance();

  const [modalStatus, setModalStatus] = useState("closed");
  const [reportedId, setReportedId] = useState(null);
  const [reportBlob, setReportBlob] = useState(null);

  const sortedTransactions = useMemo(
    () =>
      [...transactions].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      ),
    [transactions],
  );

  function handleReportClick(id) {
    setReportBlob(null);
    setReportedId(id);
    setModalStatus("explaining");
  }

  async function handleSubmitExplanation(explanation) {
    setModalStatus("loading");
    setReportBlob(null);

    try {
      const response = await requestWithAuth(
        `/downloadIncidentReport?id=${encodeURIComponent(reportedId)}`,
        {
          method: "POST",
          body: JSON.stringify({ explanation }),
        },
      );

      if (!response.ok) {
        setModalStatus("error");
        return;
      }

      const blob = await response.blob();
      setReportBlob(blob);
      setModalStatus("success");
    } catch (err) {
      console.error("Failed to generate incident report:", err);
      setModalStatus("error");
    }
  }

  function handleDownload() {
    if (!reportBlob) {
      setModalStatus("error");
      return;
    }

    const url = window.URL.createObjectURL(reportBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "incident-report.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  function handleCloseModal() {
    setModalStatus("closed");
    setReportedId(null);
    setReportBlob(null);
  }

  if (loading && sortedTransactions.length === 0) {
    return <Loading text={t("loading")} />;
  }

  return (
    <div className={cardStyles.cardGrid}>
      {sortedTransactions.length === 0 ? (
        <p className={cardStyles.emptyNotice}>{t("empty")}</p>
      ) : (
        sortedTransactions.map((el, idx) => (
          <TransactionCard
            key={el._id || `tx-${idx}`}
            Key={el._id}
            Amount={el.amount}
            Category={el.category || el.type}
            Description={el.description || el.fundName}
            CreatedAt={el.createdAt}
            Status={el.status}
            onReport={handleReportClick}
          />
        ))
      )}

      <ReportModal
        key={reportedId || "closed"}
        status={modalStatus}
        onClose={handleCloseModal}
        onDownload={handleDownload}
        onSubmitExplanation={handleSubmitExplanation}
      />
    </div>
  );
}
