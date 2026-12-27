const express = require("express");
const router = express.Router();

const {
  createProfile,
  getMyProfile,
  updateProfile,
  deleteProfile,
  searchExhibitors,
  getAllExhibitors,
  getAttendeeExhibitorDirectory,
  getAttendeeExhibitorDetails
} = require("../controllers/exhibitorController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.get(
  "/search",
  searchExhibitors
);

router.get(
  "/admin",
  protect,
  authorizeRoles("admin"),
  getAllExhibitors
);

router.get(
  "/directory",
  protect,
  authorizeRoles("attendee"),
  getAttendeeExhibitorDirectory
);

router.get(
  "/directory/:id",
  protect,
  authorizeRoles("attendee"),
  getAttendeeExhibitorDetails
);

router.use(
  protect,
  authorizeRoles("exhibitor")
);

router.post(
  "/profile",
  createProfile
);

router.get(
  "/profile",
  getMyProfile
);

router.put(
  "/profile",
  updateProfile
);

router.delete(
  "/profile",
  deleteProfile
);

module.exports = router;