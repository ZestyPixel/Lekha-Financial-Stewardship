import { useTranslation } from "react-i18next";
import cardStyles from "../../../styles/cards.module.css";

export default function WealthCard({ Advice }) {
  const { t } = useTranslation("translation", { keyPrefix: "dashboard" });

  return (
    <div className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed}`}>
      <div>
        <div className={cardStyles.cardHeading}>{t("manageWealth")}</div>
        <p className={cardStyles.cardBody}>
          {Advice || t("manageWealthDefault")}
        </p>
      </div>
    </div>
  );
}
