
const SupportTicket = require("../models/SupportTicket");

// Create Support Ticket
const createSupportTicket = async (req, res) => {
  try {
    const { subject, message, category } = req.body;

    const ticket = await SupportTicket.create({
      user: req.user._id,
      subject,
      message,
      category
    });

    res.status(201).json({
      message: "Support ticket submitted successfully",
      ticket
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get My Support Tickets
const getMySupportTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      message: "Your support tickets fetched successfully",
      totalTickets: tickets.length,
      tickets
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Admin: Get All Support Tickets
const getAllSupportTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find()
      .populate("user", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "All support tickets fetched successfully",
      totalTickets: tickets.length,
      tickets
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Admin: Update Support Ticket
const updateSupportTicket = async (req, res) => {
  try {
    const { status, adminReply } = req.body;

    const ticket = await SupportTicket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "Support ticket not found"
      });
    }

    if (status !== undefined) {
      ticket.status = status;
    }

    if (adminReply !== undefined) {
      ticket.adminReply = adminReply;
    }

    await ticket.save();

    res.status(200).json({
      message: "Support ticket updated successfully",
      ticket
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createSupportTicket,
  getMySupportTickets,
  getAllSupportTickets,
  updateSupportTicket
};
