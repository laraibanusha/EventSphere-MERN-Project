
const mongoose = require("mongoose");
const Feedback = require("../models/Feedback");
const Expo = require("../models/Expo");

// Submit Feedback
const createFeedback = async (req, res) => {
  try {
    const { expoId, rating, comment } = req.body;

    if (!expoId || !mongoose.Types.ObjectId.isValid(expoId)) {
      return res.status(400).json({
        message: "Valid Expo ID is required"
      });
    }

    if (
      rating === undefined ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        message: "Rating must be an integer between 1 and 5"
      });
    }

    if (
      typeof comment !== "string" ||
      comment.trim().length < 5 ||
      comment.trim().length > 1000
    ) {
      return res.status(400).json({
        message: "Comment must be between 5 and 1000 characters"
      });
    }

    const expo = await Expo.findById(expoId);

    if (!expo || expo.status !== "published") {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    const feedback = await Feedback.create({
      attendee: req.user._id,
      expo: expoId,
      rating,
      comment: comment.trim()
    });

    res.status(201).json({
      message: "Feedback submitted successfully",
      feedback
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You have already submitted feedback for this Expo"
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Feedback
const getMyFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({
      attendee: req.user._id
    })
      .populate("expo", "title venue startDate endDate status")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Feedback fetched successfully",
      totalFeedback: feedback.length,
      feedback
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete My Feedback
const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Feedback ID"
      });
    }

    const feedback = await Feedback.findOneAndDelete({
      _id: id,
      attendee: req.user._id
    });

    if (!feedback) {
      return res.status(404).json({
        message: "Feedback not found"
      });
    }

    res.status(200).json({
      message: "Feedback deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// Admin: Get All Feedback
const getAllFeedback = async (req, res) => {
  try {
    const { expoId } = req.query;

    const filter = {};

    if (expoId) {
      if (!mongoose.Types.ObjectId.isValid(expoId)) {
        return res.status(400).json({
          message: "Invalid Expo ID"
        });
      }

      filter.expo = expoId;
    }

    const feedback = await Feedback.find(filter)
      .populate("attendee", "name email")
      .populate("expo", "title venue")
      .sort({ createdAt: -1 });

    const totalFeedback = feedback.length;

    const averageRating = totalFeedback
      ? feedback.reduce((sum, item) => sum + item.rating, 0) / totalFeedback
      : 0;

    res.status(200).json({
      message: "All feedback fetched successfully",
      totalFeedback,
      averageRating: Number(averageRating.toFixed(2)),
      feedback
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Admin: Delete Feedback
const adminDeleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Feedback ID"
      });
    }

    const feedback = await Feedback.findByIdAndDelete(id);

    if (!feedback) {
      return res.status(404).json({
        message: "Feedback not found"
      });
    }

    res.status(200).json({
      message: "Feedback deleted successfully by Admin"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


module.exports = {
  createFeedback,
  getMyFeedback,
  deleteFeedback,
  getAllFeedback,
  adminDeleteFeedback
};
