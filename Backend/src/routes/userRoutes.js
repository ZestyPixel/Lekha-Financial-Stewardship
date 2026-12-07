const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const userController = require("../controllers/userController");

const router = express.Router();

router.get("/getUserData", authMiddleware, userController.getUserData);
router.post("/setprofile", authMiddleware, userController.setProfile);

module.exports = router;
