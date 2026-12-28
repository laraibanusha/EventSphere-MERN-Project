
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


router.get(
  "/attendee/expos",
  protect,
  authorizeRoles("attendee"),
  getPublishedExpos
);

router.get(
  "/attendee",
  protect,
  authorizeRoles("attendee"),
  getAttendeeSchedules
);


router.get(
  "/exhibitor/expos",
  protect,
  authorizeRoles("exhibitor"),
  getPublishedExpos
);


router.use(protect, authorizeRoles("admin"));

router.post("/", createSchedule);
router.get("/", getAllSchedules);
router.put("/:id", updateSchedule);
router.delete("/:id", deleteSchedule);

module.exports = router;
