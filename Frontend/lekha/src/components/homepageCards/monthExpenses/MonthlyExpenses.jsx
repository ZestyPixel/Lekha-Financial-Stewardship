import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Label,
} from "recharts";
import { useTranslation } from "react-i18next";
import {
  filterCurrentMonthExpenses,
  getNumberLocale,
} from "../../../utils/functions";
import cardStyles from "../../../styles/cards.module.css";
import styles from "./MonthlyExpenses.module.css";

const COLORS = [
  "#39FF14",
  "#FDD017",
  "#f59e0b",
  "#10b981",
  "#f43f5e",
  "#a855f7",
];

const CustomTooltip = ({ active, payload }) => {
  const { i18n } = useTranslation("translation", { keyPrefix: "dashboard" });
  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);
  if (active && payload && payload.length) {
    const { name, value } = payload[0];
    return (
      <div className={styles.tooltip}>
        <p className={styles.tooltipLabel}>{name}</p>
        <p className={styles.tooltipValue}>
          ₹{new Intl.NumberFormat(locale).format(value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function MonthlyExpenses({ Data = [] }) {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "dashboard" });

  const currentMonthExpenses = useMemo(
    () => filterCurrentMonthExpenses(Data),
    [Data],
  );

  const expenses = useMemo(() => {
    const result = {
      houUtil: 0,
      foodDin: 0,
      trans: 0,
      lifeLeis: 0,
      healthWell: 0,
      finObl: 0,
      savInv: 0,
      misc: 0,
    };

    currentMonthExpenses.forEach((point) => {
      const amt = Number(point.amount) || 0;
      switch (point.category) {
        case "Housing":
          result.houUtil += amt;
          break;
        case "Food":
          result.foodDin += amt;
          break;
        case "Transportation":
          result.trans += amt;
          break;
        case "Lifestyle":
          result.lifeLeis += amt;
          break;
        case "Health":
          result.healthWell += amt;
          break;
        case "Financial":
          result.finObl += amt;
          break;
        case "Savings":
        case "Investment":
          result.savInv += amt;
          break;
        case "Miscellaneous":
          result.misc += amt;
          break;
        default:
          break;
      }
    });

    return result;
  }, [currentMonthExpenses]);

  const totalWorth = currentMonthExpenses.reduce(
    (acc, el) => acc + (Number(el.amount) || 0),
    0,
  );

  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);
  const formattedTotal = new Intl.NumberFormat(locale).format(totalWorth);

  const chartData = [
    { name: t("bills"), value: expenses.houUtil },
    { name: t("food"), value: expenses.foodDin },
    { name: t("transport"), value: expenses.trans },
    { name: t("lifestyle"), value: expenses.lifeLeis },
    { name: t("health"), value: expenses.healthWell },
    { name: t("obligations"), value: expenses.finObl },
    { name: t("savingsInvestments"), value: expenses.savInv },
    { name: t("misc"), value: expenses.misc },
  ];

  return (
    <div
      className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed} ${styles.chartCard}`}
    >
      <ResponsiveContainer width="100%" height={188}>
        <PieChart>
          <Pie
            data={chartData}
            cx="28%"
            cy="55%"
            innerRadius="70%"
            outerRadius="89%"
            paddingAngle={5}
            dataKey="value"
          >
            <Label
              content={({ viewBox }) => {
                const { cx, cy } = viewBox;
                return (
                  <>
                    <text
                      x={cx + 1}
                      y={cy}
                      textAnchor="middle"
                      fill="white"
                      fontSize={16}
                      fontWeight={600}
                    >
                      {t("totalExpenses")}
                    </text>
                    <text
                      x={cx + 1}
                      y={cy + 22}
                      textAnchor="middle"
                      fill="white"
                      fontSize={17}
                      fontWeight={700}
                    >
                      ₹{formattedTotal}
                    </text>
                  </>
                );
              }}
            />
            {chartData.map((_, index) => (
              <Cell key={index} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            layout="vertical"
            align="left"
            verticalAlign="left"
            iconType="circle"
            wrapperStyle={{ marginLeft: "5px", paddingLeft: "0px" }}
            formatter={(value) => (
              <span className={styles.legendLabel}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
