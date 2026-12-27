
const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Expo",
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    building: {
      type: String,
      required: true,
      trim: true
    },
    floor: {
      type: String,
      required: true,
      trim: true
    },
    capacity: {
      type: Number,
      required: true,
      min: 1
    },
    type: {
      type: String,
      enum: [
        "exhibition-hall",
        "conference-room",
        "meeting-room",
        "workshop-area",
        "food-court",
        "other"
      ],
      default: "other"
    }
  },
  {
    timestamps: true
  }
);

const Location = mongoose.model("Location", locationSchema);

module.exports = Location;
