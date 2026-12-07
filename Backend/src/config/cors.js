function getCorsOptions() {
  const envOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins = [
    ...new Set([
      "http://localhost:5173",
      "https://lekha-digital-wealth-twin.vercel.app",
      ...envOrigins,
    ]),
  ];

  return {
    origin: allowedOrigins,
    credentials: true,
  };
}

module.exports = { getCorsOptions };
