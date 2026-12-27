
const express = require("express");
const router = express.Router();

const {
  createSchedule,
  getAllSchedules,
  getPublishedExpos,
  getAttendeeSchedules,
  updateSchedule,
  deleteSchedule
} = require("../controllers/scheduleController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// ======================================
// ATTENDEE ROUTES
// ======================================

// Get Published Expos
router.get(
  "/attendee/expos",
  protect,
  authorizeRoles("attendee"),
  getPublishedExpos
);

// Get Selected Expo Schedule
router.get(
  "/attendee",
  protect,
  authorizeRoles("attendee"),
  getAttendeeSchedules
);

// ======================================
// EXHIBITOR ROUTES
// ======================================

// Get Published Expos for Exhibitors
router.get(
  "/exhibitor/expos",
  protect,
  authorizeRoles("exhibitor"),
  getPublishedExpos
);

// ======================================
// ADMIN ONLY ROUTES
// ======================================

router.use(protect, authorizeRoles("admin"));

router.post("/", createSchedule);
router.get("/", getAllSchedules);
router.put("/:id", updateSchedule);
router.delete("/:id", deleteSchedule);

module.exports = router;
