const express = require("express");
const router = express.Router();

const {
  getPublishedExpos,
  registerForExpo,
  getMyRegistrations,
  cancelRegistration
} = require("../controllers/expoRegistrationController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("attendee"));

router.get("/expos", getPublishedExpos);

router.post("/", registerForExpo);

router.get("/my", getMyRegistrations);

router.delete("/:id", cancelRegistration);

module.exports = router;