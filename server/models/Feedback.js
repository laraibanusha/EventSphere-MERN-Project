const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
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
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1000
    }
  },
  { timestamps: true }
);

feedbackSchema.index(
  { attendee: 1, expo: 1 },
  { unique: true }
);

const Feedback = mongoose.model("Feedback", feedbackSchema);
feedbackSchema.set("autoIndex", true);

module.exports = Feedback;
