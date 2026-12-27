const mongoose = require("mongoose");

const Expo = require("../models/Expo");
const ExpoRegistration = require("../models/ExpoRegistration");

// Get Published Expos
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

// Register for an Expo
const registerForExpo = async (req, res) => {
  try {
    const { expoId } = req.body;

    if (!expoId) {
      return res.status(400).json({
        message: "Expo ID is required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(expoId)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expo = await Expo.findById(expoId);

    if (!expo) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    if (expo.status !== "published") {
      return res.status(400).json({
        message: "This expo is not open for registration"
      });
    }

    // Check registration deadline for new and restored registrations
    if (
      expo.registrationDeadline &&
      new Date() > new Date(expo.registrationDeadline)
    ) {
      return res.status(400).json({
        message: "Expo registration deadline has passed"
      });
    }

    const existingRegistration = await ExpoRegistration.findOne({
      attendee: req.user._id,
      expo: expoId
    });

    if (existingRegistration) {
      if (existingRegistration.status === "registered") {
        return res.status(400).json({
          message: "You are already registered for this expo"
        });
      }

      existingRegistration.status = "registered";
      await existingRegistration.save();

      return res.status(200).json({
        message: "Expo registration restored successfully",
        registration: existingRegistration
      });
    }

    const registration = await ExpoRegistration.create({
      attendee: req.user._id,
      expo: expoId
    });

    res.status(201).json({
      message: "Expo registration successful",
      registration
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You are already registered for this expo"
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Registered Expos
const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await ExpoRegistration.find({
      attendee: req.user._id,
      status: "registered"
    })
      .populate("expo")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Your expo registrations fetched successfully",
      totalRegistrations: registrations.length,
      registrations
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Cancel Expo Registration
const cancelRegistration = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Registration ID"
      });
    }

    const registration = await ExpoRegistration.findOne({
      _id: id,
      attendee: req.user._id,
      status: "registered"
    });

    if (!registration) {
      return res.status(404).json({
        message: "Active registration not found"
      });
    }

    registration.status = "cancelled";
    await registration.save();

    res.status(200).json({
      message: "Expo registration cancelled successfully",
      registration
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  getPublishedExpos,
  registerForExpo,
  getMyRegistrations,
  cancelRegistration
};
