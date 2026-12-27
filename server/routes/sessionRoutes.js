
const express = require("express");
const router = express.Router();

const {
  createSession,
  getAllSessions,
  updateSession,
  deleteSession
} = require("../controllers/sessionController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// All routes are restricted to Admin
router.use(protect, authorizeRoles("admin"));

// Session CRUD Routes
router.post("/", createSession);
router.get("/", getAllSessions);
router.put("/:id", updateSession);
router.delete("/:id", deleteSession);

module.exports = router;
