import "../../components/card/Card.css";
import "./Homepage.css";
import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useFinance } from "../../context/useFinance";
import LastTransaction from "../../components/homepageCards/recentTransactions/LastTransaction";
import PieChartCard from "../../components/homepageCards/piechart/PieChartCard";
import MonthlyExpensesCard from "../../components/homepageCards/monthExpenses/MonthlyExpenses";
import BudgetCard from "../../components/homepageCards/budgetCard/BudgetCard";
import WealthCard from "../../components/homepageCards/wealth/WealthCard";
import HealthScore from "../../components/homepageCards/healthScore/HealthScore";

export default function HomePage() {
  const { assets, transactions, profile, scoreData, advice } = useFinance();

  useEffect(() => {
    window.scroll({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  const latestTransaction =
    transactions.length > 0 ? transactions[transactions.length - 1] : null;

  return (
    <div>
      <div className="card-container">
        <Link to="/score">
          <HealthScore scoreData={scoreData} />
        </Link>
        <Link to="/networth">
          <PieChartCard Data={assets} />
        </Link>
        <Link to="/wealth">
          <WealthCard Advice={advice} />
        </Link>
        <Link to="/recenttransactions">
          <LastTransaction data={latestTransaction} />
        </Link>
        <Link to="/monthlyexpenses">
          <MonthlyExpensesCard Data={transactions} />
        </Link>
        <BudgetCard DataP={profile} DataT={transactions} />
      </div>

      <div className="navigation-links"></div>
    </div>
  );
}
