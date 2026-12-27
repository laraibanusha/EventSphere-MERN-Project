
const User = require("../models/User");
const Expo = require("../models/Expo");
const Booth = require("../models/Booth");
const ExhibitorProfile = require("../models/ExhibitorProfile");
const ExpoRegistration = require("../models/ExpoRegistration");
const Session = require("../models/Session");
const SessionRegistration = require("../models/SessionRegistration");
const Feedback = require("../models/Feedback");
const SupportTicket = require("../models/SupportTicket");

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalAttendees,
      totalExhibitorUsers,
      totalExhibitorProfiles,

      totalExpos,
      publishedExpos,
      draftExpos,
      cancelledExpos,
      completedExpos,

      totalBooths,
      availableBooths,
      reservedBooths,
      bookedBooths,

      totalExpoRegistrations,
      activeExpoRegistrations,

      totalSessions,
      totalSessionRegistrations,

      totalFeedback,
      feedbackStats,

      totalSupportTickets,
      pendingTickets,
      inProgressTickets,
      resolvedTickets,
      rejectedTickets,

      recentExpos,
      recentRegistrations,
      recentSessionRegistrations,
      recentFeedback,
      recentSupportTickets
    ] = await Promise.all([

      User.countDocuments(),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ role: "attendee" }),
      User.countDocuments({ role: "exhibitor" }),
      ExhibitorProfile.countDocuments(),

      Expo.countDocuments(),
      Expo.countDocuments({ status: "published" }),
      Expo.countDocuments({ status: "draft" }),
      Expo.countDocuments({ status: "cancelled" }),
      Expo.countDocuments({ status: "completed" }),

      Booth.countDocuments(),
      Booth.countDocuments({ status: "available" }),
      Booth.countDocuments({ status: "reserved" }),
      Booth.countDocuments({ status: "booked" }),

      ExpoRegistration.countDocuments(),
      ExpoRegistration.countDocuments({ status: "registered" }),

      Session.countDocuments(),
      SessionRegistration.countDocuments({
        status: "registered"
      }),

      Feedback.countDocuments(),
      Feedback.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" }
          }
        }
      ]),

      SupportTicket.countDocuments(),
      SupportTicket.countDocuments({ status: "pending" }),
      SupportTicket.countDocuments({ status: "in-progress" }),
      SupportTicket.countDocuments({ status: "resolved" }),
      SupportTicket.countDocuments({ status: "rejected" }),

      Expo.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select("title createdAt"),

      ExpoRegistration.find()
        .populate("attendee", "name")
        .populate("expo", "title")
        .sort({ createdAt: -1 })
        .limit(5),

      SessionRegistration.find()
        .populate("attendee", "name")
        .populate("session", "title")
        .sort({ createdAt: -1 })
        .limit(5),

      Feedback.find()
        .populate("attendee", "name")
        .populate("expo", "title")
        .sort({ createdAt: -1 })
        .limit(5),

      SupportTicket.find()
        .populate("user", "name role")
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    const averageRating = feedbackStats.length
      ? Number(feedbackStats[0].averageRating.toFixed(2))
      : 0;

    const recentActivities = [
      ...recentExpos.map((item) => ({
        type: "expo",
        description: `New expo created: ${item.title}`,
        createdAt: item.createdAt
      })),

      ...recentRegistrations.map((item) => ({
        type: "expo-registration",
        description: `${item.attendee?.name || "User"} registered for ${item.expo?.title || "an expo"}`,
        createdAt: item.createdAt
      })),

      ...recentSessionRegistrations.map((item) => ({
        type: "session-registration",
        description: `${item.attendee?.name || "User"} registered for ${item.session?.title || "a session"}`,
        createdAt: item.createdAt
      })),

      ...recentFeedback.map((item) => ({
        type: "feedback",
        description: `${item.attendee?.name || "User"} submitted feedback for ${item.expo?.title || "an expo"}`,
        createdAt: item.createdAt
      })),

      ...recentSupportTickets.map((item) => ({
        type: "support-ticket",
        description: `${item.user?.name || "User"} submitted a support ticket: ${item.subject}`,
        createdAt: item.createdAt
      }))
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    res.status(200).json({
      message: "Dashboard statistics fetched successfully",

      users: {
        total: totalUsers,
        admins: totalAdmins,
        attendees: totalAttendees,
        exhibitors: totalExhibitorUsers,
        exhibitorProfiles: totalExhibitorProfiles
      },

      expos: {
        total: totalExpos,
        published: publishedExpos,
        draft: draftExpos,
        cancelled: cancelledExpos,
        completed: completedExpos
      },

      booths: {
        total: totalBooths,
        available: availableBooths,
        reserved: reservedBooths,
        booked: bookedBooths
      },

      expoRegistrations: {
        total: totalExpoRegistrations,
        active: activeExpoRegistrations
      },

      sessions: {
        total: totalSessions,
        activeRegistrations: totalSessionRegistrations
      },

      feedback: {
        total: totalFeedback,
        averageRating
      },

      supportTickets: {
        total: totalSupportTickets,
        pending: pendingTickets,
        inProgress: inProgressTickets,
        resolved: resolvedTickets,
        rejected: rejectedTickets
      },

      recentActivities
    });

  } catch (error) {
    console.error("Dashboard Analytics Error:", error);

    res.status(500).json({
      message: "Failed to fetch dashboard statistics",
      error: error.message
    });
  }
};

const getAllExpoRegistrations = async (req, res) => {
  try {
    const registrations = await ExpoRegistration.find()
      .populate("attendee", "name email")
      .populate("expo", "title startDate endDate")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Expo registrations fetched successfully",
      total: registrations.length,
      registrations
    });
  } catch (error) {
    console.error("Admin Registrations Error:", error);

    res.status(500).json({
      message: "Failed to fetch expo registrations",
      error: error.message
    });
  }
};

module.exports = {
  getDashboardStats,
  getAllExpoRegistrations
};

