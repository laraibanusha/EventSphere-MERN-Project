const mongoose = require("mongoose");

const expoRegistrationSchema = new mongoose.Schema(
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

    status: {
      type: String,
      enum: ["registered", "cancelled"],
      default: "registered"
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate registrations for the same Expo
expoRegistrationSchema.index(
  { attendee: 1, expo: 1 },
  { unique: true }
);

const ExpoRegistration = mongoose.model(
  "ExpoRegistration",
  expoRegistrationSchema
);

module.exports = ExpoRegistration;