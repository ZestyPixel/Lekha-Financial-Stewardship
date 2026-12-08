import "./SignUp.css";
import { useFormik } from "formik";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { useEffect, useState } from "react";

export default function SignupForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [signupError, setSignupError] = useState("");

  const validate = (values) => {
    const errors = {};

    if (!values.name || !values.name.trim()) {
      errors.name = "Required";
    } else if (values.name.trim().length > 80) {
      errors.name = "Must be 80 characters or less";
    }

    if (!values.email) {
      errors.email = "Required";
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(values.email.trim())
    ) {
      errors.email = "Invalid email address";
    }

    if (!values.password) {
      errors.password = "Required";
    } else if (values.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    } else if (values.password.length > 128) {
      errors.password = "Must be 128 characters or less";
    }

    if (!values.confirmPassword) {
      errors.confirmPassword = "Required";
    } else if (values.confirmPassword !== values.password) {
      errors.confirmPassword = "Passwords must match";
    }

    return errors;
  };

  useEffect(() => {
    window.scroll({
      top: 90,
      behavior: "smooth",
    });
  }, []);

  const navigate = useNavigate();
  const { register } = useAuth();

  const formik = useFormik({
    initialValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    validate,
    onSubmit: async (values, { setSubmitting }) => {
      setSignupError("");
      try {
        const result = await register(
          values.name.trim(),
          values.email.trim(),
          values.password,
        );

        if (result.success) {
          navigate("/login");
        } else {
          setSignupError(result.error || "Registration failed");
        }
      } catch (error) {
        console.error("Registration failed:", error);
        setSignupError("Registration failed. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="box">
      <div className="login-title">Sign Up</div>
      <form className="login-box" onSubmit={formik.handleSubmit}>
        {signupError && (
          <div className="form-banner form-banner-error">{signupError}</div>
        )}

        <div className="form-group">
          <label htmlFor="name" className="email-and-password">
            Name:
          </label>
          <input
            id="name"
            name="name"
            className="email-bar"
            type="text"
            placeholder="Enter name"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.name}
          />
          {formik.touched.name && formik.errors.name && (
            <div className="error">{formik.errors.name}</div>
          )}
        </div>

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
          {formik.touched.email && formik.errors.email && (
            <div className="error">{formik.errors.email}</div>
          )}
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
            placeholder="Enter password (min 6 characters)"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.password}
          />
          {formik.touched.password && formik.errors.password && (
            <div className="error">{formik.errors.password}</div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword" className="email-and-password">
            Confirm Password:
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            className="email-bar"
            type={showPassword ? "text" : "password"}
            placeholder="Confirm password"
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            value={formik.values.confirmPassword}
          />
          {formik.touched.confirmPassword && formik.errors.confirmPassword && (
            <div className="error">{formik.errors.confirmPassword}</div>
          )}
        </div>

        <div className="show-password">
          <input
            type="checkbox"
            id="show-signup-pass"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          <label htmlFor="show-signup-pass"> Show Password</label>
        </div>

        <button
          type="submit"
          className="sign-up"
          disabled={formik.isSubmitting}
        >
          {formik.isSubmitting ? "CREATING ACCOUNT..." : "SIGN UP"}
        </button>

        <div className="forgot">
          <p>
            Already have an account?{" "}
            <Link to="/login">
              <span className="Login">Login</span>
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
