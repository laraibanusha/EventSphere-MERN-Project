const mongoose = require("mongoose");
const Session = require("../models/Session");
const SessionRegistration = require("../models/SessionRegistration");
const Expo = require("../models/Expo");
const Schedule = require("../models/Schedule");
const Speaker = require("../models/Speaker");

// ======================================
// GET AVAILABLE SESSIONS
// ======================================

const getAvailableSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      status: "scheduled",
      $expr: {
        $lt: ["$registeredCount", "$capacity"]
      }
    })
      .populate("expo", "title venue")
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      message: "Available sessions fetched successfully",
      totalSessions: sessions.length,
      sessions
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// GET ATTENDEE SESSIONS AND WORKSHOPS
// ======================================

const getAttendeeSessions = async (req, res) => {
  try {
    const { expo } = req.query;

    // Validate optional Expo filter
    if (
      expo !== undefined &&
      (
        typeof expo !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(expo)
      )
    ) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    // Only include published Expos
    const expoFilter = {
      status: "published"
    };

    if (expo) {
      expoFilter._id = expo;
    }

    const publishedExpos = await Expo.find(expoFilter)
      .select("_id title venue location startDate endDate")
      .lean();

    if (expo && publishedExpos.length === 0) {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    const expoIds = publishedExpos.map((item) => item._id);

    // Fetch scheduled sessions, including full sessions
    const sessions = await Session.find({
      expo: { $in: expoIds },
      status: "scheduled"
    })
      .populate(
        "expo",
        "title venue location startDate endDate"
      )
      .sort({
        date: 1,
        startTime: 1,
        _id: 1
      })
      .lean();

    const sessionIds = sessions.map(
      (session) => session._id
    );

    const [
      registrations,
      schedules,
      speakers
    ] = await Promise.all([
      // Current attendee's registration status
      SessionRegistration.find({
        attendee: req.user._id,
        session: { $in: sessionIds }
      })
        .select("_id session status")
        .lean(),

      // Schedule information, activity type and location
      Schedule.find({
        expo: { $in: expoIds },
        session: { $in: sessionIds }
      })
        .select(
          "expo session speaker title type location date startTime endTime"
        )
        .populate(
          "speaker",
          "name designation company bio image"
        )
        .sort({
          date: 1,
          startTime: 1,
          _id: 1
        })
        .lean(),

      // Speakers directly assigned to sessions
      Speaker.find({
        expo: { $in: expoIds },
        session: { $in: sessionIds }
      })
        .select(
          "expo session name designation company bio image"
        )
        .sort({ name: 1 })
        .lean()
    ]);

    // Map registrations to their sessions
    const registrationMap = new Map(
      registrations.map((registration) => [
        String(registration.session),
        registration
      ])
    );

    // Group schedules by session
    const scheduleMap = new Map();

    schedules.forEach((schedule) => {
      const sessionId = String(schedule.session);

      if (!scheduleMap.has(sessionId)) {
        scheduleMap.set(sessionId, []);
      }

      scheduleMap.get(sessionId).push(schedule);
    });

    // Group directly assigned speakers by session
    const speakerMap = new Map();

    speakers.forEach((speaker) => {
      const sessionId = String(speaker.session);

      if (!speakerMap.has(sessionId)) {
        speakerMap.set(sessionId, []);
      }

      speakerMap.get(sessionId).push(speaker);
    });

    // Format session information for the attendee frontend
    const attendeeSessions = sessions
      .filter((session) => session.expo)
      .map((session) => {
        const sessionId = String(session._id);
        const sessionExpoId = String(session.expo._id);

        const registration =
          registrationMap.get(sessionId) || null;

        const linkedSchedules = (
          scheduleMap.get(sessionId) || []
        ).filter(
          (schedule) =>
            String(schedule.expo) === sessionExpoId
        );

        const directSpeakers = (
          speakerMap.get(sessionId) || []
        ).filter(
          (speaker) =>
            String(speaker.expo) === sessionExpoId
        );

        // Detect workshops from linked schedule activities
        const workshopSchedule = linkedSchedules.find(
          (schedule) =>
            String(schedule.type).toLowerCase() === "workshop"
        );

        const sessionType = workshopSchedule
          ? "workshop"
          : "session";

        // Avoid duplicate speakers
        const uniqueSpeakers = new Map();

        directSpeakers.forEach((speaker) => {
          uniqueSpeakers.set(
            String(speaker._id),
            {
              _id: speaker._id,
              name: speaker.name,
              designation: speaker.designation || "",
              company: speaker.company || "",
              bio: speaker.bio || "",
              image: speaker.image || ""
            }
          );
        });

        linkedSchedules.forEach((schedule) => {
          if (schedule.speaker?._id) {
            const speaker = schedule.speaker;

            uniqueSpeakers.set(
              String(speaker._id),
              {
                _id: speaker._id,
                name: speaker.name,
                designation: speaker.designation || "",
                company: speaker.company || "",
                bio: speaker.bio || "",
                image: speaker.image || ""
              }
            );
          }
        });

        const sessionSpeakers = Array.from(
          uniqueSpeakers.values()
        );

        // Get session location from linked schedule
        const locationSchedule = linkedSchedules.find(
          (schedule) =>
            typeof schedule.location === "string" &&
            schedule.location.trim()
        );

        const capacity = Number(session.capacity || 0);

        const registeredCount = Number(
          session.registeredCount || 0
        );

        const remainingSeats = Math.max(
          0,
          capacity - registeredCount
        );

        const isFull = remainingSeats === 0;

        const isRegistered =
          registration?.status === "registered";

        const registrationStatus =
          registration?.status || "not-registered";

        return {
          _id: session._id,
          expo: session.expo,
          title: session.title,
          description: session.description,
          type: sessionType,
          date: session.date,
          startTime: session.startTime,
          endTime: session.endTime,

          location: locationSchedule
            ? locationSchedule.location
            : "",

          capacity,
          registeredCount,
          remainingSeats,
          isFull,

          status: session.status,

          isRegistered,
          registrationStatus,

          registrationId:
            registration?._id || null,

          canRegister:
            !isRegistered && !isFull,

          speakers: sessionSpeakers,

          schedules: linkedSchedules.map(
            (schedule) => ({
              _id: schedule._id,
              title: schedule.title,
              type: schedule.type,
              location: schedule.location || "",
              date: schedule.date,
              startTime: schedule.startTime,
              endTime: schedule.endTime,
              speakerId:
                schedule.speaker?._id || null
            })
          )
        };
      });

    // Session summary statistics
    const totalAvailableSessions = attendeeSessions.filter(
      (session) => !session.isFull
    ).length;

    const totalFullSessions = attendeeSessions.filter(
      (session) => session.isFull
    ).length;

    const totalRegisteredSessions = attendeeSessions.filter(
      (session) => session.isRegistered
    ).length;

    const totalWorkshops = attendeeSessions.filter(
      (session) => session.type === "workshop"
    ).length;

    res.status(200).json({
      message: "Attendee sessions fetched successfully",
      totalSessions: attendeeSessions.length,
      totalAvailableSessions,
      totalFullSessions,
      totalRegisteredSessions,
      totalWorkshops,
      sessions: attendeeSessions
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// REGISTER FOR SESSION
// ======================================

const registerForSession = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        message: "Please provide Session ID"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({
        message: "Invalid Session ID"
      });
    }

    const session = await Session.findById(sessionId);

    if (!session) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    if (session.status !== "scheduled") {
      return res.status(400).json({
        message: "This session is not available for registration"
      });
    }

    const existingRegistration = await SessionRegistration.findOne({
      attendee: req.user._id,
      session: sessionId
    });

    if (existingRegistration) {
      if (existingRegistration.status === "registered") {
        return res.status(400).json({
          message: "You are already registered for this session"
        });
      }

      const updatedSession = await Session.findOneAndUpdate(
        {
          _id: sessionId,
          status: "scheduled",
          $expr: {
            $lt: ["$registeredCount", "$capacity"]
          }
        },
        {
          $inc: { registeredCount: 1 }
        },
        { new: true }
      );

      if (!updatedSession) {
        return res.status(400).json({
          message: "Session is full or unavailable"
        });
      }

      const restoredRegistration = await SessionRegistration.findOneAndUpdate(
        {
          _id: existingRegistration._id,
          status: "cancelled"
        },
        {
          $set: { status: "registered" }
        },
        { new: true }
      );

      if (!restoredRegistration) {
        await Session.findByIdAndUpdate(sessionId, {
          $inc: { registeredCount: -1 }
        });

        return res.status(409).json({
          message: "Registration could not be restored. Please try again."
        });
      }

      return res.status(200).json({
        message: "Session registration restored successfully",
        registration: restoredRegistration
      });
    }

    const registration = await SessionRegistration.create({
      attendee: req.user._id,
      session: sessionId
    });

    const updatedSession = await Session.findOneAndUpdate(
      {
        _id: sessionId,
        status: "scheduled",
        $expr: {
          $lt: ["$registeredCount", "$capacity"]
        }
      },
      {
        $inc: { registeredCount: 1 }
      },
      { new: true }
    );

    if (!updatedSession) {
      await SessionRegistration.findByIdAndDelete(registration._id);

      return res.status(400).json({
        message: "Session is full or unavailable"
      });
    }

    res.status(201).json({
      message: "Session registration successful",
      registration
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You are already registered for this session"
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// GET MY SESSION REGISTRATIONS
// ======================================

const getMySessionRegistrations = async (req, res) => {
  try {
    const registrations = await SessionRegistration.find({
      attendee: req.user._id,
      status: "registered"
    })
      .populate({
        path: "session",
        populate: {
          path: "expo",
          select: "title venue"
        }
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Your session registrations fetched successfully",
      totalRegistrations: registrations.length,
      registrations
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// CANCEL SESSION REGISTRATION
// ======================================

const cancelSessionRegistration = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Registration ID"
      });
    }

    const registration = await SessionRegistration.findOneAndUpdate(
      {
        _id: req.params.id,
        attendee: req.user._id,
        status: "registered"
      },
      {
        $set: { status: "cancelled" }
      },
      { new: true }
    );

    if (!registration) {
      return res.status(404).json({
        message: "Active session registration not found"
      });
    }

    await Session.findOneAndUpdate(
      {
        _id: registration.session,
        registeredCount: { $gt: 0 }
      },
      {
        $inc: { registeredCount: -1 }
      }
    );

    res.status(200).json({
      message: "Session registration cancelled successfully",
      registration
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  getAvailableSessions,
  getAttendeeSessions,
  registerForSession,
  getMySessionRegistrations,
  cancelSessionRegistration
};