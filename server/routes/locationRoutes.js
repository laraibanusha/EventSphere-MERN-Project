
const express = require("express");
const router = express.Router();

const {
  createLocation,
  getAllLocations,
  updateLocation,
  deleteLocation
} = require("../controllers/locationController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Admin Only
router.use(protect, authorizeRoles("admin"));

router.post("/", createLocation);
router.get("/", getAllLocations);
router.put("/:id", updateLocation);
router.delete("/:id", deleteLocation);

module.exports = router;
