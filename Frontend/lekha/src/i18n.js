import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "./locales/en/translation.json";
import hi from "./locales/hi/translation.json";
import bn from "./locales/bn/translation.json";
import mr from "./locales/mr/translation.json";
import pn from "./locales/pn/translation.json";
import ur from "./locales/ur/translation.json";

export function applyDocumentDirection(lng) {
  if (typeof document === "undefined") return;
  const code = String(lng || "en").split("-")[0].toLowerCase();
  document.documentElement.lang = code === "pn" ? "pa" : code;
  document.documentElement.dir = code === "ur" ? "rtl" : "ltr";
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      bn: { translation: bn },
      mr: { translation: mr },
      pn: { translation: pn },
      ur: { translation: ur },
    },
    supportedLngs: ["en", "hi", "bn", "mr", "pn", "ur"],
    nonExplicitSupportedLngs: true,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

applyDocumentDirection(i18n.resolvedLanguage || i18n.language);
i18n.on("languageChanged", (lng) => {
  applyDocumentDirection(lng);
});

export default i18n;
