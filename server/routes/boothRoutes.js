
const express = require("express");
const router = express.Router();

const {
  createBooth,
  getAllBooths,
  updateBooth,
  deleteBooth
} = require("../controllers/boothController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("admin"));

router.post("/", createBooth);

router.get("/", getAllBooths);

router.put("/:id", updateBooth);

router.delete("/:id", deleteBooth);

module.exports = router;
