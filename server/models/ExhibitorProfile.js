
const mongoose = require("mongoose");

const exhibitorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    companyName: {
      type: String,
      required: true,
      trim: true
    },

    industry: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    website: {
      type: String,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    address: {
      type: String,
      required: true,
      trim: true
    },

    logo: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const ExhibitorProfile = mongoose.model(
  "ExhibitorProfile",
  exhibitorProfileSchema
);

module.exports = ExhibitorProfile;
