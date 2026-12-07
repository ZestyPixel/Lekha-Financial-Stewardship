const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const aiController = require("../controllers/aiController");

const router = express.Router();

function cacheFix(req, res, next) {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  next();
}

router.get("/advice", authMiddleware, cacheFix, aiController.getAdvice);
router.post("/chatbot", authMiddleware, aiController.chatWithHisaab);
router.post("/askHisaab", authMiddleware, aiController.askHisaab);

module.exports = router;
