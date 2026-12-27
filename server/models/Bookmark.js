const mongoose = require("mongoose");

const bookmarkSchema = new mongoose.Schema(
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
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate bookmarks
bookmarkSchema.index(
  { attendee: 1, expo: 1 },
  { unique: true }
);

const Bookmark = mongoose.model("Bookmark", bookmarkSchema);

module.exports = Bookmark;