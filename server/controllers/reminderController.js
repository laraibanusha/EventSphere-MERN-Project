const mongoose = require("mongoose");

const Reminder = require("../models/Reminder");
const Expo = require("../models/Expo");
const Session = require("../models/Session");
const SessionReminder = require("../models/SessionReminder");

// ======================================
// EXPO REMINDERS
// ======================================

// Create Expo Reminder
const createReminder = async (req, res) => {
  try {
    const { expoId, reminderDate, message } = req.body;

    if (!expoId || !mongoose.Types.ObjectId.isValid(expoId)) {
      return res.status(400).json({
        message: "Valid Expo ID is required"
      });
    }

    if (!reminderDate || isNaN(Date.parse(reminderDate))) {
      return res.status(400).json({
        message: "Valid reminder date is required"
      });
    }

    const expo = await Expo.findById(expoId);

    if (!expo || expo.status !== "published") {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    const date = new Date(reminderDate);

    if (date <= new Date()) {
      return res.status(400).json({
        message: "Reminder date must be in the future"
      });
    }

    if (date >= new Date(expo.startDate)) {
      return res.status(400).json({
        message: "Reminder must be scheduled before the Expo starts"
      });
    }

    const reminder = await Reminder.create({
      attendee: req.user._id,
      expo: expoId,
      reminderDate: date,
      message
    });

    res.status(201).json({
      message: "Reminder created successfully",
      reminder
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Expo Reminders
const getMyReminders = async (req, res) => {
  try {
    const reminders = await Reminder.find({
      attendee: req.user._id
    })
      .populate("expo", "title venue startDate endDate status")
      .sort({ reminderDate: 1 });

    res.status(200).json({
      message: "Reminders fetched successfully",
      totalReminders: reminders.length,
      reminders
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Expo Reminder
const updateReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reminderDate, message, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Reminder ID"
      });
    }

    const reminder = await Reminder.findOne({
      _id: id,
      attendee: req.user._id
    }).populate("expo");

    if (!reminder) {
      return res.status(404).json({
        message: "Reminder not found"
      });
    }

    if (reminder.status !== "active") {
      return res.status(400).json({
        message: "Only active reminders can be updated"
      });
    }

    if (reminderDate !== undefined) {
      const date = new Date(reminderDate);

      if (isNaN(date.getTime()) || date <= new Date()) {
        return res.status(400).json({
          message: "Reminder date must be in the future"
        });
      }

      if (date >= new Date(reminder.expo.startDate)) {
        return res.status(400).json({
          message: "Reminder must be scheduled before the Expo starts"
        });
      }

      reminder.reminderDate = date;
    }

    if (message !== undefined) {
      reminder.message = message;
    }

    if (status !== undefined) {
      if (!["active", "completed", "cancelled"].includes(status)) {
        return res.status(400).json({
          message: "Invalid reminder status"
        });
      }

      reminder.status = status;
    }

    await reminder.save();

    res.status(200).json({
      message: "Reminder updated successfully",
      reminder
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Expo Reminder
const deleteReminder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Reminder ID"
      });
    }

    const reminder = await Reminder.findOneAndDelete({
      _id: id,
      attendee: req.user._id
    });

    if (!reminder) {
      return res.status(404).json({
        message: "Reminder not found"
      });
    }

    res.status(200).json({
      message: "Reminder deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// SESSION REMINDER HELPERS
// ======================================

// Convert Session Date and Start Time into
// an actual Date using Pakistan Standard Time
const getSessionStartDate = (session) => {
  if (!session || !session.date || !session.startTime) {
    return null;
  }

  const sessionDate = new Date(session.date);

  if (Number.isNaN(sessionDate.getTime())) {
    return null;
  }

  const time = String(session.startTime).trim();

  const match = time.match(
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)?$/i
  );

  if (!match) {
    return null;
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();

  // Handle 12-hour time format
  if (period) {
    if (hours < 1 || hours > 12) {
      return null;
    }

    if (period === "AM" && hours === 12) {
      hours = 0;
    }

    if (period === "PM" && hours !== 12) {
      hours += 12;
    }
  } else {
    // Handle 24-hour time format
    if (hours < 0 || hours > 23) {
      return null;
    }
  }

  const datePart = sessionDate.toISOString().slice(0, 10);

  const hourPart = String(hours).padStart(2, "0");
  const minutePart = String(minutes).padStart(2, "0");

  const startDate = new Date(
    `${datePart}T${hourPart}:${minutePart}:00+05:00`
  );

  if (Number.isNaN(startDate.getTime())) {
    return null;
  }

  return startDate;
};

// Validate Session Reminder Date
const validateSessionReminderDate = (
  reminderDate,
  session
) => {
  if (
    typeof reminderDate !== "string" ||
    !reminderDate.trim() ||
    Number.isNaN(Date.parse(reminderDate))
  ) {
    return {
      error: "Valid reminder date is required"
    };
  }

  const date = new Date(reminderDate);

  if (date <= new Date()) {
    return {
      error: "Reminder date must be in the future"
    };
  }

  const sessionStartDate = getSessionStartDate(session);

  if (!sessionStartDate) {
    return {
      error: "Session start date or time is invalid"
    };
  }

  if (date >= sessionStartDate) {
    return {
      error: "Reminder must be scheduled before the Session starts"
    };
  }

  return { date };
};

// Validate Optional Reminder Message
const validateSessionReminderMessage = (message) => {
  if (message === undefined) {
    return null;
  }

  if (typeof message !== "string") {
    return "Reminder message must be text";
  }

  if (message.trim().length > 500) {
    return "Reminder message cannot exceed 500 characters";
  }

  return null;
};

// ======================================
// SESSION & WORKSHOP REMINDERS
// ======================================

// Create Session Reminder
const createSessionReminder = async (req, res) => {
  try {
    const {
      sessionId,
      reminderDate,
      message
    } = req.body;

    if (
      !sessionId ||
      !mongoose.Types.ObjectId.isValid(sessionId)
    ) {
      return res.status(400).json({
        message: "Valid Session ID is required"
      });
    }

    const session = await Session.findById(sessionId)
      .populate("expo", "title status");

    if (!session) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    if (
      !session.expo ||
      session.expo.status !== "published"
    ) {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    if (session.status !== "scheduled") {
      return res.status(400).json({
        message: "Reminders can only be created for scheduled sessions"
      });
    }

    const validation = validateSessionReminderDate(
      reminderDate,
      session
    );

    if (validation.error) {
      return res.status(400).json({
        message: validation.error
      });
    }

    const messageError =
      validateSessionReminderMessage(message);

    if (messageError) {
      return res.status(400).json({
        message: messageError
      });
    }

    const reminder = await SessionReminder.create({
      attendee: req.user._id,
      session: sessionId,
      reminderDate: validation.date,
      message:
        typeof message === "string"
          ? message.trim() || "Your session is coming soon."
          : undefined
    });

    res.status(201).json({
      message: "Session reminder created successfully",
      reminder
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Session Reminders
const getMySessionReminders = async (req, res) => {
  try {
    const reminders = await SessionReminder.find({
      attendee: req.user._id
    })
      .populate({
        path: "session",
        select: [
          "expo",
          "title",
          "description",
          "date",
          "startTime",
          "endTime",
          "capacity",
          "registeredCount",
          "status",
          "type",
          "location"
        ].join(" "),
        populate: {
          path: "expo",
          select: "title venue location startDate endDate status"
        }
      })
      .sort({ reminderDate: 1 });

    res.status(200).json({
      message: "Session reminders fetched successfully",
      totalReminders: reminders.length,
      reminders
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Session Reminder
const updateSessionReminder = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      reminderDate,
      message,
      status
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Session Reminder ID"
      });
    }

    const reminder = await SessionReminder.findOne({
      _id: id,
      attendee: req.user._id
    });

    if (!reminder) {
      return res.status(404).json({
        message: "Session reminder not found"
      });
    }

    if (reminder.status !== "active") {
      return res.status(400).json({
        message: "Only active reminders can be updated"
      });
    }

    // Update reminder date
    if (reminderDate !== undefined) {
      const session = await Session.findById(
        reminder.session
      ).populate("expo", "title status");

      if (!session) {
        return res.status(404).json({
          message: "Session not found"
        });
      }

      if (
        !session.expo ||
        session.expo.status !== "published"
      ) {
        return res.status(404).json({
          message: "Published Expo not found"
        });
      }

      if (session.status !== "scheduled") {
        return res.status(400).json({
          message: "This session is no longer scheduled"
        });
      }

      const validation = validateSessionReminderDate(
        reminderDate,
        session
      );

      if (validation.error) {
        return res.status(400).json({
          message: validation.error
        });
      }

      reminder.reminderDate = validation.date;
    }

    // Update reminder message
    if (message !== undefined) {
      const messageError =
        validateSessionReminderMessage(message);

      if (messageError) {
        return res.status(400).json({
          message: messageError
        });
      }

      reminder.message =
        message.trim() || "Your session is coming soon.";
    }

    // Update reminder status
    if (status !== undefined) {
      const allowedStatuses = [
        "active",
        "completed",
        "cancelled"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid reminder status"
        });
      }

      reminder.status = status;
    }

    await reminder.save();

    res.status(200).json({
      message: "Session reminder updated successfully",
      reminder
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Session Reminder
const deleteSessionReminder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Session Reminder ID"
      });
    }

    const reminder = await SessionReminder.findOneAndDelete({
      _id: id,
      attendee: req.user._id
    });

    if (!reminder) {
      return res.status(404).json({
        message: "Session reminder not found"
      });
    }

    res.status(200).json({
      message: "Session reminder deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createReminder,
  getMyReminders,
  updateReminder,
  deleteReminder,
  createSessionReminder,
  getMySessionReminders,
  updateSessionReminder,
  deleteSessionReminder
};