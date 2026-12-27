const express = require("express");
const router = express.Router();

const {
  createStaff,
  getMyStaff,
  updateStaff,
  deleteStaff
} = require("../controllers/staffController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Only logged-in Exhibitors can access these routes
router.use(protect, authorizeRoles("exhibitor"));

// Add Staff
router.post("/", createStaff);

// Get My Staff
router.get("/my", getMyStaff);

// Update Staff
router.put("/:id", updateStaff);

// Delete Staff
router.delete("/:id", deleteStaff);

module.exports = router;