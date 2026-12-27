const mongoose = require("mongoose");

const sessionBookmarkSchema = new mongoose.Schema(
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
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate session bookmarks
sessionBookmarkSchema.index(
  { attendee: 1, session: 1 },
  { unique: true }
);

const SessionBookmark = mongoose.model(
  "SessionBookmark",
  sessionBookmarkSchema
);

module.exports = SessionBookmark;