import "./LoginPage.css";
import { useFormik } from "formik";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { useEffect, useState } from "react";

export default function LoginForm() {
  const validate = (values) => {
    const errors = {};
    if (!values.email) {
      errors.email = "Required";
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email.trim())
    ) {
      errors.email = "Invalid email address";
    }

    if (!values.password) {
      errors.password = "Required";
    } else if (values.password.length > 128) {
      errors.password = "Must be 128 characters or less";
    }

    return errors;
  };

  useEffect(() => {
    window.scroll({
      top: 40,
      behavior: "smooth",
    });
  }, []);

  const navigate = useNavigate();
  const { login, verifyLoginOtp } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [otpEmail, setOtpEmail] = useState(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validate,
    onSubmit: async (values, { setSubmitting }) => {
      setLoginError("");
      try {
        const result = await login(values.email.trim(), values.password);
        if (result.otpRequired) {
          setOtpEmail(result.email);
          return;
        }
        if (result.success) {
          navigate("/homepage");
        } else {
          setLoginError(result.error || "Login failed");
        }
      } catch {
        setLoginError("Login failed. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setOtpError("");
    setVerifying(true);
    try {
      const result = await verifyLoginOtp(otpEmail, otp);
      if (result.success) {
        navigate("/homepage");
      } else {
        setOtpError(result.error || "Verification failed");
      }
    } finally {
      setVerifying(false);
    }
  }

  if (otpEmail) {
    return (
      <div className="box">
        <div className="login-title">Verify It&apos;s You</div>
        <form className="login-box" onSubmit={handleVerifyOtp}>
          <p style={{ textAlign: "center", marginBottom: "1rem" }}>
            We&apos;ve emailed a code to <b>{otpEmail}</b>
          </p>
          <div className="form-group">
            <label htmlFor="otp" className="email-and-password">
              Verification Code:
            </label>
            <input
              id="otp"
              name="otp"
              className="email-bar"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              autoFocus
            />
            {otpError ? <div className="error">{otpError}</div> : null}
          </div>
          <button
            className="sign-in-in"
            type="submit"
            disabled={verifying || otp.length !== 6}
          >
            {verifying ? "Verifying..." : "VERIFY"}
          </button>
          <div className="forgot">
            <p>
              <span
                className="user-pass"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setOtpEmail(null);
                  setOtp("");
                  setOtpError("");
                }}
              >
                Back to login
              </span>
            </p>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="box">
      <div className="login-title">Login</div>
      <form className="login-box" onSubmit={formik.handleSubmit}>
        {loginError && (
          <div className="form-banner form-banner-error">{loginError}</div>
        )}

        <div className="form-group">
          <label htmlFor="email" className="email-and-password">
            Email:
          </label>
          <input
            id="email"
            name="email"
            className="email-bar"
            type="email"
            placeholder="Enter email"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.email}
          />
          {formik.touched.email && formik.errors.email ? (
            <div className="error">{formik.errors.email}</div>
          ) : null}
        </div>

        <div className="form-group">
          <label htmlFor="password" className="email-and-password">
            Password:
          </label>
          <input
            id="password"
            name="password"
            className="email-bar"
            type={showPassword ? "text" : "password"}
            placeholder="Enter password"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.password}
          />
          {formik.touched.password && formik.errors.password ? (
            <div className="error">{formik.errors.password}</div>
          ) : null}
        </div>

        <div className="show-password">
          <input
            type="checkbox"
            id="show-pass"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          <label htmlFor="show-pass"> Show Password</label>
        </div>

        <button
          type="submit"
          className="sign-in-in"
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting ? "SIGNING IN..." : "SIGN IN"}
        </button>

        <div className="forgot">
          <Link to="/signUpForm">
            <p>
              Don&apos;t have an account?{" "}
              <span className="sign-up-link">Sign Up</span>
            </p>
          </Link>
        </div>
      </form>
    </div>
  );
}
