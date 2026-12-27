const mongoose = require("mongoose");
const Product = require("../models/Product");

// Handle validation and duplicate key errors
const handleProductError = (res, error) => {
  if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.code === 11000
  ) {
    return res.status(400).json({
      message: "Invalid product data. Please check your details."
    });
  }

  console.error("Product Error:", error);

  return res.status(500).json({
    message: "Something went wrong while processing the product request"
  });
};

// Add Product
const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      price,
      image
    } = req.body;

    if (
      !name ||
      !description ||
      !category ||
      price === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required product details"
      });
    }

    const product = await Product.create({
      exhibitor: req.user._id,
      name,
      description,
      category,
      price,
      image
    });

    return res.status(201).json({
      message: "Product created successfully",
      product
    });
  } catch (error) {
    return handleProductError(res, error);
  }
};

// Get My Products
const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({
      exhibitor: req.user._id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Your products fetched successfully",
      totalProducts: products.length,
      products
    });
  } catch (error) {
    return handleProductError(res, error);
  }
};

// Update Product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Product ID"
      });
    }

    const product = await Product.findOne({
      _id: id,
      exhibitor: req.user._id
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "price",
      "image",
      "status"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    await product.save();

    return res.status(200).json({
      message: "Product updated successfully",
      product
    });
  } catch (error) {
    return handleProductError(res, error);
  }
};

// Delete Product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Product ID"
      });
    }

    const product = await Product.findOneAndDelete({
      _id: id,
      exhibitor: req.user._id
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    return res.status(200).json({
      message: "Product deleted successfully"
    });
  } catch (error) {
    return handleProductError(res, error);
  }
};

module.exports = {
  createProduct,
  getMyProducts,
  updateProduct,
  deleteProduct
};
