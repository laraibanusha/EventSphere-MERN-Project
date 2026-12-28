const express = require("express");
const router = express.Router();

const {
  createStaff,
  getMyStaff,
  updateStaff,
  deleteStaff
} = require("../controllers/staffController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("exhibitor"));

router.post("/", createStaff);

router.get("/my", getMyStaff);

router.put("/:id", updateStaff);

router.delete("/:id", deleteStaff);

module.exports = router;