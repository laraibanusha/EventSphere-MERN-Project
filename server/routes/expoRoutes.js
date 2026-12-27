
const express = require("express");
const router = express.Router();

const {
  createExpo,
  getAllExpos,
  getPublishedExpos,
  updateExpo,
  deleteExpo
} = require("../controllers/expoController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Public: Get Published Expos
// This route must be before Admin protection
router.get("/published", getPublishedExpos);

// All remaining routes are Admin protected
router.use(protect, authorizeRoles("admin"));

// Create Expo
router.post("/", createExpo);

// Get All Expos
router.get("/", getAllExpos);

// Update Expo
router.put("/:id", updateExpo);

// Delete Expo
router.delete("/:id", deleteExpo);

module.exports = router;
