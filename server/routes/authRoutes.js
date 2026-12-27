
const express = require("express");
const router = express.Router();

const {
  registerUser,
  registerExhibitor,
  loginUser,
  forgotPassword,
  resetPassword
} = require("../controllers/authController");

// Attendee Registration
router.post("/register", registerUser);

// Exhibitor Registration
router.post("/exhibitor/register", registerExhibitor);

// Common Login (Admin, Attendee, Exhibitor)
router.post("/login", loginUser);

// Forgot Password
router.post("/forgot-password", forgotPassword);

// Reset Password
router.post("/reset-password/:token", resetPassword);

module.exports = router;
