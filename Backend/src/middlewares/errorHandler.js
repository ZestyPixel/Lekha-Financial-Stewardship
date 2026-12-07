function errorHandler(err, req, res, next) {
  console.error("Unhandled error:", err);
  if (res.headersSent) {
    return next(err);
  }
  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    error: err.message || "Internal server error",
  });
}

module.exports = errorHandler;
