
const mongoose = require("mongoose");

const supportTicketSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 150
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000
    },

    category: {
      type: String,
      enum: [
        "general",
        "technical",
        "registration",
        "payment",
        "booth",
        "other"
      ],
      default: "general"
    },

    status: {
      type: String,
      enum: [
        "pending",
        "in-progress",
        "resolved",
        "rejected"
      ],
      default: "pending"
    },

    adminReply: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    }
  },
  { timestamps: true }
);

const SupportTicket = mongoose.model(
  "SupportTicket",
  supportTicketSchema
);

module.exports = SupportTicket;
