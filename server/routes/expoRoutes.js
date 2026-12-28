
const express = require("express");
const router = express.Router();

const {
  createExpo,
  getAllExpos,
  getPublishedExpos,
  updateExpo,
  deleteExpo
} = require("../controllers/expoController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.get("/published", getPublishedExpos);

router.use(protect, authorizeRoles("admin"));

router.post("/", createExpo);

router.get("/", getAllExpos);

router.put("/:id", updateExpo);

router.delete("/:id", deleteExpo);

module.exports = router;
