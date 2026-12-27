const express = require("express");
const router = express.Router();

const {
  getAvailableSessions,
  getAttendeeSessions,
  registerForSession,
  getMySessionRegistrations,
  cancelSessionRegistration
} = require("../controllers/sessionRegistrationController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// All routes are restricted to Attendees
router.use(protect, authorizeRoles("attendee"));

// Get Available Sessions
router.get("/available", getAvailableSessions);

// Get Sessions and Workshops, Including Full Sessions
router.get("/sessions", getAttendeeSessions);

// Register for Session
router.post("/", registerForSession);

// Get My Session Registrations
router.get("/my", getMySessionRegistrations);

// Cancel Session Registration
router.delete("/:id", cancelSessionRegistration);

module.exports = router;