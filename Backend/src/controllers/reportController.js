const { generateIncidentReportPDF } = require("../services/reportService");

async function downloadIncidentReport(req, res) {
  try {
    const transactionId = req.query.id;
    const explanation =
      typeof req.body?.explanation === "string"
        ? req.body.explanation.trim()
        : "";

    await generateIncidentReportPDF({
      transactionId,
      userId: req.userId,
      explanation,
      res,
    });
  } catch (err) {
    console.error("Error generating incident report:", err);
    if (!res.headersSent) {
      res.status(500).json({ message: "Failed to generate report." });
    }
  }
}

module.exports = { downloadIncidentReport };
