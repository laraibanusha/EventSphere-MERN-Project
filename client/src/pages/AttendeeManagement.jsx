
import { useEffect, useState } from "react";
import { getAllAttendees } from "../services/api";
import "./AttendeeManagement.css";

function AttendeeManagement() {
  const [attendees, setAttendees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [selectedAttendee, setSelectedAttendee] = useState(null);

  const fetchAttendees = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllAttendees();

      setAttendees(data.attendees || []);
    } catch (err) {
      setError(err.message || "Failed to load attendees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendees();
  }, []);

  const handleRefresh = async () => {
    setSuccess("");
    await fetchAttendees();
    setSuccess("Attendee list refreshed successfully.");
  };

  const filteredAttendees = attendees.filter((attendee) => {
    const searchText = search.toLowerCase();

    return (
      attendee.name?.toLowerCase().includes(searchText) ||
      attendee.email?.toLowerCase().includes(searchText)
    );
  });

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="attendee-management">

      {/* Page Heading */}
      <div className="attendee-heading">
        <div>
          <h1>Attendee Management</h1>
          <p>View and manage registered event attendees.</p>
        </div>

        <button
          className="attendee-refresh-btn"
          onClick={handleRefresh}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="attendee-alert attendee-error">
          {error}
        </div>
      )}

      {success && (
        <div className="attendee-alert attendee-success">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="attendee-stats-grid">

        <div className="attendee-stat-card">
          <div className="attendee-stat-icon">👥</div>
          <div>
            <h3>Total Attendees</h3>
            <h2>{attendees.length}</h2>
          </div>
        </div>

        <div className="attendee-stat-card">
          <div className="attendee-stat-icon">🔍</div>
          <div>
            <h3>Search Results</h3>
            <h2>{filteredAttendees.length}</h2>
          </div>
        </div>

      </div>

      {/* Search */}
      <div className="attendee-toolbar">
        <input
          type="text"
          placeholder="Search by attendee name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Attendees Table */}
      <div className="attendee-table-card">

        <div className="attendee-table-heading">
          <h2>Registered Attendees</h2>
          <span>{filteredAttendees.length} Records</span>
        </div>

        {loading ? (
          <div className="attendee-message">
            Loading attendees...
          </div>
        ) : filteredAttendees.length === 0 ? (
          <div className="attendee-message">
            No attendees found.
          </div>
        ) : (
          <div className="attendee-table-wrapper">
            <table className="attendee-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Registration Date</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAttendees.map((attendee, index) => (
                  <tr key={attendee._id}>
                    <td>{index + 1}</td>

                    <td>
                      <strong>{attendee.name}</strong>
                    </td>

                    <td>{attendee.email}</td>

                    <td>{formatDate(attendee.createdAt)}</td>

                    <td>
                      <span className="attendee-role">
                        {attendee.role}
                      </span>
                    </td>

                    <td>
                      <button
                        className="attendee-view-btn"
                        onClick={() => setSelectedAttendee(attendee)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* Attendee Details Modal */}
      {selectedAttendee && (
        <div
          className="attendee-modal-overlay"
          onClick={() => setSelectedAttendee(null)}
        >
          <div
            className="attendee-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="attendee-modal-header">
              <h2>Attendee Details</h2>

              <button
                className="attendee-close-btn"
                onClick={() => setSelectedAttendee(null)}
              >
                ×
              </button>
            </div>

            <div className="attendee-details">

              <div className="attendee-avatar">
                {selectedAttendee.name?.charAt(0).toUpperCase()}
              </div>

              <div className="attendee-detail-item">
                <span>Full Name</span>
                <strong>{selectedAttendee.name}</strong>
              </div>

              <div className="attendee-detail-item">
                <span>Email Address</span>
                <strong>{selectedAttendee.email}</strong>
              </div>

              <div className="attendee-detail-item">
                <span>Account Role</span>
                <strong>{selectedAttendee.role}</strong>
              </div>

              <div className="attendee-detail-item">
                <span>Registration Date</span>
                <strong>
                  {formatDate(selectedAttendee.createdAt)}
                </strong>
              </div>

              <div className="attendee-detail-item">
                <span>Attendee ID</span>
                <strong>{selectedAttendee._id}</strong>
              </div>

            </div>

            <button
              className="attendee-modal-done"
              onClick={() => setSelectedAttendee(null)}
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default AttendeeManagement;
