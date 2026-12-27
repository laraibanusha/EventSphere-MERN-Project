
const express = require("express");
const router = express.Router();

const {
  createSpeaker,
  getAllSpeakers,
  updateSpeaker,
  deleteSpeaker
} = require("../controllers/speakerController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Admin Only
router.use(protect, authorizeRoles("admin"));

router.post("/", createSpeaker);
router.get("/", getAllSpeakers);
router.put("/:id", updateSpeaker);
router.delete("/:id", deleteSpeaker);

module.exports = router;
