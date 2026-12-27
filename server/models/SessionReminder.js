const mongoose = require("mongoose");

const sessionReminderSchema = new mongoose.Schema(
  {
    attendee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: true
    },

    reminderDate: {
      type: Date,
      required: true
    },

    message: {
      type: String,
      default: "Your session is coming soon.",
      trim: true,
      maxlength: 500
    },

    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active"
    }
  },
  {
    timestamps: true
  }
);

sessionReminderSchema.index({
  attendee: 1,
  reminderDate: 1
});

const SessionReminder = mongoose.model(
  "SessionReminder",
  sessionReminderSchema
);

module.exports = SessionReminder;