
const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { getAllAttendees } = require("../controllers/userController");

// Admin: Get all registered attendees
router.get(
  "/admin",
  protect,
  authorizeRoles("admin"),
  getAllAttendees
);

// Protected user profile
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Protected profile accessed successfully",
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

module.exports = router;
