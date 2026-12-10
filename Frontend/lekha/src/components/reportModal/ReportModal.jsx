import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./ReportModal.module.css";

export default function ReportModal({
  status,
  onClose,
  onDownload,
  onSubmitExplanation,
}) {
  const [explanation, setExplanation] = useState("");
  const { t } = useTranslation("translation", { keyPrefix: "reportModal" });

  if (status === "closed") return null;

  function handleSubmit() {
    onSubmitExplanation(explanation);
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        {status === "explaining" && (
          <>
            <h3>{t("whatHappened")}</h3>
            <p>{t("instructions")}</p>
            <textarea
              className={styles.textarea}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder={t("placeholder")}
              rows={5}
            />
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleSubmit}
              disabled={!explanation.trim()}
            >
              {t("continueBtn")}
            </button>
          </>
        )}

        {status === "loading" && (
          <>
            <div className={styles.spinner} />
            <p>{t("generating")}</p>
          </>
        )}

        {status === "success" && (
          <>
            <h3>{t("generatedTitle")}</h3>
            <p>{t("generatedText")}</p>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={onDownload}
            >
              {t("downloadBtn")}
            </button>
          </>
        )}

        {status === "error" && (
          <>
            <h3>{t("errorTitle")}</h3>
            <p>{t("errorText")}</p>
          </>
        )}

        <button type="button" className={styles.closeBtn} onClick={onClose}>
          {t("closeBtn")}
        </button>
      </div>
    </div>
  );
}
