import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LumpSum from "../../components/wealthCards/LumpSum";
import StartSIP from "../../components/wealthCards/StartSIP";
import WithdrawTransfer from "../../components/wealthCards/WithdrawTransfer";
import FinancialSummary from "../../components/financialSummary/FinancialSummary";
import cardStyles from "../../styles/cards.module.css";

export default function ManageWealth() {
  const { t } = useTranslation("translation", { keyPrefix: "wealth" });

  return (
    <>
      <div className={cardStyles.cardGrid}>
        <Link to="/lump">
          <LumpSum Title={t("lumpsum")} />
        </Link>
        <Link to="/sip">
          <StartSIP Title={t("sip")} />
        </Link>
        <Link to="/transfer">
          <WithdrawTransfer Title={t("transferWithdraw")} />
        </Link>
      </div>
      <FinancialSummary />
    </>
  );
}
