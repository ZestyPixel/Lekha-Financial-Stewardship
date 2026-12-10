import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { MessageSquare, X, Send } from "lucide-react";
import styles from "./ChatBot.module.css";
import { useAuth } from "../../context/useAuth";
import { useTranslation } from "react-i18next";

export default function ChatBot() {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "chatbot" });
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const chatEndRef = useRef(null);
  const { requestWithAuth } = useAuth();

  const quickOptions = [
    {
      label: t("menu.financialHealth"),
      action: t("menu.financialHealthPrompt"),
    },
    {
      label: t("menu.goals"),
      action: t("menu.goalsPrompt"),
    },
    {
      label: t("menu.investments"),
      action: t("menu.investmentsPrompt"),
    },
  ];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isOpen]);

  const handleSend = async (text) => {
    if (!text.trim()) return;

    const userMessage = { role: "user", text };
    const nextHistory = [...chatHistory, userMessage];
    setChatHistory(nextHistory);

    setLoadingStatus(true);
    setQuestion("");
    const currentLanguage = i18n.resolvedLanguage || i18n.language || "en";
    try {
      const response = await requestWithAuth("/chatbot", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          history: nextHistory.slice(-10),
          language: currentLanguage,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.finalData) {
        throw new Error(data?.error || t("error"));
      }
      const botMessage = { role: "model", text: data.finalData };

      setChatHistory((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error(error);
      setChatHistory((prev) => [
        ...prev,
        {
          role: "model",
          text: error.message?.startsWith("⚠️")
            ? error.message
            : `⚠️ ${error.message || t("error")}`,
        },
      ]);
    } finally {
      setLoadingStatus(false);
    }
  };

  const onFormSubmit = (e) => {
    e.preventDefault();
    handleSend(question);
  };

  return (
    <div className={styles.chatbotContainer}>
      {isOpen && (
        <div className={styles.chatWindow}>
          <div className={styles.chatHeader}>
            <div>
              <h3>{t("askHisaab")}</h3>
              <p>{t("subtitle")}</p>
            </div>

            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              <X size={20} />
            </button>
          </div>

          <div className={styles.chatHistory}>
            {chatHistory.length === 0 && (
              <div className={styles.welcomeMsg}>{t("greeting")}</div>
            )}

            {chatHistory.map((msg, index) => (
              <div
                key={index}
                className={`${styles.messageRow} ${
                  msg.role === "user"
                    ? styles.messageUser
                    : styles.messageModel
                }`}
              >
                <div className={styles.messageBubble}>
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              </div>
            ))}

            {loadingStatus && (
              <div className={styles.typing}>{t("typing")}</div>
            )}

            {!loadingStatus && (
              <div className={styles.menuOptions}>
                {quickOptions.map((option, index) => (
                  <button
                    key={index}
                    type="button"
                    className={styles.menuBtn}
                    onClick={() => handleSend(option.action)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}

            <div ref={chatEndRef}></div>
          </div>

          <form className={styles.chatInputArea} onSubmit={onFormSubmit}>
            <input
              className={styles.chatInput}
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t("inputPlaceholder")}
            />

            <button
              className={styles.sendBtn}
              type="submit"
              disabled={loadingStatus}
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className={styles.floatingBtn}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={t("askHisaab")}
      >
        {isOpen ? <X size={26} /> : <MessageSquare size={26} />}
      </button>
    </div>
  );
}
