const express = require("express");
const router = express.Router();

const {
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct
} = require("../controllers/productController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("exhibitor"));

router.post("/", createProduct);

router.get("/my", getMyProducts);

router.put("/:id", updateProduct);

router.delete("/:id", deleteProduct);

module.exports = router;