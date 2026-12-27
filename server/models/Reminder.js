const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    attendee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Expo",
      required: true
    },

    reminderDate: {
      type: Date,
      required: true
    },

    message: {
      type: String,
      default: "Your expo is coming soon.",
      trim: true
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

const Reminder = mongoose.model("Reminder", reminderSchema);

module.exports = Reminder;