const mongoose = require("mongoose");
const Staff = require("../models/Staff");

// Add Staff Member
const createStaff = async (req, res) => {
  try {
    const { name, email, phone, designation } = req.body;

    if (!name || !email || !phone || !designation) {
      return res.status(400).json({
        message: "Please provide all required staff details"
      });
    }

    const staff = await Staff.create({
      exhibitor: req.user._id,
      name,
      email,
      phone,
      designation
    });

    res.status(201).json({
      message: "Staff member added successfully",
      staff
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Staff
const getMyStaff = async (req, res) => {
  try {
    const staff = await Staff.find({
      exhibitor: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      message: "Your staff fetched successfully",
      totalStaff: staff.length,
      staff
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Staff Member
const updateStaff = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Staff ID"
      });
    }

    const staff = await Staff.findOne({
      _id: id,
      exhibitor: req.user._id
    });

    if (!staff) {
      return res.status(404).json({
        message: "Staff member not found"
      });
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "designation",
      "status"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        staff[field] = req.body[field];
      }
    });

    await staff.save();

    res.status(200).json({
      message: "Staff member updated successfully",
      staff
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Staff Member
const deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Staff ID"
      });
    }

    const staff = await Staff.findOneAndDelete({
      _id: id,
      exhibitor: req.user._id
    });

    if (!staff) {
      return res.status(404).json({
        message: "Staff member not found"
      });
    }

    res.status(200).json({
      message: "Staff member deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createStaff,
  getMyStaff,
  updateStaff,
  deleteStaff
};