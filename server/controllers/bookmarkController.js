const mongoose = require("mongoose");

const Bookmark = require("../models/Bookmark");
const Expo = require("../models/Expo");
const Session = require("../models/Session");
const SessionBookmark = require("../models/SessionBookmark");

// ======================================
// EXPO BOOKMARKS
// ======================================

// Add Expo Bookmark
const addBookmark = async (req, res) => {
  try {
    const { expoId } = req.body;
    const attendeeId = req.user._id;

    if (!expoId || !mongoose.Types.ObjectId.isValid(expoId)) {
      return res.status(400).json({
        message: "Valid Expo ID is required"
      });
    }

    const expo = await Expo.findById(expoId);

    if (!expo || expo.status !== "published") {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    const existingBookmark = await Bookmark.findOne({
      attendee: attendeeId,
      expo: expoId
    });

    if (existingBookmark) {
      return res.status(400).json({
        message: "Expo is already bookmarked"
      });
    }

    const bookmark = await Bookmark.create({
      attendee: attendeeId,
      expo: expoId
    });

    res.status(201).json({
      message: "Expo bookmarked successfully",
      bookmark
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Expo is already bookmarked"
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Expo Bookmarks
const getMyBookmarks = async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({
      attendee: req.user._id
    })
      .populate(
        "expo",
        "title description venue location startDate endDate status"
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Bookmarks fetched successfully",
      totalBookmarks: bookmarks.length,
      bookmarks
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Remove Expo Bookmark
const removeBookmark = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Bookmark ID"
      });
    }

    const bookmark = await Bookmark.findOneAndDelete({
      _id: id,
      attendee: req.user._id
    });

    if (!bookmark) {
      return res.status(404).json({
        message: "Bookmark not found"
      });
    }

    res.status(200).json({
      message: "Bookmark removed successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// SESSION & WORKSHOP BOOKMARKS
// ======================================

// Add Session Bookmark
const addSessionBookmark = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const attendeeId = req.user._id;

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
        message: "Only scheduled sessions can be bookmarked"
      });
    }

    const existingBookmark = await SessionBookmark.findOne({
      attendee: attendeeId,
      session: sessionId
    });

    if (existingBookmark) {
      return res.status(400).json({
        message: "Session is already bookmarked"
      });
    }

    const bookmark = await SessionBookmark.create({
      attendee: attendeeId,
      session: sessionId
    });

    res.status(201).json({
      message: "Session bookmarked successfully",
      bookmark
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Session is already bookmarked"
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// Get My Session Bookmarks
const getMySessionBookmarks = async (req, res) => {
  try {
    const bookmarks = await SessionBookmark.find({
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
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Session bookmarks fetched successfully",
      totalBookmarks: bookmarks.length,
      bookmarks
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Remove Session Bookmark
const removeSessionBookmark = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Session Bookmark ID"
      });
    }

    const bookmark = await SessionBookmark.findOneAndDelete({
      _id: id,
      attendee: req.user._id
    });

    if (!bookmark) {
      return res.status(404).json({
        message: "Session bookmark not found"
      });
    }

    res.status(200).json({
      message: "Session bookmark removed successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  addBookmark,
  getMyBookmarks,
  removeBookmark,
  addSessionBookmark,
  getMySessionBookmarks,
  removeSessionBookmark
};