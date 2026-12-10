import styles from "./App.module.css";
import LoginForm from "./pages/login/LoginForm";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence } from "framer-motion"; //motion
import PageWrapper from "./utils/PageWrapper";
import Navbar from "./components/layout/navbar/NavBar";
import Hamburger from "./components/layout/hamburgerMenu/HamburgerMenu";
import Footer from "./components/layout/footer/Footer";
import HomePage from "./pages/homepage/Homepage";
import SignupForm from "./pages/signup/SignUpPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthProvider";
import { ThemeProvider } from "./context/ThemeProvider";
import { FinanceProvider } from "./context/FinanceProvider";
import RecentTransactions from "./pages/recenttransaction/LastTransaction";
import NetWorth from "./pages/networth/NetWorth";
import MonthlyExpenses from "./pages/monthlyexpenses/MonthlyExpenses";
import Goals from "./pages/goals/Goals";
import Profile from "./pages/profile/Profile";
import ManageWealth from "./pages/wealth/ManageWealth";
import LumpsumInvestment from "./pages/wealth/LumpForm";
import SIPInvestment from "./pages/wealth/SipForm";
import TransferWithdraw from "./pages/wealth/TransferWithdrawForm";
import ChatBot from "./components/chatbot/ChatBot";
import Debt from "./pages/debt/Debt";
import HealthScore from "./pages/healthScore/HealthScore";
import LandingPage from "./pages/landingPage/LandingPage";

// We wrote the routes in a separate component so that we can use the useLocation hook which can only be used inside a component that is rendered by a Route.
// This allows us to animate the route transitions using AnimatePresence from framer-motion.
// The key prop on Routes ensures that the animation runs whenever the route changes.
function AnimatedRoutes() {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <AnimatePresence mode="wait">
      {/* <AnimatePresence mode="wait"> // The mode="wait" prop ensures that the exit animation of the current page completes before the next page enters, 
    preventing overlap of animations during route transitions. */}
      <Routes location={location} key={location.pathname}>
        <Route
          path="/homepage"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <HomePage />
              </PageWrapper>{" "}
              {/* Wraps each page with fade + slide animation */}
            </ProtectedRoute>
          }
        />

        <Route
          path="/recenttransactions"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <RecentTransactions />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/networth"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <NetWorth />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/monthlyexpenses"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <MonthlyExpenses />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/goals"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <Goals />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <Profile />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/wealth"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <ManageWealth />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/sip"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <SIPInvestment />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lump"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <LumpsumInvestment />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/transfer"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <TransferWithdraw />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/debt"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <Debt />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/score"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <HealthScore />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <div>{t("app.pageNotFound")}</div>
              </PageWrapper>
            </ProtectedRoute>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <FinanceProvider>
            <Routes>
              {/* Public routes without layout */}
              <Route path="/signUpForm" element={<SignupForm />} />
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginForm />} />

              {/* Layout wrapper for all authenticated routes */}
              <Route
                path="/*"
                element={
                  <div className={styles.app}>
                    <header className={styles.appHeader}>
                      <Navbar
                        onToggleSidebar={toggleSidebar}
                        onCloseSidebar={closeSidebar}
                      />
                    </header>

                    <Hamburger isOpen={sidebarOpen} onClose={closeSidebar} />
                    <ChatBot />

                    <main
                      className={`${styles.appMain} ${
                        sidebarOpen ? styles.sidebarOpen : ""
                      }`}
                    >
                      <AnimatedRoutes />
                    </main>

                    <footer
                      className={`${styles.appFooter} ${
                        sidebarOpen ? styles.sidebarOpen : ""
                      }`}
                    >
                      <Footer />
                    </footer>
                  </div>
                }
              />
            </Routes>
          </FinanceProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
