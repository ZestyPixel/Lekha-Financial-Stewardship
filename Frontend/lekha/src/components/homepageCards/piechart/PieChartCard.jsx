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
import { getNumberLocale } from "../../../utils/functions";
import cardStyles from "../../../styles/cards.module.css";
import styles from "./PieChartCard.module.css";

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

export default function PieChartCard({ Data = [] }) {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "dashboard" });

  const safeData = Array.isArray(Data) ? Data : [];
  const chartData = safeData.map((item) => ({
    name: t(item.type),
    value: Number(item.currentValue) || 0,
  }));

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  const locale = getNumberLocale(i18n.resolvedLanguage || i18n.language);
  const formattedTotal = new Intl.NumberFormat(locale).format(total);

  return (
    <div
      className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed} ${styles.chartCard}`}
    >
      <div className={styles.heading}>{t("netWorth")}</div>

      <ResponsiveContainer width="100%" height={175}>
        <PieChart>
          <Pie
            data={chartData}
            cx="40%"
            cy="46%"
            innerRadius="68%"
            outerRadius="88%"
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
                      y={cy - 2}
                      textAnchor="middle"
                      fill="white"
                      fontSize={18}
                      fontWeight={600}
                    >
                      {t("total")}
                    </text>
                    <text
                      x={cx + 1}
                      y={cy + 20}
                      textAnchor="middle"
                      fill="white"
                      fontSize={16}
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
            formatter={(value) => (
              <span className={styles.legendLabel}>{value}</span>
            )}
            wrapperStyle={{
              marginLeft: "5px",
              paddingLeft: "0px",
              marginTop: "12px",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
