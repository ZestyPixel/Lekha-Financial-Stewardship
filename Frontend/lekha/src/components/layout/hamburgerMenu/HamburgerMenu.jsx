import { Landmark } from "lucide-react";
import "./HamburgerMenu.css";
import { Link } from "react-router-dom";
import { useTheme } from "../../../context/useTheme";

function Hamburger({ isOpen, onClose }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className={`sidebar ${isOpen ? "active" : ""}`}>
      <div className="home">
        <Link to="/homepage" onClick={onClose}>
          <button className="home-button" type="button">
            <img className="home-icon" src="/images/home.svg" alt="home" />
            <div className="tooltip">Home</div>
          </button>
        </Link>
        <div className="goals">
          <Link to="/goals" onClick={onClose}>
            <button className="goals-button" type="button">
              <img
                className="goals-icon"
                src="/images/GoalsIcon - Copy.jpeg"
                alt="goals"
              />
              <div className="tooltip">Goals</div>
            </button>
          </Link>
        </div>
        <div className="dark-mode">
          <button
            className="dark-mode-button"
            type="button"
            onClick={toggleTheme}
          >
            <img
              className="dark-icon"
              src="/images/dark-mode-6682.svg"
              alt="dark mode"
            />
            <div className="tooltip">{isDark ? "Light Mode" : "Dark Mode"}</div>
          </button>
        </div>
        <div className="debt-mode">
          <Link to="/debt" onClick={onClose}>
            <button className="debt-mode-button" type="button">
              <Landmark size={28} />
              <div className="tooltip">Debt</div>
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Hamburger;
