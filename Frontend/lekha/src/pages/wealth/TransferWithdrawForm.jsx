import { useFormik } from "formik";
import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";
import Loading from "../../components/loading/Loading";
import Success from "../../components/success/Success";
import Failure from "../../components/failure/Failure";
import Warning from "../../components/warning/Warning";
import TransactionOtpVerify from "../../components/transactionOtp/TransactionOtpVerify";
import "./TransferWithdrawForm.css";

function Result({ decision, reasons }) {
  if (decision === "ALLOW") {
    return <Success message="Transaction Successful" />;
  }

  if (decision === "WARN") {
    return <Warning message="Try again after 1 minute" reasons={reasons} />;
  }

  if (decision === "BLOCK") {
    return <Failure message="Transaction blocked" reasons={reasons} />;
  }

  return null;
}

function BankAccountFields({ formik }) {
  return (
    <>
      <div className="form-group">
        <label htmlFor="destAccountNumber" className="email-and-password">
          Account Number:
        </label>
        <input
          id="destAccountNumber"
          name="destAccountNumber"
          className="email-bar"
          type="text"
          placeholder="Enter account number"
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.destAccountNumber}
        />
        {formik.touched.destAccountNumber &&
          formik.errors.destAccountNumber && (
            <div className="error">{formik.errors.destAccountNumber}</div>
          )}
      </div>
      <div className="form-group">
        <label htmlFor="destIfsc" className="email-and-password">
          IFSC Code:
        </label>
        <input
          id="destIfsc"
          name="destIfsc"
          className="email-bar"
          type="text"
          placeholder="e.g. SBIN0001234"
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.destIfsc}
        />
        {formik.touched.destIfsc && formik.errors.destIfsc && (
          <div className="error">{formik.errors.destIfsc}</div>
        )}
      </div>
      <div className="form-group">
        <label htmlFor="destBankName" className="email-and-password">
          Bank Name:
        </label>
        <input
          id="destBankName"
          name="destBankName"
          className="email-bar"
          type="text"
          placeholder="e.g. State Bank of India"
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          value={formik.values.destBankName}
        />
        {formik.touched.destBankName && formik.errors.destBankName && (
          <div className="error">{formik.errors.destBankName}</div>
        )}
      </div>
    </>
  );
}

