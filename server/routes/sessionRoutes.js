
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

router.use(protect, authorizeRoles("admin"));

router.post("/", createSession);
router.get("/", getAllSessions);
router.put("/:id", updateSession);
router.delete("/:id", deleteSession);

module.exports = router;
