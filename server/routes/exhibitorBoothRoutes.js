const express = require("express");
const router = express.Router();

const {
  getAvailableBooths,
  getBoothFloorPlan,
  reserveBooth,
  getMyBooths
} = require("../controllers/exhibitorBoothController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("exhibitor"));

router.get("/available", getAvailableBooths);

router.get("/floor-plan", getBoothFloorPlan);

router.post("/reserve", reserveBooth);

router.get("/my", getMyBooths);

module.exports = router;