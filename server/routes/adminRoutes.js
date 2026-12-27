const express = require("express");
const router = express.Router();

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

const {
  getDashboardStats,
  getAllExpoRegistrations
} = require("../controllers/adminController");

// Admin Dashboard Profile
router.get(
  "/dashboard",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Admin Dashboard",
      admin: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
      }
    });
  }
);

// Admin Dashboard Analytics
router.get(
  "/dashboard/stats",
  protect,
  authorizeRoles("admin"),
  getDashboardStats
);

// All Expo Registrations
router.get(
  "/registrations",
  protect,
  authorizeRoles("admin"),
  getAllExpoRegistrations
);

module.exports = router;
