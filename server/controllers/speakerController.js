
const mongoose = require("mongoose");
const Speaker = require("../models/Speaker");
const Expo = require("../models/Expo");
const Session = require("../models/Session");

// Create Speaker
const createSpeaker = async (req, res) => {
  try {
    const {
      expo,
      session,
      name,
      designation,
      company,
      bio,
      email,
      image
    } = req.body;

    if (!expo || !name || !designation || !bio) {
      return res.status(400).json({
        message: "Please provide all required fields"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(expo)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expoExists = await Expo.findById(expo);

    if (!expoExists) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    if (session) {
      if (!mongoose.Types.ObjectId.isValid(session)) {
        return res.status(400).json({
          message: "Invalid Session ID"
        });
      }

      const sessionExists = await Session.findOne({
        _id: session,
        expo
      });

      if (!sessionExists) {
        return res.status(404).json({
          message: "Session not found in this Expo"
        });
      }
    }

    const speaker = await Speaker.create({
      expo,
      session: session || null,
      name,
      designation,
      company,
      bio,
      email,
      image
    });

    res.status(201).json({
      message: "Speaker created successfully",
      speaker
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Speakers
const getAllSpeakers = async (req, res) => {
  try {
    const filter = {};

    if (req.query.expo) {
      if (!mongoose.Types.ObjectId.isValid(req.query.expo)) {
        return res.status(400).json({
          message: "Invalid Expo ID"
        });
      }

      filter.expo = req.query.expo;
    }

    const speakers = await Speaker.find(filter)
      .populate("expo", "title venue")
      .populate("session", "title date startTime endTime")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Speakers fetched successfully",
      totalSpeakers: speakers.length,
      speakers
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Speaker
const updateSpeaker = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Speaker ID"
      });
    }

    const speaker = await Speaker.findById(req.params.id);

    if (!speaker) {
      return res.status(404).json({
        message: "Speaker not found"
      });
    }

    const allowedFields = [
      "name",
      "designation",
      "company",
      "bio",
      "email",
      "image",
      "session"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        speaker[field] = req.body[field];
      }
    });

    if (req.body.session !== undefined && req.body.session !== null && req.body.session !== "") {
      if (!mongoose.Types.ObjectId.isValid(req.body.session)) {
        return res.status(400).json({
          message: "Invalid Session ID"
        });
      }

      const sessionExists = await Session.findOne({
        _id: req.body.session,
        expo: speaker.expo
      });

      if (!sessionExists) {
        return res.status(404).json({
          message: "Session not found in this Expo"
        });
      }
    } else if (req.body.session === null || req.body.session === "") {
      speaker.session = null;
    }

    await speaker.save();

    res.status(200).json({
      message: "Speaker updated successfully",
      speaker
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Speaker
const deleteSpeaker = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Speaker ID"
      });
    }

    const speaker = await Speaker.findByIdAndDelete(req.params.id);

    if (!speaker) {
      return res.status(404).json({
        message: "Speaker not found"
      });
    }

    res.status(200).json({
      message: "Speaker deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createSpeaker,
  getAllSpeakers,
  updateSpeaker,
  deleteSpeaker
};
