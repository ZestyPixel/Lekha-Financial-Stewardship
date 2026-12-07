const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

const { getCorsOptions } = require("./config/cors");
const { getDbStatus } = require("./config/db");
const { getActiveAiProvider } = require("./services/llmService");
const errorHandler = require("./middlewares/errorHandler");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const financeRoutes = require("./routes/financeRoutes");
const wealthRoutes = require("./routes/wealthRoutes");
const aiRoutes = require("./routes/aiRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors(getCorsOptions()));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send("Backend is running!");
});

app.get("/health", (req, res) => {
  const db = getDbStatus();
  const statusCode = db === "connected" ? 200 : 503;
  res.status(statusCode).json({
    status: db === "connected" ? "ok" : "degraded",
    db,
    aiProvider: getActiveAiProvider(),
  });
});

app.use("/", authRoutes);
app.use("/", userRoutes);
app.use("/", financeRoutes);
app.use("/", wealthRoutes);
app.use("/", aiRoutes);
app.use("/", reportRoutes);

app.use(errorHandler);

module.exports = app;
