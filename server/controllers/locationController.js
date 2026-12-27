
const mongoose = require("mongoose");
const Location = require("../models/Location");
const Expo = require("../models/Expo");

// Create Location
const createLocation = async (req, res) => {
  try {
    const {
      expo,
      name,
      description,
      building,
      floor,
      capacity,
      type
    } = req.body;

    if (!expo || !name || !building || !floor || capacity === undefined) {
      return res.status(400).json({
        message: "Please provide all required fields"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(expo)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expoExists = await Expo.findById(expo);

    if (!expoExists) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    const location = await Location.create({
      expo,
      name,
      description,
      building,
      floor,
      capacity,
      type
    });

    res.status(201).json({
      message: "Location created successfully",
      location
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get All Locations
const getAllLocations = async (req, res) => {
  try {
    const filter = {};

    if (req.query.expo) {
      if (!mongoose.Types.ObjectId.isValid(req.query.expo)) {
        return res.status(400).json({
          message: "Invalid Expo ID"
        });
      }

      filter.expo = req.query.expo;
    }

    const locations = await Location.find(filter)
      .populate("expo", "title venue")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Locations fetched successfully",
      totalLocations: locations.length,
      locations
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update Location
const updateLocation = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Location ID"
      });
    }

    const location = await Location.findById(req.params.id);

    if (!location) {
      return res.status(404).json({
        message: "Location not found"
      });
    }

    const allowedFields = [
      "name",
      "description",
      "building",
      "floor",
      "capacity",
      "type"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        location[field] = req.body[field];
      }
    });

    await location.save();

    res.status(200).json({
      message: "Location updated successfully",
      location
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete Location
const deleteLocation = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid Location ID"
      });
    }

    const location = await Location.findByIdAndDelete(req.params.id);

    if (!location) {
      return res.status(404).json({
        message: "Location not found"
      });
    }

    res.status(200).json({
      message: "Location deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  createLocation,
  getAllLocations,
  updateLocation,
  deleteLocation
};
