const mongoose = require("mongoose");

const boothSchema = new mongoose.Schema(
  {
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Expo",
      required: true
    },

    boothNumber: {
      type: String,
      required: true,
      trim: true
    },

    size: {
      type: String,
      enum: ["small", "medium", "large"],
      required: true
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    status: {
      type: String,
      enum: ["available", "reserved", "booked"],
      default: "available"
    },

    exhibitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // ======================================
    // INTERACTIVE FLOOR PLAN POSITION
    // ======================================

    floorRow: {
      type: Number,
      default: null,
      min: 1,
      max: 100,
      validate: {
        validator: function (value) {
          return value == null || Number.isInteger(value);
        },
        message: "Floor row must be a whole number"
      }
    },

    floorColumn: {
      type: Number,
      default: null,
      min: 1,
      max: 100,
      validate: {
        validator: function (value) {
          return value == null || Number.isInteger(value);
        },
        message: "Floor column must be a whole number"
      }
    }
  },
  {
    timestamps: true
  }
);

boothSchema.pre("validate", function () {
  const hasRow = this.floorRow != null;
  const hasColumn = this.floorColumn != null;

  if (hasRow !== hasColumn) {
    this.invalidate(
      "floorRow",
      "Floor row and floor column must be provided together"
    );
  }
});

// Same booth number cannot be repeated in one Expo
boothSchema.index(
  { expo: 1, boothNumber: 1 },
  { unique: true }
);

boothSchema.index(
  {
    expo: 1,
    floorRow: 1,
    floorColumn: 1
  },
  {
    name: "unique_expo_floor_position",
    unique: true,
    partialFilterExpression: {
      floorRow: { $type: "number" },
      floorColumn: { $type: "number" }
    }
  }
);
// Prevent one exhibitor from reserving multiple booths in the same Expo
boothSchema.index(
  { expo: 1, exhibitor: 1 },
  {
    name: "unique_exhibitor_per_expo",
    unique: true,
    partialFilterExpression: {
      exhibitor: { $type: "objectId" },
      status: { $in: ["reserved", "booked"] }
    }
  }
);
const Booth = mongoose.model("Booth", boothSchema);

module.exports = Booth;