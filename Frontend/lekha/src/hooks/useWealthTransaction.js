import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/useAuth";
import { useFinance } from "../context/useFinance";

export function useWealthTransaction() {
  const { i18n } = useTranslation();
  const { requestWithAuth } = useAuth();
  const { refreshFinanceData } = useFinance();

  const [resultState, setResultState] = useState(null);
  const [otpContext, setOtpContext] = useState(null);
  const [formError, setFormError] = useState("");
  const [hisaabLoading, setHisaabLoading] = useState(false);
  const [hisaabError, setHisaabError] = useState("");
  const [answer, setAnswer] = useState(null);

  const timerRef = useRef(null);

  const scheduleResultReset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setResultState(null);
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const clearFeedback = useCallback(() => {
    setFormError("");
    setHisaabError("");
    setAnswer(null);
  }, []);

  const askHisaab = useCallback(
    async (buildQuery) => {
      const built = buildQuery();
      if (!built.ok) {
        setHisaabError(built.error);
        return;
      }

      setHisaabLoading(true);
      setHisaabError("");
      setAnswer(null);

      try {
        const language = i18n.resolvedLanguage || i18n.language || "en";
        const response = await requestWithAuth("/askHisaab", {
          method: "POST",
          body: JSON.stringify({ query: built.query, language }),
        });
        const message = await response.json();
        if (!response.ok || !message?.finalData) {
          throw new Error(
            message?.error || "Hisaab advisor is currently unavailable.",
          );
        }
        setAnswer(message.finalData);
      } catch (error) {
        console.error("Ask Hisaab failed:", error);
        setHisaabError(
          error.message || "Could not reach Hisaab advisor. Try again shortly.",
        );
      } finally {
        setHisaabLoading(false);
      }
    },
    [requestWithAuth, i18n],
  );

  const submitWealthTransaction = useCallback(
    async ({
      endpoint,
      values,
      resetForm,
      onAfterMutation,
      fallbackError = "Transaction failed",
    }) => {
      setFormError("");
      try {
        const response = await requestWithAuth(endpoint, {
          method: "POST",
          body: JSON.stringify(values),
        });
        const result = await response.json();

        if (result.otpRequired) {
          setOtpContext({
            message: result.message,
            reasons: result.security?.reasons ?? [],
          });
          return;
        }

        if (response.ok && result.success) {
          await Promise.all([
            refreshFinanceData(),
            onAfterMutation ? onAfterMutation() : Promise.resolve(),
          ]);
          resetForm();
          setAnswer(null);
          setResultState({
            decision: result.security?.decision || "ALLOW",
            reasons: result.security?.reasons || [],
          });
          scheduleResultReset();
          return;
        }

        if (result.security) {
          await Promise.all([
            refreshFinanceData(),
            onAfterMutation ? onAfterMutation() : Promise.resolve(),
          ]);
          setResultState({
            decision: result.security.decision,
            reasons: result.security.reasons || [],
          });
          scheduleResultReset();
        } else {
          setFormError(result.error || fallbackError);
        }
      } catch (error) {
        console.error(`${endpoint} failed:`, error);
        setFormError(`${fallbackError}. Please try again.`);
      }
    },
    [requestWithAuth, refreshFinanceData, scheduleResultReset],
  );

  const handleOtpVerified = useCallback(
    async (data, { resetForm, onAfterMutation } = {}) => {
      setOtpContext(null);
      await Promise.all([
        refreshFinanceData(),
        onAfterMutation ? onAfterMutation() : Promise.resolve(),
      ]);
      if (resetForm) resetForm();
      setAnswer(null);
      setResultState({
        decision: data?.security?.decision || "ALLOW",
        reasons: data?.security?.reasons || [],
      });
      scheduleResultReset();
    },
    [refreshFinanceData, scheduleResultReset],
  );

  const cancelOtp = useCallback(() => {
    setOtpContext(null);
  }, []);

  return {
    requestWithAuth,
    resultState,
    otpContext,
    formError,
    setFormError,
    hisaabLoading,
    hisaabError,
    answer,
    clearFeedback,
    askHisaab,
    submitWealthTransaction,
    handleOtpVerified,
    cancelOtp,
  };
}
