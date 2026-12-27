const express = require("express");
const router = express.Router();

const {
  createFeedback,
  getMyFeedback,
  deleteFeedback,
  getAllFeedback,
  adminDeleteFeedback
} = require("../controllers/feedbackController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.get(
  "/admin/all",
  protect,
  authorizeRoles("admin"),
  getAllFeedback
);

router.delete(
  "/admin/:id",
  protect,
  authorizeRoles("admin"),
  adminDeleteFeedback
);

router.use(protect, authorizeRoles("attendee"));

router.post("/", createFeedback);
router.get("/my", getMyFeedback);
router.delete("/:id", deleteFeedback);

module.exports = router;
