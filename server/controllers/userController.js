
const User = require("../models/User");

// Get all registered attendees (Admin only)
const getAllAttendees = async (req, res) => {
  try {
    const attendees = await User.find({ role: "attendee" })
      .select("name email role createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "All attendees fetched successfully",
      totalAttendees: attendees.length,
      attendees
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch attendees",
      error: error.message
    });
  }
};

module.exports = {
  getAllAttendees
};
