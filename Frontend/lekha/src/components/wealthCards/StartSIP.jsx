import { useTranslation } from "react-i18next";
import cardStyles from "../../styles/cards.module.css";

export default function StartSIP({ Title }) {
  const { t } = useTranslation("translation", { keyPrefix: "wealth" });
  return (
    <div className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed}`}>
      <div>
        <div className={cardStyles.cardHeading}>{Title || t("sip")}</div>
        <p className={cardStyles.cardBody}>{t("cards.sipDesc")}</p>
      </div>
    </div>
  );
}
