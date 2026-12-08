import "./LandingPage.css";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

export default function LandingPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [demoError, setDemoError] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleDemoLogin() {
    setDemoError("");
    setDemoLoading(true);
    try {
      const result = await login("demouser@mail.com", "123");
      if (result.success) {
        navigate("/homepage");
      } else {
        setDemoError(result.error || "Demo login failed");
      }
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="body-landing-page">
      <div className="header-landing-page">
        <p className="texts">Welcome To Lekha !</p>
      </div>
      {demoError && (
        <div
          className="form-banner form-banner-error"
          style={{ maxWidth: "420px", margin: "0 auto 1rem" }}
        >
          {demoError}
        </div>
      )}
      <div className="container">
        <div>
          <Link to="/login">
            <button className="sign-Up" type="button">
              <span>Login</span>
            </button>
          </Link>
        </div>
        <div>
          <button
            className="demo"
            type="button"
            onClick={handleDemoLogin}
            disabled={demoLoading}
          >
            <span className="text-demo">
              {demoLoading ? "Signing in..." : "Use Demo Account"}
            </span>
          </button>
        </div>
        <div>
          <Link to="/signUpForm">
            <button className="sign-Up" type="button">
              <span>Sign Up</span>
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
