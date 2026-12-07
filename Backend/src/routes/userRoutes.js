const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const { validateBody } = require("../middlewares/validate");
const { setProfileSchema } = require("../validators/schemas");
const userController = require("../controllers/userController");

const router = express.Router();

router.get("/getUserData", authMiddleware, userController.getUserData);
router.post(
  "/setprofile",
  authMiddleware,
  validateBody(setProfileSchema),
  userController.setProfile,
);

module.exports = router;
