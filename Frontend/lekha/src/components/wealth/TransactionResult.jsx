import { useTranslation } from "react-i18next";
import Success from "../success/Success";
import Warning from "../warning/Warning";
import Failure from "../failure/Failure";

export default function TransactionResult({ decision, reasons }) {
  const { t } = useTranslation("translation", { keyPrefix: "wealth.common" });

  if (decision === "ALLOW") {
    return <Success message={t("transactionSuccessful")} />;
  }

  if (decision === "WARN") {
    return <Warning message={t("tryAgain")} reasons={reasons} />;
  }

  if (decision === "BLOCK") {
    return <Failure message={t("transactionBlocked")} reasons={reasons} />;
  }

  return null;
}
