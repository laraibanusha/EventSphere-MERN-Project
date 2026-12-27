
const mongoose = require("mongoose");
const Schedule = require("../models/Schedule");
const Expo = require("../models/Expo");
const Session = require("../models/Session");
const Speaker = require("../models/Speaker");

// Create Schedule (Admin)
const createSchedule = async (req, res) => {
  try {
    const {
      expo,
      session,
      speaker,
      title,
      description,
      type,
      date,
      startTime,
      endTime,
      location
    } = req.body;

    if (!expo || !title || !date || !startTime || !endTime || !location) {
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

    const scheduleDate = new Date(date);

    if (Number.isNaN(scheduleDate.getTime())) {
      return res.status(400).json({
        message: "Invalid schedule date"
      });
    }

    if (
      scheduleDate < new Date(expoExists.startDate) ||
      scheduleDate > new Date(expoExists.endDate)
    ) {
      return res.status(400).json({
        message: "Schedule date must be within Expo dates"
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

    if (speaker) {
      if (!mongoose.Types.ObjectId.isValid(speaker)) {
        return res.status(400).json({
          message: "Invalid Speaker ID"
        });
      }

      const speakerExists = await Speaker.findOne({
        _id: speaker,
        expo
      });

      if (!speakerExists) {
        return res.status(404).json({
          message: "Speaker not found in this Expo"
        });
      }
    }

    if (startTime >= endTime) {
      return res.status(400).json({
        message: "End time must be later than start time"
      });
    }

    const schedule = await Schedule.create({
      expo,
      session: session || null,
      speaker: speaker || null,
      title,
      description,
      type,
      date: scheduleDate,
      startTime,
      endTime,
      location
    });

    res.status(201).json({
      message: "Schedule created successfully",
      schedule
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Schedules (Admin)
const getAllSchedules = async (req, res) => {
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

    const schedules = await Schedule.find(filter)
      .populate("expo", "title venue")
      .populate("session", "title date startTime endTime")
      .populate("speaker", "name designation company")
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      message: "Schedules fetched successfully",
      totalSchedules: schedules.length,
      schedules
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get Published Expos (Attendee)
const getPublishedExpos = async (req, res) => {
  try {
    const expos = await Expo.find({
      status: "published"
    })
      .select("title description venue location startDate endDate registrationDeadline status")
      .sort({ startDate: 1 });

    res.status(200).json({
      message: "Published Expos fetched successfully",
      totalExpos: expos.length,
      expos
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get Selected Expo Schedule (Attendee)
const getAttendeeSchedules = async (req, res) => {
  try {
    const { expo } = req.query;

    if (!expo) {
      return res.status(400).json({
        message: "Please provide an Expo ID"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(expo)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expoExists = await Expo.findOne({
      _id: expo,
      status: "published"
    }).select(
      "title description venue location startDate endDate status"
    );

    if (!expoExists) {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    const schedules = await Schedule.find({
      expo: expoExists._id
    })
      .populate("session", "title description date startTime endTime")
      .populate("speaker", "name designation company")
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      message: "Expo schedule fetched successfully",
      expo: expoExists,
      totalSchedules: schedules.length,
      schedules
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Schedule (Admin)
const updateSchedule = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Schedule ID"
      });
    }

    const schedule = await Schedule.findById(req.params.id);

    if (!schedule) {
      return res.status(404).json({
        message: "Schedule not found"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "type",
      "date",
      "startTime",
      "endTime",
      "location",
      "session",
      "speaker"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        schedule[field] = req.body[field];
      }
    });

    if (req.body.date !== undefined) {
      const scheduleDate = new Date(req.body.date);

      if (Number.isNaN(scheduleDate.getTime())) {
        return res.status(400).json({
          message: "Invalid schedule date"
        });
      }

      const expo = await Expo.findById(schedule.expo);

      if (
        scheduleDate < new Date(expo.startDate) ||
        scheduleDate > new Date(expo.endDate)
      ) {
        return res.status(400).json({
          message: "Schedule date must be within Expo dates"
        });
      }

      schedule.date = scheduleDate;
    }

    if (
      req.body.session !== undefined &&
      req.body.session !== null &&
      req.body.session !== ""
    ) {
      if (!mongoose.Types.ObjectId.isValid(req.body.session)) {
        return res.status(400).json({
          message: "Invalid Session ID"
        });
      }

      const sessionExists = await Session.findOne({
        _id: req.body.session,
        expo: schedule.expo
      });

      if (!sessionExists) {
        return res.status(404).json({
          message: "Session not found in this Expo"
        });
      }
    } else if (
      req.body.session === null ||
      req.body.session === ""
    ) {
      schedule.session = null;
    }

    if (
      req.body.speaker !== undefined &&
      req.body.speaker !== null &&
      req.body.speaker !== ""
    ) {
      if (!mongoose.Types.ObjectId.isValid(req.body.speaker)) {
        return res.status(400).json({
          message: "Invalid Speaker ID"
        });
      }

      const speakerExists = await Speaker.findOne({
        _id: req.body.speaker,
        expo: schedule.expo
      });

      if (!speakerExists) {
        return res.status(404).json({
          message: "Speaker not found in this Expo"
        });
      }
    } else if (
      req.body.speaker === null ||
      req.body.speaker === ""
    ) {
      schedule.speaker = null;
    }

    if (schedule.startTime >= schedule.endTime) {
      return res.status(400).json({
        message: "End time must be later than start time"
      });
    }

    await schedule.save();

    res.status(200).json({
      message: "Schedule updated successfully",
      schedule
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Schedule (Admin)
const deleteSchedule = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Schedule ID"
      });
    }

    const schedule = await Schedule.findByIdAndDelete(req.params.id);

    if (!schedule) {
      return res.status(404).json({
        message: "Schedule not found"
      });
    }

    res.status(200).json({
      message: "Schedule deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createSchedule,
  getAllSchedules,
  getPublishedExpos,
  getAttendeeSchedules,
  updateSchedule,
  deleteSchedule
};
