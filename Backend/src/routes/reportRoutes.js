const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const reportController = require("../controllers/reportController");

const router = express.Router();

router.post(
  "/downloadIncidentReport",
  authMiddleware,
  reportController.downloadIncidentReport,
);

module.exports = router;
