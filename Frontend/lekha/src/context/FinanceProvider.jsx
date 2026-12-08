import { useState, useEffect, useCallback, useMemo } from "react";
import { FinanceContext } from "./FinanceContext";
import { useAuth } from "./useAuth";

const EMPTY_DATA = {
  ownerKey: "",
  userData: null,
  assets: [],
  transactions: [],
  goals: [],
  profile: null,
  debts: [],
  finances: [],
  scoreData: null,
  advice: "",
};

export function FinanceProvider({ children }) {
  const { user, requestWithAuth } = useAuth();
  const ownerKey = user?.userId
    ? String(user.userId)
    : user?.email
      ? String(user.email)
      : "";

  const [snapshot, setSnapshot] = useState(EMPTY_DATA);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);

  const fetchAllFinanceData = useCallback(
    async ({ forceAdvice = false } = {}) => {
      if (!ownerKey) return null;

      const adviceKey = `lekha_advice_${ownerKey}`;

      const fetchUserRes = requestWithAuth("/getUserData").then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch financial data");
        return res.json();
      });

      const fetchScoreRes = requestWithAuth("/getFinancialScore")
        .then(async (res) => {
          if (!res.ok) return null;
          return res.json();
        })
        .catch(() => null);

      const fetchAdviceRes = (async () => {
        if (!forceAdvice) {
          try {
            const cached = sessionStorage.getItem(adviceKey);
            if (cached && cached !== "undefined") return cached;
          } catch {
            // Ignore storage access errors
          }
        }
        try {
          const res = await requestWithAuth("/advice");
          if (!res.ok) return "";
          const data = await res.json();
          const text = typeof data === "string" ? data : "";
          if (text) {
            try {
              sessionStorage.setItem(adviceKey, text);
            } catch {
              // Ignore storage quota errors
            }
          }
          return text;
        } catch {
          return "";
        }
      })();

      const [userPayload, scorePayload, adviceText] = await Promise.all([
        fetchUserRes,
        fetchScoreRes,
        fetchAdviceRes,
      ]);

      return {
        ownerKey,
        userData: userPayload?.data ?? null,
        assets: Array.isArray(userPayload?.asset) ? userPayload.asset : [],
        transactions: Array.isArray(userPayload?.transaction)
          ? userPayload.transaction
          : [],
        goals: Array.isArray(userPayload?.goal) ? userPayload.goal : [],
        profile: userPayload?.profile ?? null,
        debts: Array.isArray(userPayload?.debt) ? userPayload.debt : [],
        finances: Array.isArray(userPayload?.finances)
          ? userPayload.finances
          : [],
        scoreData: scorePayload,
        advice: adviceText,
      };
    },
    [ownerKey, requestWithAuth],
  );

  const refreshFinanceData = useCallback(
    async (options = {}) => {
      if (!ownerKey) return;
      setIsFetching(true);
      setError(null);
      try {
        const nextSnapshot = await fetchAllFinanceData(options);
        if (nextSnapshot) {
          setSnapshot(nextSnapshot);
        }
      } catch (err) {
        console.error("Error refreshing finance data:", err);
        setError(err.message || "Failed to load financial data");
      } finally {
        setIsFetching(false);
      }
    },
    [ownerKey, fetchAllFinanceData],
  );

  useEffect(() => {
    if (!ownerKey) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const nextSnapshot = await fetchAllFinanceData();
        if (!cancelled && nextSnapshot) {
          setSnapshot(nextSnapshot);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Error loading initial finance data:", err);
          setError(err.message || "Failed to load financial data");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ownerKey, fetchAllFinanceData]);

  const isCurrentOwner = Boolean(ownerKey && snapshot.ownerKey === ownerKey);
  const activeData = isCurrentOwner ? snapshot : EMPTY_DATA;
  const loading = Boolean(ownerKey) && (!isCurrentOwner || isFetching);

  const value = useMemo(
    () => ({
      userData: activeData.userData,
      assets: activeData.assets,
      transactions: activeData.transactions,
      goals: activeData.goals,
      profile: activeData.profile,
      debts: activeData.debts,
      finances: activeData.finances,
      scoreData: activeData.scoreData,
      advice: activeData.advice,
      loading,
      error: isCurrentOwner ? error : null,
      refreshFinanceData,
    }),
    [activeData, loading, isCurrentOwner, error, refreshFinanceData],
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}
