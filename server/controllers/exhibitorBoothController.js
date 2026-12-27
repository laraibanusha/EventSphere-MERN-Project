
const mongoose = require("mongoose");

const Booth = require("../models/Booth");
const Expo = require("../models/Expo");
const ExhibitorApplication = require(
  "../models/ExhibitorApplication"
);

// ======================================
// GET AVAILABLE BOOTHS
// ======================================

const getAvailableBooths = async (req, res) => {
  try {
    const filter = {
      status: "available"
    };

    if (req.query.expo) {
      if (!mongoose.Types.ObjectId.isValid(req.query.expo)) {
        return res.status(400).json({
          message: "Invalid Expo ID"
        });
      }

      filter.expo = req.query.expo;
    }

    const booths = await Booth.find(filter)
      .populate("expo", "title venue location startDate endDate")
      .sort({ boothNumber: 1 });

    res.status(200).json({
      message: "Available booths fetched successfully",
      totalBooths: booths.length,
      booths
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// GET INTERACTIVE BOOTH FLOOR PLAN
// ======================================

const getBoothFloorPlan = async (req, res) => {
  try {
    const { expo } = req.query;

    if (!expo) {
      return res.status(400).json({
        message: "Expo ID is required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(expo)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    // Only exhibitors with approved applications
    // can access the floor plan for this Expo

    const approvedApplication =
      await ExhibitorApplication.findOne({
        exhibitor: req.user._id,
        expo,
        status: "approved"
      }).select("_id").lean();

    if (!approvedApplication) {
      return res.status(403).json({
        message:
          "You need an approved application for this expo to access the floor plan"
      });
    }

    // Fetch Expo information

    const expoDetails = await Expo.findById(expo)
      .select("title venue location startDate endDate")
      .lean();

    if (!expoDetails) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    // Fetch all booths, including booked and reserved booths

    const expoBooths = await Booth.find({
      expo
    })
      .select(
        "_id expo boothNumber size price status exhibitor floorRow floorColumn"
      )
      .sort({
        floorRow: 1,
        floorColumn: 1,
        boothNumber: 1
      })
      .lean();

    const currentExhibitorId = String(req.user._id);

    // Check whether exhibitor already has a booth

    const hasExistingReservation = expoBooths.some(
      (booth) =>
        String(booth.exhibitor || "") === currentExhibitorId &&
        ["reserved", "booked"].includes(booth.status)
    );

    // Return limited booth information to exhibitors.
    // Other exhibitors' private details are not included.

    const booths = expoBooths.map((booth) => {
      const isMyBooth =
        String(booth.exhibitor || "") === currentExhibitorId &&
        ["reserved", "booked"].includes(booth.status);

      const isPositioned =
        Number.isInteger(booth.floorRow) &&
        Number.isInteger(booth.floorColumn) &&
        booth.floorRow >= 1 &&
        booth.floorRow <= 100 &&
        booth.floorColumn >= 1 &&
        booth.floorColumn <= 100;

      const canReserve =
        booth.status === "available" &&
        booth.exhibitor == null &&
        !hasExistingReservation;

      return {
        _id: booth._id,
        expo: booth.expo,
        boothNumber: booth.boothNumber,
        size: booth.size,
        price: booth.price,
        status: booth.status,

        floorRow: isPositioned
          ? booth.floorRow
          : null,

        floorColumn: isPositioned
          ? booth.floorColumn
          : null,

        isPositioned,
        isMyBooth,
        canReserve
      };
    });

    // Floor plan statistics

    const availableBooths = booths.filter(
      (booth) => booth.status === "available"
    ).length;

    const reservedBooths = booths.filter(
      (booth) => booth.status === "reserved"
    ).length;

    const bookedBooths = booths.filter(
      (booth) => booth.status === "booked"
    ).length;

    const positionedBooths = booths.filter(
      (booth) => booth.isPositioned
    ).length;

    const unpositionedBooths =
      booths.length - positionedBooths;

    res.status(200).json({
      message: "Booth floor plan fetched successfully",
      expo: expoDetails,
      totalBooths: booths.length,
      availableBooths,
      reservedBooths,
      bookedBooths,
      positionedBooths,
      unpositionedBooths,
      hasExistingReservation,
      booths
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// RESERVE A BOOTH
// ======================================

const reserveBooth = async (req, res) => {
  try {
    const { boothId } = req.body;

    if (!boothId) {
      return res.status(400).json({
        message: "Booth ID is required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(boothId)) {
      return res.status(400).json({
        message: "Invalid Booth ID"
      });
    }

    const booth = await Booth.findById(boothId);

    if (!booth) {
      return res.status(404).json({
        message: "Booth not found"
      });
    }

    // Check approved application

    const approvedApplication =
      await ExhibitorApplication.findOne({
        exhibitor: req.user._id,
        expo: booth.expo,
        status: "approved"
      });

    if (!approvedApplication) {
      return res.status(403).json({
        message:
          "You need an approved application for this expo to reserve a booth"
      });
    }

    // Prevent multiple booth reservations in the same Expo

    const existingReservation = await Booth.findOne({
      expo: booth.expo,
      exhibitor: req.user._id,
      status: { $in: ["reserved", "booked"] }
    });

    if (existingReservation) {
      return res.status(400).json({
        message:
          "You have already reserved a booth for this expo"
      });
    }

    // Atomically reserve only if booth is still available

    const reservedBooth = await Booth.findOneAndUpdate(
      {
        _id: boothId,
        status: "available",
        exhibitor: null
      },
      {
        $set: {
          status: "booked",
          exhibitor: req.user._id
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate("expo", "title venue location");

    if (!reservedBooth) {
      return res.status(409).json({
        message: "This booth is no longer available"
      });
    }

    return res.status(200).json({
      message: "Booth reserved successfully",
      booth: reservedBooth
    });

  } catch (error) {
    // Handle duplicate reservation index violation

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "You have already reserved a booth for this expo"
      });
    }

    console.error("Booth reservation error:", error);

    return res.status(500).json({
      message:
        "Something went wrong while reserving the booth"
    });
  }
};

// ======================================
// GET MY RESERVED BOOTHS
// ======================================

const getMyBooths = async (req, res) => {
  try {
    const booths = await Booth.find({
      exhibitor: req.user._id,
      status: { $in: ["reserved", "booked"] }
    })
      .populate("expo", "title venue location startDate endDate")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Your reserved booths fetched successfully",
      totalBooths: booths.length,
      booths
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  getAvailableBooths,
  getBoothFloorPlan,
  reserveBooth,
  getMyBooths
};
