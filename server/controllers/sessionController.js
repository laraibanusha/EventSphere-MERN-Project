
const mongoose = require("mongoose");
const Session = require("../models/Session");
const Expo = require("../models/Expo");

// Create Session
const createSession = async (req, res) => {
  try {
    const {
      expo,
      title,
      description,
      date,
      startTime,
      endTime,
      capacity
    } = req.body;

    if (
      !expo ||
      !title ||
      !description ||
      !date ||
      !startTime ||
      !endTime ||
      capacity === undefined
    ) {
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

    const sessionDate = new Date(date);

    if (Number.isNaN(sessionDate.getTime())) {
      return res.status(400).json({
        message: "Invalid session date"
      });
    }

    if (
      sessionDate < new Date(expoExists.startDate) ||
      sessionDate > new Date(expoExists.endDate)
    ) {
      return res.status(400).json({
        message: "Session date must be within the Expo dates"
      });
    }

    const session = await Session.create({
      expo,
      title,
      description,
      date,
      startTime,
      endTime,
      capacity
    });

    res.status(201).json({
      message: "Session created successfully",
      session
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Sessions
const getAllSessions = async (req, res) => {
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

    const sessions = await Session.find(filter)
      .populate("expo", "title venue")
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      message: "Sessions fetched successfully",
      totalSessions: sessions.length,
      sessions
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Session
const updateSession = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Session ID"
      });
    }

    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    // Determine the Expo to which this session should belong
    const targetExpoId = req.body.expo || session.expo;

    if (!mongoose.Types.ObjectId.isValid(targetExpoId)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expoExists = await Expo.findById(targetExpoId);

    if (!expoExists) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    // Validate the session date against the selected Expo dates
    const targetDate =
      req.body.date !== undefined
        ? new Date(req.body.date)
        : new Date(session.date);

    if (Number.isNaN(targetDate.getTime())) {
      return res.status(400).json({
        message: "Invalid session date"
      });
    }

    if (
      targetDate < new Date(expoExists.startDate) ||
      targetDate > new Date(expoExists.endDate)
    ) {
      return res.status(400).json({
        message: "Session date must be within the Expo dates"
      });
    }

    // Prevent capacity from becoming lower than existing registrations
    if (
      req.body.capacity !== undefined &&
      Number(req.body.capacity) < session.registeredCount
    ) {
      return res.status(400).json({
        message: `Capacity cannot be less than registered attendees (${session.registeredCount})`
      });
    }

    // Update Expo reference
    if (req.body.expo !== undefined) {
      session.expo = targetExpoId;
    }

    // Update only allowed fields
    const allowedFields = [
      "title",
      "description",
      "date",
      "startTime",
      "endTime",
      "capacity",
      "status"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        session[field] = req.body[field];
      }
    });

    await session.save();

    res.status(200).json({
      message: "Session updated successfully",
      session
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Session
const deleteSession = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Session ID"
      });
    }

    const session = await Session.findByIdAndDelete(req.params.id);

    if (!session) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    res.status(200).json({
      message: "Session deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createSession,
  getAllSessions,
  updateSession,
  deleteSession
};
