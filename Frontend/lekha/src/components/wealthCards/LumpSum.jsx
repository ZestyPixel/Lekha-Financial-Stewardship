import { useTranslation } from "react-i18next";
import cardStyles from "../../styles/cards.module.css";

export default function LumpSum({ Title }) {
  const { t } = useTranslation("translation", { keyPrefix: "wealth" });
  return (
    <div className={`${cardStyles.blueCard} ${cardStyles.blueCardFixed}`}>
      <div>
        <div className={cardStyles.cardHeading}>{Title || t("lumpsum")}</div>
        <p className={cardStyles.cardBody}>{t("cards.lumpsumDesc")}</p>
      </div>
    </div>
  );
}
