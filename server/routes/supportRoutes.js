
const express = require("express");
const router = express.Router();

const {
  createSupportTicket,
  getMySupportTickets,
  getAllSupportTickets,
  updateSupportTicket
} = require("../controllers/supportController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Admin Routes
router.get(
  "/admin/all",
  protect,
  authorizeRoles("admin"),
  getAllSupportTickets
);

router.put(
  "/admin/:id",
  protect,
  authorizeRoles("admin"),
  updateSupportTicket
);

// User Routes (Attendee + Exhibitor)
router.use(
  protect,
  authorizeRoles("attendee", "exhibitor")
);

router.post("/", createSupportTicket);
router.get("/my", getMySupportTickets);

module.exports = router;
