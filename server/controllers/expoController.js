
const Expo = require("../models/Expo");
const mongoose = require("mongoose");
// Create New Expo
const createExpo = async (req, res) => {
  try {
    const {
      title,
      description,
      venue,
      location,
      startDate,
      endDate,
      registrationDeadline
    } = req.body;

    if (
      !title ||
      !description ||
      !venue ||
      !location ||
      !startDate ||
      !endDate
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (new Date(endDate) < new Date(startDate)) {
      return res.status(400).json({
        message: "End date cannot be before start date"
      });
    }

    const expo = await Expo.create({
      title,
      description,
      venue,
      location,
      startDate,
      endDate,
      registrationDeadline,
      createdBy: req.user._id
    });

    res.status(201).json({
      message: "Expo created successfully",
      expo
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Expos (Admin)
const getAllExpos = async (req, res) => {
  try {
    const expos = await Expo.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Expos fetched successfully",
      totalExpos: expos.length,
      expos
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get Published Expos (Public)
const getPublishedExpos = async (req, res) => {
  try {
    const expos = await Expo.find({
      status: "published"
    }).sort({ startDate: 1 });

    res.status(200).json({
      message: "Published expos fetched successfully",
      totalExpos: expos.length,
      expos
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Expo
const updateExpo = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expo = await Expo.findById(req.params.id);
    const allowedFields = [
      "title",
      "description",
      "venue",
      "location",
      "startDate",
      "endDate",
      "registrationDeadline",
      "status"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        expo[field] = req.body[field];
      }
    });

    if (expo.endDate < expo.startDate) {
      return res.status(400).json({
        message: "End date cannot be before start date"
      });
    }

    await expo.save();

    res.status(200).json({
      message: "Expo updated successfully",
      expo
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Expo
const deleteExpo = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expo = await Expo.findById(req.params.id);

    if (!expo) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    await expo.deleteOne();

    res.status(200).json({
      message: "Expo deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
module.exports = {
  createExpo,
  getAllExpos,
  getPublishedExpos,
  updateExpo,
  deleteExpo
};
