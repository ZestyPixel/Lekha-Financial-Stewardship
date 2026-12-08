import "./LastTransaction.css";
import { useTranslation } from "react-i18next";

const localeMap = {
  en: "en-IN",
  hi: "hi-IN-u-nu-deva",
  bn: "bn-IN-u-nu-beng",
  mr: "mr-IN-u-nu-deva",
  pn: "pa-IN-u-nu-guru",
  ur: "ur-PK",
};

export default function LastTransaction({ data }) {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "dashboard" });

  const locale = localeMap[i18n.language] || "en-IN";
  const numericAmount = Number(data?.amount);
  const hasTransaction = Boolean(data) && Number.isFinite(numericAmount);
  const formattedTotal = hasTransaction
    ? new Intl.NumberFormat(locale).format(numericAmount)
    : null;

  return (
    <div className="Total-expenses-trans card-trans card">
      <div className="heading-trans">{t("lastTransaction")}</div>
      {hasTransaction ? (
        <p className="Total-expense-amount-trans">
          {t("type")} {data?.category ? t(data.category) : "—"} <br />
          {t("amount")} ₹{formattedTotal}
        </p>
      ) : (
        <p className="Total-expense-amount-trans">No transactions yet</p>
      )}
    </div>
  );
}
