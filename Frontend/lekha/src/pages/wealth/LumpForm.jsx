import { useFormik } from "formik";
import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import Loading from "../../components/loading/Loading";
import Success from "../../components/success/Success";
import Failure from "../../components/failure/Failure";
import Warning from "../../components/warning/Warning";
import TransactionOtpVerify from "../../components/transactionOtp/TransactionOtpVerify";
import "./LumpForm.css";

function Result({ decision, reasons }) {
  if (decision === "ALLOW") {
    return <Success message="Transaction Successful" />;
  }

  if (decision === "WARN") {
    return <Warning message="Try again after 1 minute" reasons={reasons} />;
  }

  if (decision === "BLOCK") {
    return <Failure message="Transaction Blocked" reasons={reasons} />;
  }

  return null;
}

export default function LumpsumInvestment() {
  const { requestWithAuth } = useAuth();
  const { refreshFinanceData } = useFinance();

  const [resultComponent, setResultComponent] = useState(null);
  const [formError, setFormError] = useState("");
  const [hisaabLoading, setHisaabLoading] = useState(false);
  const [hisaabError, setHisaabError] = useState("");
  const [answer, setAnswer] = useState(null);
  const [otpContext, setOtpContext] = useState(null);
  const [investments, setInvestments] = useState([]);
  const timerRef = useRef(null);

  const scheduleResultReset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setResultComponent(null);
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({
      top: 120,
      behavior: "smooth",
    });
  }, []);

  const loadInvestments = useCallback(async () => {
    try {
      const res = await requestWithAuth("/investments");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to fetch investments", err);
      return [];
    }
  }, [requestWithAuth]);

  const fetchInvestments = useCallback(async () => {
    const list = await loadInvestments();
    setInvestments(list);
  }, [loadInvestments]);

  useEffect(() => {
    let cancelled = false;
    loadInvestments().then((list) => {
      if (!cancelled) {
        setInvestments(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadInvestments]);

  const validate = (values) => {
    const errors = {};

    if (!values.amount || Number(values.amount) <= 0) {
      errors.amount = "Enter a valid amount";
    }

    if (!values.assetType) {
      errors.assetType = "Required";
    }

    if (!values.fundName || !values.fundName.trim()) {
      errors.fundName = "Required";
    } else if (values.fundName.trim().length > 150) {
      errors.fundName = "Must be 150 characters or less";
    }

    if (!values.purchaseDate) {
      errors.purchaseDate = "Required";
    }

    if (!values.pin) {
      errors.pin = "Required";
    }

    return errors;
  };

  const formik = useFormik({
    initialValues: {
      transactionType: "lumpsum",
      amount: "",
      assetType: "",
      fundName: "",
      purchaseDate: "",
      pin: "",
      reason: "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setFormError("");
      try {
        const response = await requestWithAuth("/addlumpsum", {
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
          await Promise.all([fetchInvestments(), refreshFinanceData()]);
          resetForm();
          setAnswer(null);
          setResultComponent(
            <Result
              decision={result.security?.decision || "ALLOW"}
              reasons={result.security?.reasons || []}
            />,
          );
          scheduleResultReset();
          return;
        }

        if (result.security) {
          await fetchInvestments();
          setResultComponent(
            <Result
              decision={result.security.decision}
              reasons={result.security.reasons}
            />,
          );
          scheduleResultReset();
        } else {
          setFormError(result.error || "Lumpsum investment failed");
        }
      } catch (error) {
        console.error("Lumpsum Investment failed:", error);
        setFormError("Lumpsum investment failed. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function askHisaab() {
    const { amount, assetType, fundName, reason } = formik.values;
    if (!amount || Number(amount) <= 0 || !assetType || !fundName.trim()) {
      setHisaabError(
        "Please fill in Amount, Asset Type, and Fund / Asset Name before asking Hisaab.",
      );
      return;
    }

    setHisaabLoading(true);
    setHisaabError("");
    setAnswer(null);

    try {
      const response = await requestWithAuth("/askHisaab", {
        method: "POST",
        body: JSON.stringify({
          query: {
            action: "lumpsum investment",
            amount: Number(amount),
            assetType,
            fundName: fundName.trim(),
            reason,
          },
        }),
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
  }

  if (formik.isSubmitting) {
    return <Loading />;
  }

  if (otpContext) {
    return (
      <TransactionOtpVerify
        message={otpContext.message}
        reasons={otpContext.reasons}
        onVerified={async (data) => {
          setOtpContext(null);
          await Promise.all([fetchInvestments(), refreshFinanceData()]);
          formik.resetForm();
          if (data?.security) {
            setResultComponent(
              <Result
                decision={data.security.decision}
                reasons={data.security.reasons}
              />,
            );
          } else {
            setResultComponent(<Success message="Transaction Successful" />);
          }
          scheduleResultReset();
        }}
        onCancel={() => setOtpContext(null)}
      />
    );
  }

  if (resultComponent) return resultComponent;

  return (
    <div className="form-container">
      <div className="box">
        <div className="login-title">Lumpsum Investment</div>
        <form className="login-box" onSubmit={formik.handleSubmit}>
          {formError && (
            <div className="form-banner form-banner-error">{formError}</div>
          )}

          <div className="form-group">
            <label htmlFor="amount" className="email-and-password">
              Investment Amount (₹):
            </label>
            <input
              id="amount"
              name="amount"
              className="email-bar"
              type="number"
              placeholder="Enter amount (Ex: 50000)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.amount}
            />
            {formik.touched.amount && formik.errors.amount && (
              <div className="error">{formik.errors.amount}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="assetType" className="email-and-password">
              Asset Type:
            </label>
            <select
              id="assetType"
              name="assetType"
              className="email-bar"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.assetType}
            >
              <option value="" disabled>
                Select asset type
              </option>
              <option value="MutualFund">Mutual Fund</option>
              <option value="Gold">Gold (Digital)</option>
              <option value="Stocks">Stocks</option>
            </select>
            {formik.touched.assetType && formik.errors.assetType && (
              <div className="error">{formik.errors.assetType}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="fundName" className="email-and-password">
              Fund / Asset Name:
            </label>
            <input
              id="fundName"
              name="fundName"
              className="email-bar"
              type="text"
              placeholder="Ex: Axis Bluechip Fund, Reliance, SGB"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.fundName}
            />
            {formik.touched.fundName && formik.errors.fundName && (
              <div className="error">{formik.errors.fundName}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reason" className="email-and-password">
              Reason:
            </label>
            <input
              id="reason"
              name="reason"
              className="email-bar"
              placeholder="Enter reason"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.reason}
            />
            {formik.touched.reason && formik.errors.reason && (
              <div className="error">{formik.errors.reason}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="purchaseDate" className="email-and-password">
              Purchase Date:
            </label>
            <input
              id="purchaseDate"
              name="purchaseDate"
              className="email-bar"
              type="date"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.purchaseDate}
            />
            {formik.touched.purchaseDate && formik.errors.purchaseDate && (
              <div className="error">{formik.errors.purchaseDate}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="pin" className="email-and-password">
              Account Password / PIN:
            </label>
            <input
              id="pin"
              name="pin"
              className="email-bar"
              type="password"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.pin}
            />
            {formik.touched.pin && formik.errors.pin && (
              <div className="error">{formik.errors.pin}</div>
            )}
          </div>

          <div className="sign">
            <button type="submit" className="sign-in">
              Invest Lumpsum
            </button>
            <button
              className="ask-hisaab"
              onClick={askHisaab}
              type="button"
              disabled={hisaabLoading}
            >
              {hisaabLoading
                ? "Reviewing..."
                : "Ask Hisaab before transaction !"}
            </button>
          </div>
        </form>
      </div>

      {hisaabLoading && (
        <div className="hisaab-loader">
          <p>Hisaab is reviewing your transaction</p>
          <div className="hisaab-line"></div>
        </div>
      )}

      {hisaabError && (
        <div
          className="form-banner form-banner-error"
          style={{ maxWidth: "600px", margin: "16px auto" }}
        >
          {hisaabError}
        </div>
      )}

      {!hisaabLoading && answer && (
        <div className="text">
          <p>
            <strong>Decision:</strong> {answer.decision}
          </p>
          <p>
            <strong>Risk:</strong> {answer.risk}
          </p>
          <p>
            <strong>To Note:</strong> {answer.reason}
          </p>
          {answer.impact && (
            <p>
              <strong>Impact:</strong> {answer.impact}
            </p>
          )}
          <p>
            <strong>Alternative:</strong> {answer.alternative}
          </p>
        </div>
      )}

      {investments.length > 0 && (
        <div className="investments-list">
          <h3>Your Lumpsum Investments</h3>
          <table className="investments-table">
            <thead>
              <tr>
                <th>Fund Name</th>
                <th>Type</th>
                <th>Invested</th>
                <th>Units</th>
                <th>Current Value</th>
                <th>Returns</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {investments.map((inv) => {
                const hasReturns = inv.liveValue !== undefined;
                const isPositive = (inv.absoluteReturns || 0) >= 0;
                return (
                  <tr key={inv._id}>
                    <td>{inv.schemeName || inv.fundName}</td>
                    <td>{inv.assetType}</td>
                    <td>
                      ₹{Number(inv.amountInvested).toLocaleString("en-IN")}
                    </td>
                    <td>
                      {inv.unitsPurchased ? inv.unitsPurchased.toFixed(2) : "—"}
                    </td>
                    <td>
                      {hasReturns
                        ? `₹${inv.liveValue.toLocaleString("en-IN")}`
                        : `₹${Number(inv.currentValue).toLocaleString("en-IN")}`}
                    </td>
                    <td>
                      {hasReturns ? (
                        <span
                          style={{
                            color: isPositive ? "#1a7a1a" : "#c62828",
                            fontWeight: 600,
                          }}
                        >
                          {isPositive ? "+" : ""}₹
                          {inv.absoluteReturns.toLocaleString("en-IN")} (
                          {isPositive ? "+" : ""}
                          {inv.returnsPercent}%)
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${(inv.status || "active").toLowerCase()}`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td>
                      {new Date(inv.purchaseDate).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
