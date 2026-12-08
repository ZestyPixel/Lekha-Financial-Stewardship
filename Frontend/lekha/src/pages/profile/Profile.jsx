import { useState, useEffect } from "react";
import { useFormik } from "formik";
import { useAuth } from "../../context/useAuth";
import { useFinance } from "../../context/useFinance";

const REQUIRED_BUDGET_FIELDS = [
  "monthlyIncome",
  "bills",
  "food",
  "health",
  "lifestyle",
  "misc",
  "obligations",
  "savings",
  "transport",
];

function isBlank(val) {
  return val === "" || val === null || val === undefined;
}

export default function Profile() {
  const { requestWithAuth } = useAuth();
  const { profile, refreshFinanceData } = useFinance();
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    window.scroll({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  const validate = (values) => {
    const errors = {};

    for (const field of REQUIRED_BUDGET_FIELDS) {
      if (isBlank(values[field])) {
        errors[field] = "Required";
      } else {
        const num = Number(values[field]);
        if (!Number.isFinite(num) || num < 0) {
          errors[field] = "Cannot be negative";
        }
      }
    }

    if (!isBlank(values.age)) {
      const ageNum = Number(values.age);
      if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 120) {
        errors.age = "Enter a valid age";
      }
    }

    if (
      values.emergencyEmail &&
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(
        values.emergencyEmail.trim(),
      )
    ) {
      errors.emergencyEmail = "Invalid email address";
    }

    return errors;
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      monthlyIncome: profile?.monthlyIncome ?? "",
      age: profile?.age ?? "",
      riskProfile: profile?.riskProfile ?? "",
      bills: profile?.bills ?? "",
      food: profile?.food ?? "",
      health: profile?.health ?? "",
      lifestyle: profile?.lifestyle ?? "",
      misc: profile?.misc ?? "",
      obligations: profile?.obligations ?? "",
      savings: profile?.savings ?? "",
      transport: profile?.transport ?? "",
      number: profile?.number ?? "",
      emergencyEmail: profile?.emergencyEmail ?? "",
      emergencyNumber: profile?.emergencyNumber ?? "",
      duressPin: "",
    },
    validate,
    onSubmit: async (values, { setFieldValue, setSubmitting }) => {
      setBanner(null);
      try {
        const response = await requestWithAuth("/setprofile", {
          method: "POST",
          body: JSON.stringify(values),
        });

        const result = await response.json();

        if (response.ok && result.success) {
          await refreshFinanceData();
          setFieldValue("duressPin", "");
          setBanner({
            type: "success",
            text: "Profile and monthly budget saved successfully.",
          });
        } else {
          setBanner({
            type: "error",
            text: result.error || "Failed to save profile.",
          });
        }
      } catch (error) {
        console.error("Set Budget failed:", error);
        setBanner({ type: "error", text: "Failed to save profile." });
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div>
      <div className="box">
        <div className="login-title">Profile & Monthly Budget</div>
        <form className="login-box" onSubmit={formik.handleSubmit}>
          {banner && (
            <div
              className={`form-banner ${
                banner.type === "error"
                  ? "form-banner-error"
                  : "form-banner-success"
              }`}
            >
              {banner.text}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="monthlyIncome" className="email-and-password">
              Monthly Income (₹):
            </label>
            <input
              id="monthlyIncome"
              name="monthlyIncome"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter your monthly income"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.monthlyIncome}
            />
            {formik.touched.monthlyIncome && formik.errors.monthlyIncome && (
              <div className="error">{formik.errors.monthlyIncome}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="number" className="email-and-password">
              Phone Number:
            </label>
            <input
              id="number"
              name="number"
              className="email-bar"
              type="tel"
              placeholder="Enter your phone number"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.number}
            />
            {formik.touched.number && formik.errors.number && (
              <div className="error">{formik.errors.number}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="emergencyEmail" className="email-and-password">
              Emergency Email:
            </label>
            <input
              id="emergencyEmail"
              name="emergencyEmail"
              className="email-bar"
              type="email"
              placeholder="Enter your emergency email"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.emergencyEmail}
            />
            {formik.touched.emergencyEmail && formik.errors.emergencyEmail && (
              <div className="error">{formik.errors.emergencyEmail}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="emergencyNumber" className="email-and-password">
              Emergency Number:
            </label>
            <input
              id="emergencyNumber"
              name="emergencyNumber"
              className="email-bar"
              type="tel"
              placeholder="Enter your emergency phone number"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.emergencyNumber}
            />
            {formik.touched.emergencyNumber &&
              formik.errors.emergencyNumber && (
                <div className="error">{formik.errors.emergencyNumber}</div>
              )}
          </div>

          <div className="form-group">
            <label htmlFor="age" className="email-and-password">
              Age:
            </label>
            <input
              id="age"
              name="age"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter your age"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.age}
            />
            {formik.touched.age && formik.errors.age && (
              <div className="error">{formik.errors.age}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="riskProfile" className="email-and-password">
              Risk Profile:
            </label>
            <select
              id="riskProfile"
              name="riskProfile"
              className="email-bar"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.riskProfile}
            >
              <option value="">Select risk profile</option>
              <option value="Aggressive">Aggressive</option>
              <option value="Balanced">Balanced</option>
              <option value="Conservative">Conservative</option>
            </select>
            {formik.touched.riskProfile && formik.errors.riskProfile && (
              <div className="error">{formik.errors.riskProfile}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="bills" className="email-and-password">
              Bills Budget (₹):
            </label>
            <input
              id="bills"
              name="bills"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Bills (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.bills}
            />
            {formik.touched.bills && formik.errors.bills && (
              <div className="error">{formik.errors.bills}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="food" className="email-and-password">
              Food Budget (₹):
            </label>
            <input
              id="food"
              name="food"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Food (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.food}
            />
            {formik.touched.food && formik.errors.food && (
              <div className="error">{formik.errors.food}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="health" className="email-and-password">
              Health Budget (₹):
            </label>
            <input
              id="health"
              name="health"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Health (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.health}
            />
            {formik.touched.health && formik.errors.health && (
              <div className="error">{formik.errors.health}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="lifestyle" className="email-and-password">
              Lifestyle Budget (₹):
            </label>
            <input
              id="lifestyle"
              name="lifestyle"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Lifestyle (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.lifestyle}
            />
            {formik.touched.lifestyle && formik.errors.lifestyle && (
              <div className="error">{formik.errors.lifestyle}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="obligations" className="email-and-password">
              Obligations Budget (₹):
            </label>
            <input
              id="obligations"
              name="obligations"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Obligations (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.obligations}
            />
            {formik.touched.obligations && formik.errors.obligations && (
              <div className="error">{formik.errors.obligations}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="transport" className="email-and-password">
              Transport Budget (₹):
            </label>
            <input
              id="transport"
              name="transport"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Transport (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.transport}
            />
            {formik.touched.transport && formik.errors.transport && (
              <div className="error">{formik.errors.transport}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="misc" className="email-and-password">
              Misc Budget (₹):
            </label>
            <input
              id="misc"
              name="misc"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Misc (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.misc}
            />
            {formik.touched.misc && formik.errors.misc && (
              <div className="error">{formik.errors.misc}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="savings" className="email-and-password">
              Savings/Investments Budget (₹):
            </label>
            <input
              id="savings"
              name="savings"
              className="email-bar"
              type="number"
              min="0"
              placeholder="Enter budget for Savings/Investments (0 allowed)"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.savings}
            />
            {formik.touched.savings && formik.errors.savings && (
              <div className="error">{formik.errors.savings}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="duressPin" className="email-and-password">
              Duress PIN (leave blank to keep unchanged):
            </label>
            <input
              id="duressPin"
              name="duressPin"
              className="email-bar"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              placeholder="Set or update Duress PIN"
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              value={formik.values.duressPin}
            />
            {formik.touched.duressPin && formik.errors.duressPin && (
              <div className="error">{formik.errors.duressPin}</div>
            )}
          </div>

          <button
            type="submit"
            className="sign-up"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
}
