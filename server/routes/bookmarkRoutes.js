const express = require("express");
const router = express.Router();

const {
  addBookmark,
  getMyBookmarks,
  removeBookmark,
  addSessionBookmark,
  getMySessionBookmarks,
  removeSessionBookmark
} = require("../controllers/bookmarkController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("attendee"));

router.post("/sessions", addSessionBookmark);

router.get("/sessions/my", getMySessionBookmarks);

router.delete("/sessions/:id", removeSessionBookmark);

router.post("/", addBookmark);

router.get("/my", getMyBookmarks);

router.delete("/:id", removeBookmark);

module.exports = router;