export default function TransferWithdraw() {
  const { requestWithAuth } = useAuth();
  const { refreshFinanceData } = useFinance();

  const [resultComponent, setResultComponent] = useState(null);
  const [formError, setFormError] = useState("");
  const [hisaabLoading, setHisaabLoading] = useState(false);
  const [hisaabError, setHisaabError] = useState("");
  const [answer, setAnswer] = useState(null);
  const [otpContext, setOtpContext] = useState(null);
  const [activeInvestments, setActiveInvestments] = useState([]);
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
      top: 100,
      behavior: "smooth",
    });
  }, []);

  const loadActiveInvestments = useCallback(async () => {
    try {
      const res = await requestWithAuth("/active-investments");
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.error("Failed to fetch investments", err);
      return [];
    }
  }, [requestWithAuth]);

  const fetchActiveInvestments = useCallback(async () => {
    const list = await loadActiveInvestments();
    setActiveInvestments(list);
  }, [loadActiveInvestments]);

  const validate = (values) => {
    const errors = {};

    if (!values.transactionType) {
      errors.transactionType = "Required";
    }

    if (!values.amount || Number(values.amount) <= 0) {
      errors.amount = "Enter a valid amount";
    }

    if (values.transactionType === "Redeem" && !values.investmentId) {
      errors.investmentId = "Please select an investment to redeem";
    }

    if (values.transactionType === "Transfer") {
      if (!values.destinationType) {
        errors.destinationType = "Required for transfers";
      }
      if (!values.destAccountNumber || !values.destAccountNumber.trim()) {
        errors.destAccountNumber = "Required";
      }
      if (!values.destIfsc || !values.destIfsc.trim()) {
        errors.destIfsc = "Required";
      }
      if (!values.destBankName || !values.destBankName.trim()) {
        errors.destBankName = "Required";
      }
    }

    if (values.transactionType === "MakeTransaction") {
      if (!values.description || !values.description.trim()) {
        errors.description = "Required";
      } else if (values.description.trim().length > 200) {
        errors.description = "Must be 200 characters or less";
      }

      if (!values.category) {
        errors.category = "Required";
      }
    }

    if (!values.transactionDate) {
      errors.transactionDate = "Required";
    }

    if (!values.pin) {
      errors.pin = "Required";
    }

    return errors;
  };

  const formik = useFormik({
    initialValues: {
      transactionType: "",
      investmentId: "",
      sourceType: "",
      amount: "",
      assetType: "",
      destinationType: "BankAccount",
      destAccountNumber: "",
      destIfsc: "",
      destBankName: "",
      transactionDate: "",
      reason: "",
      fundName: "",
      description: "",
      category: "",
      pin: "",
    },
    validate,
    onSubmit: async (values, { resetForm, setSubmitting }) => {
      setFormError("");
      try {
        const response = await requestWithAuth("/transferwithdraw", {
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
            values.transactionType === "Redeem"
              ? fetchActiveInvestments()
              : Promise.resolve(),
          ]);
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
          await refreshFinanceData();
          setResultComponent(
            <Result
              decision={result.security.decision}
              reasons={result.security.reasons}
            />,
          );
          scheduleResultReset();
        } else {
          setFormError(result.error || "Transaction failed");
        }
      } catch (error) {
        console.error("Transaction failed:", error);
        setFormError("Transaction failed. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (formik.values.transactionType !== "Redeem") return undefined;
    let cancelled = false;
    loadActiveInvestments().then((list) => {
      if (!cancelled) {
        setActiveInvestments(list);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [formik.values.transactionType, loadActiveInvestments]);

  async function askHisaab() {
    const { amount, assetType, reason, fundName, transactionType } =
      formik.values;
    if (!amount || Number(amount) <= 0 || !transactionType) {
      setHisaabError(
        "Please select a transaction type and enter a valid amount first.",
      );
      return;
    }

    setHisaabLoading(true);
    setHisaabError("");
    setAnswer(null);

    try {
      const action = transactionType === "Redeem" ? "redeem" : "transfer";
      const response = await requestWithAuth("/askHisaab", {
        method: "POST",
        body: JSON.stringify({
          query: {
            action,
            amount: Number(amount),
            assetType,
            reason,
            fundName,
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

  const isTransfer = formik.values.transactionType === "Transfer";
  const isRedeem = formik.values.transactionType === "Redeem";
  const isMakeTransaction = formik.values.transactionType === "MakeTransaction";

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
          await Promise.all([refreshFinanceData(), fetchActiveInvestments()]);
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
        <div className="login-title">Transfer / Withdraw</div>
        <form className="login-box" onSubmit={formik.handleSubmit}>
          {formError && (
            <div className="form-banner form-banner-error">{formError}</div>
          )}

          <div className="form-group">
            <label htmlFor="transactionType" className="email-and-password">
              Transaction Type:
            </label>
            <select
              id="transactionType"
              name="transactionType"
              className="email-bar"
              onChange={(e) => {
                formik.handleChange(e);
                setFormError("");
                setAnswer(null);
                if (e.target.value === "Transfer") {
                  formik.setFieldValue("destinationType", "BankAccount");
                  formik.setFieldValue("fundName", "");
                }
              }}
              onBlur={formik.handleBlur}
              value={formik.values.transactionType}
            >
              <option value="" disabled>
                Select transaction type
              </option>
              <option value="Transfer">Transfer</option>
              <option value="Redeem">
                Redeem (Mutual Fund / Gold / Stocks)
              </option>
              <option value="MakeTransaction">Make Transaction</option>
            </select>
            {formik.touched.transactionType &&
              formik.errors.transactionType && (
                <div className="error">{formik.errors.transactionType}</div>
              )}
          </div>

          <div className="form-group">
            <label htmlFor="amount" className="email-and-password">
              Amount (₹):
            </label>
            <input
              id="amount"
              name="amount"
              className="email-bar"
              type="number"
              placeholder="Enter amount (Ex: 10000)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.amount}
            />
            {formik.touched.amount && formik.errors.amount && (
              <div className="error">{formik.errors.amount}</div>
            )}
          </div>

          {isRedeem && (
            <div className="form-group">
              <label htmlFor="investmentId" className="email-and-password">
                Redeem From:
              </label>
              {activeInvestments.length === 0 ? (
                <p className="error">
                  No active investments to redeem from. Make a lumpsum
                  investment first.
                </p>
              ) : (
                <select
                  id="investmentId"
                  name="investmentId"
                  className="email-bar"
                  onChange={(e) => {
                    formik.handleChange(e);
                    const selected = activeInvestments.find(
                      (inv) => inv._id === e.target.value,
                    );
                    if (selected) {
                      formik.setFieldValue("fundName", selected.fundName);
                      formik.setFieldValue("assetType", selected.assetType);
                      formik.setFieldValue("sourceType", selected.assetType);
                    }
                  }}
                  onBlur={formik.handleBlur}
                  value={formik.values.investmentId || ""}
                >
                  <option value="" disabled>
                    Select an investment to redeem
                  </option>
                  {activeInvestments.map((inv) => {
                    const available =
                      inv.currentValue - (inv.redeemedAmount || 0);
                    return (
                      <option key={inv._id} value={inv._id}>
                        {inv.fundName} ({inv.assetType}) — ₹
                        {available.toLocaleString("en-IN")} available
                      </option>
                    );
                  })}
                </select>
              )}
              {formik.touched.investmentId && formik.errors.investmentId && (
                <div className="error">{formik.errors.investmentId}</div>
              )}
            </div>
          )}

          {isTransfer && (
            <>
              <div className="form-group">
                <label htmlFor="destinationType" className="email-and-password">
                  Destination Type:
                </label>
                <select
                  id="destinationType"
                  name="destinationType"
                  className="email-bar"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.destinationType}
                >
                  <option value="BankAccount">Bank Account</option>
                </select>
                {formik.touched.destinationType &&
                  formik.errors.destinationType && (
                    <div className="error">{formik.errors.destinationType}</div>
                  )}
              </div>

              {formik.values.destinationType === "BankAccount" && (
                <BankAccountFields formik={formik} />
              )}
            </>
          )}

          {isMakeTransaction && (
            <>
              <div className="form-group">
                <label htmlFor="description" className="email-and-password">
                  Description:
                </label>
                <input
                  id="description"
                  name="description"
                  className="email-bar"
                  type="text"
                  placeholder="Ex: Chai Garam, Mall"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.description}
                />
                {formik.touched.description && formik.errors.description && (
                  <div className="error">{formik.errors.description}</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="category" className="email-and-password">
                  Expense Category:
                </label>
                <select
                  id="category"
                  name="category"
                  className="email-bar"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.category}
                >
                  <option value="" disabled>
                    Select a category
                  </option>
                  <option value="Housing">Housing & Utilities</option>
                  <option value="Food">Food & Dining</option>
                  <option value="Transportation">Transportation</option>
                  <option value="Lifestyle">Lifestyle & Leisure</option>
                  <option value="Health">Health & Wellness</option>
                  <option value="Financial">Financial Obligations</option>
                  <option value="Savings">Savings & Investments</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
                {formik.touched.category && formik.errors.category && (
                  <div className="error">{formik.errors.category}</div>
                )}
              </div>
            </>
          )}

          {(isTransfer || isRedeem) && (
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
          )}

          <div className="form-group">
            <label htmlFor="transactionDate" className="email-and-password">
              Transaction Date:
            </label>
            <input
              id="transactionDate"
              name="transactionDate"
              className="email-bar"
              type="date"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.transactionDate}
            />
            {formik.touched.transactionDate &&
              formik.errors.transactionDate && (
                <div className="error">{formik.errors.transactionDate}</div>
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
              {isTransfer
                ? "Transfer Funds"
                : isRedeem
                  ? "Redeem Asset"
                  : isMakeTransaction
                    ? "Make Transaction"
                    : "Submit"}
            </button>
            {isRedeem && (
              <button
                className="ask-hisaab"
                type="button"
                onClick={askHisaab}
                disabled={hisaabLoading}
              >
                {hisaabLoading
                  ? "Reviewing..."
                  : "Ask Hisaab before transaction !"}
              </button>
            )}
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
            <strong>Reason:</strong> {answer.reason}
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
    </div>
  );
}
