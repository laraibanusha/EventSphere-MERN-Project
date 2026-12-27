const express = require("express");
const router = express.Router();

const {
  createReminder,
  getMyReminders,
  updateReminder,
  deleteReminder,
  createSessionReminder,
  getMySessionReminders,
  updateSessionReminder,
  deleteSessionReminder
} = require("../controllers/reminderController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("attendee"));

router.post("/sessions", createSessionReminder);

router.get("/sessions/my", getMySessionReminders);

router.put("/sessions/:id", updateSessionReminder);

router.delete("/sessions/:id", deleteSessionReminder);

router.post("/", createReminder);

router.get("/my", getMyReminders);

router.put("/:id", updateReminder);

router.delete("/:id", deleteReminder);

module.exports = router;