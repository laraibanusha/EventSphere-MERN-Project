
const mongoose = require("mongoose");

const speakerSchema = new mongoose.Schema(
  {
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Expo",
      required: true
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      default: null
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    designation: {
      type: String,
      required: true,
      trim: true
    },
    company: {
      type: String,
      default: "",
      trim: true
    },
    bio: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: ""
    },
    image: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Speaker = mongoose.model("Speaker", speakerSchema);

module.exports = Speaker;
