const mongoose = require("mongoose");
const Booth = require("../models/Booth");
const Expo = require("../models/Expo");

// ======================================
// VALIDATE FLOOR POSITION
// ======================================

const validateFloorPosition = (body) => {
  const { floorRow, floorColumn } = body;

  // Floor position is optional
  if (
    floorRow === undefined &&
    floorColumn === undefined
  ) {
    return {
      valid: true,
      values: {}
    };
  }

  // Both null values remove the floor position
  if (
    floorRow === null &&
    floorColumn === null
  ) {
    return {
      valid: true,
      values: {
        floorRow: null,
        floorColumn: null
      }
    };
  }

  // Both values must be provided together
  if (
    floorRow === undefined ||
    floorColumn === undefined ||
    floorRow === null ||
    floorColumn === null
  ) {
    return {
      valid: false,
      message:
        "Floor row and floor column must be provided together"
    };
  }

  // Validate row
  if (
    !Number.isInteger(floorRow) ||
    floorRow < 1 ||
    floorRow > 100
  ) {
    return {
      valid: false,
      message:
        "Floor row must be a whole number between 1 and 100"
    };
  }

  // Validate column
  if (
    !Number.isInteger(floorColumn) ||
    floorColumn < 1 ||
    floorColumn > 100
  ) {
    return {
      valid: false,
      message:
        "Floor column must be a whole number between 1 and 100"
    };
  }

  return {
    valid: true,
    values: {
      floorRow,
      floorColumn
    }
  };
};

// ======================================
// DUPLICATE BOOTH ERROR HANDLER
// ======================================

const getDuplicateBoothMessage = (error) => {
  if (
    error.keyPattern?.floorRow ||
    error.keyPattern?.floorColumn ||
    String(error.message || "").includes(
      "unique_expo_floor_position"
    )
  ) {
    return "Another booth is already placed at this floor position";
  }

  return "This booth number already exists in this Expo";
};

// ======================================
// CREATE BOOTH
// ======================================

const createBooth = async (req, res) => {
  try {
    const {
      expo,
      boothNumber,
      size,
      price
    } = req.body;

    if (
      !expo ||
      !boothNumber ||
      !size ||
      price === undefined
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(expo)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const floorPosition = validateFloorPosition(req.body);

    if (!floorPosition.valid) {
      return res.status(400).json({
        message: floorPosition.message
      });
    }

    const existingExpo = await Expo.findById(expo);

    if (!existingExpo) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    // Check whether floor position is already occupied
    if (
      floorPosition.values.floorRow != null &&
      floorPosition.values.floorColumn != null
    ) {
      const occupiedPosition = await Booth.findOne({
        expo,
        floorRow: floorPosition.values.floorRow,
        floorColumn: floorPosition.values.floorColumn
      });

      if (occupiedPosition) {
        return res.status(400).json({
          message:
            "Another booth is already placed at this floor position"
        });
      }
    }

    const booth = await Booth.create({
      expo,
      boothNumber,
      size,
      price,
      ...floorPosition.values
    });

    res.status(201).json({
      message: "Booth created successfully",
      booth
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: getDuplicateBoothMessage(error)
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// GET ALL BOOTHS
// ======================================

const getAllBooths = async (req, res) => {
  try {
    const { expo } = req.query;
if (expo && !mongoose.Types.ObjectId.isValid(expo)) {
  return res.status(400).json({
    message: "Invalid Expo ID"
  });
}
    const filter = expo ? { expo } : {};

    const booths = await Booth.find(filter)
      .populate("expo", "title venue")
      .populate("exhibitor", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Booths fetched successfully",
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
// UPDATE BOOTH
// ======================================

const updateBooth = async (req, res) => {
  try {
if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
  return res.status(400).json({
    message: "Invalid Booth ID"
  });
}
    const booth = await Booth.findById(req.params.id);

    if (!booth) {
      return res.status(404).json({
        message: "Booth not found"
      });
    }

    const floorPosition = validateFloorPosition(req.body);

    if (!floorPosition.valid) {
      return res.status(400).json({
        message: floorPosition.message
      });
    }

    // Check position conflict with another booth
    if (
      floorPosition.values.floorRow != null &&
      floorPosition.values.floorColumn != null
    ) {
      const occupiedPosition = await Booth.findOne({
        _id: { $ne: booth._id },
        expo: booth.expo,
        floorRow: floorPosition.values.floorRow,
        floorColumn: floorPosition.values.floorColumn
      });

      if (occupiedPosition) {
        return res.status(400).json({
          message:
            "Another booth is already placed at this floor position"
        });
      }
    }

    // Existing editable fields
    const allowedFields = [
      "boothNumber",
      "size",
      "price",
      "status"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        booth[field] = req.body[field];
      }
    });

    // Update floor plan position if provided
    if (floorPosition.values.floorRow !== undefined) {
      booth.floorRow = floorPosition.values.floorRow;
    }

    if (floorPosition.values.floorColumn !== undefined) {
      booth.floorColumn = floorPosition.values.floorColumn;
    }

    await booth.save();

    res.status(200).json({
      message: "Booth updated successfully",
      booth
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: getDuplicateBoothMessage(error)
      });
    }

    res.status(500).json({
      message: error.message
    });
  }
};

// ======================================
// DELETE BOOTH
// ======================================

const deleteBooth = async (req, res) => {
  try {
if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
  return res.status(400).json({
    message: "Invalid Booth ID"
  });
}
    const booth = await Booth.findById(req.params.id);

    if (!booth) {
      return res.status(404).json({
        message: "Booth not found"
      });
    }

    await booth.deleteOne();

    res.status(200).json({
      message: "Booth deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createBooth,
  getAllBooths,
  updateBooth,
  deleteBooth
};