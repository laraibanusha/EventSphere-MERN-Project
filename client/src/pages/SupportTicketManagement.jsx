
import { useEffect, useState } from "react";
import {
  getAllSupportTickets,
  updateSupportTicket,
} from "../services/api";
import "./SupportTicketManagement.css";

function SupportTicketManagement() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [status, setStatus] = useState("pending");
  const [adminReply, setAdminReply] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllSupportTickets();
      setTickets(data.tickets || []);
    } catch (err) {
      setError(err.message || "Failed to fetch support tickets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const openTicket = (ticket) => {
    setSelectedTicket(ticket);
    setStatus(ticket.status);
    setAdminReply(ticket.adminReply || "");
    setError("");
    setSuccess("");
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!selectedTicket) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updateSupportTicket(selectedTicket._id, {
        status,
        adminReply,
      });

      setSuccess("Support ticket updated successfully.");
      setSelectedTicket(null);
      await fetchTickets();
    } catch (err) {
      setError(err.message || "Failed to update support ticket");
    } finally {
      setSaving(false);
    }
  };

  const filteredTickets = tickets.filter((ticket) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      ticket.subject?.toLowerCase().includes(searchText) ||
      ticket.message?.toLowerCase().includes(searchText) ||
      ticket.user?.name?.toLowerCase().includes(searchText) ||
      ticket.user?.email?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || ticket.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatStatus = (value) => {
    return value
      ?.split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleString();
  };

  return (
    <div className="support-management">
      <div className="support-header">
        <div>
          <h2>Support Ticket Management</h2>
          <p>View and manage attendee and exhibitor support requests.</p>
        </div>

        <button
          className="support-refresh-btn"
          onClick={fetchTickets}
          disabled={loading}
        >
          Refresh Tickets
        </button>
      </div>

      {error && <div className="support-alert support-error">{error}</div>}
      {success && (
        <div className="support-alert support-success">{success}</div>
      )}

      <div className="support-stats">
        <div className="support-stat-card">
          <span>Total Tickets</span>
          <strong>{tickets.length}</strong>
        </div>

        <div className="support-stat-card">
          <span>Pending</span>
          <strong>
            {tickets.filter((ticket) => ticket.status === "pending").length}
          </strong>
        </div>

        <div className="support-stat-card">
          <span>In Progress</span>
          <strong>
            {tickets.filter((ticket) => ticket.status === "in-progress").length}
          </strong>
        </div>

        <div className="support-stat-card">
          <span>Resolved</span>
          <strong>
            {tickets.filter((ticket) => ticket.status === "resolved").length}
          </strong>
        </div>
      </div>

      <div className="support-filters">
        <input
          type="text"
          placeholder="Search by subject, message, name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <p className="support-message">Loading support tickets...</p>
      ) : filteredTickets.length === 0 ? (
        <p className="support-message">No support tickets found.</p>
      ) : (
        <div className="support-table-wrapper">
          <table className="support-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredTickets.map((ticket) => (
                <tr key={ticket._id}>
                  <td>
                    <strong>{ticket.user?.name || "Unknown"}</strong>
                    <small>{ticket.user?.email || "N/A"}</small>
                    <small>{ticket.user?.role || "N/A"}</small>
                  </td>

                  <td>{ticket.subject}</td>

                  <td>{ticket.category}</td>

                  <td>
                    <span
                      className={`support-status status-${ticket.status}`}
                    >
                      {formatStatus(ticket.status)}
                    </span>
                  </td>

                  <td>{formatDate(ticket.createdAt)}</td>

                  <td>
                    <button
                      className="support-view-btn"
                      onClick={() => openTicket(ticket)}
                    >
                      View / Reply
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedTicket && (
        <div className="support-modal-overlay">
          <div className="support-modal">
            <div className="support-modal-header">
              <h3>Ticket Details</h3>
              <button
                type="button"
                className="support-close-btn"
                onClick={() => setSelectedTicket(null)}
              >
                ×
              </button>
            </div>

            <div className="support-ticket-details">
              <p>
                <strong>User:</strong>{" "}
                {selectedTicket.user?.name || "Unknown"}
              </p>
              <p>
                <strong>Email:</strong>{" "}
                {selectedTicket.user?.email || "N/A"}
              </p>
              <p>
                <strong>Role:</strong>{" "}
                {selectedTicket.user?.role || "N/A"}
              </p>
              <p>
                <strong>Subject:</strong> {selectedTicket.subject}
              </p>
              <p>
                <strong>Category:</strong> {selectedTicket.category}
              </p>
              <p>
                <strong>Submitted:</strong>{" "}
                {formatDate(selectedTicket.createdAt)}
              </p>
              <div className="support-message-box">
                <strong>Message:</strong>
                <p>{selectedTicket.message}</p>
              </div>
            </div>

            <form onSubmit={handleUpdate} className="support-reply-form">
              <label htmlFor="ticket-status">Update Status</label>
              <select
                id="ticket-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>

              <label htmlFor="admin-reply">Admin Reply</label>
              <textarea
                id="admin-reply"
                rows="5"
                maxLength="2000"
                placeholder="Write your reply to the user..."
                value={adminReply}
                onChange={(e) => setAdminReply(e.target.value)}
              />

              <div className="support-modal-actions">
                <button
                  type="button"
                  className="support-cancel-btn"
                  onClick={() => setSelectedTicket(null)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="support-save-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupportTicketManagement;
