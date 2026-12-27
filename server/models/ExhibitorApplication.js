const mongoose = require("mongoose");

const applicationDocumentSchema = new mongoose.Schema({
  originalName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 150
  },

  mimeType: {
    type: String,
    required: true,
    enum: [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ]
  },

  size: {
    type: Number,
    required: true,
    min: 1,
    max: 3 * 1024 * 1024
  },

  data: {
    type: Buffer,
    required: true,
    select: false
  },

  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const exhibitorApplicationSchema = new mongoose.Schema(
  {
    exhibitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Expo",
      required: true
    },

    companyName: {
      type: String,
      required: true,
      trim: true
    },

    applicationDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000
    },

    documents: {
      type: [applicationDocumentSchema],
      default: [],
      validate: {
        validator: function (documents) {
          return documents.length <= 3;
        },
        message: "Maximum 3 documents are allowed per application"
      }
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },

    adminRemarks: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true,

    toJSON: {
      transform: function (doc, ret) {
        if (Array.isArray(ret.documents)) {
          ret.documents.forEach((document) => {
            delete document.data;
          });
        }

        return ret;
      }
    }
  }
);

exhibitorApplicationSchema.index(
  { exhibitor: 1, expo: 1 },
  { unique: true }
);

const ExhibitorApplication = mongoose.model(
  "ExhibitorApplication",
  exhibitorApplicationSchema
);

module.exports = ExhibitorApplication;