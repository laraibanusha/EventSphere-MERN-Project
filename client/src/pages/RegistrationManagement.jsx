import { useEffect, useState } from "react";
import { getAllExpoRegistrations } from "../services/api";
import "./RegistrationManagement.css";

function RegistrationManagement() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchRegistrations = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllExpoRegistrations();
      setRegistrations(data.registrations || []);
    } catch (err) {
      setError(err.message || "Failed to fetch registrations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const registeredCount = registrations.filter(
    (item) => item.status === "registered"
  ).length;

  const cancelledCount = registrations.filter(
    (item) => item.status === "cancelled"
  ).length;

  const filteredRegistrations = registrations.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      item.attendee?.name?.toLowerCase().includes(searchText) ||
      item.attendee?.email?.toLowerCase().includes(searchText) ||
      item.expo?.title?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div className="registration-management">
      <div className="registration-heading">
        <div>
          <h2>Registration Management</h2>
          <p>View and monitor attendee expo registrations.</p>
        </div>

        <button onClick={fetchRegistrations} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="registration-stats">
        <div className="registration-stat-card">
          <span>Total Registrations</span>
          <strong>{registrations.length}</strong>
        </div>

        <div className="registration-stat-card">
          <span>Active Registrations</span>
          <strong>{registeredCount}</strong>
        </div>

        <div className="registration-stat-card">
          <span>Cancelled Registrations</span>
          <strong>{cancelledCount}</strong>
        </div>
      </div>

      {error && <p className="registration-message error">{error}</p>}

      <div className="registration-filters">
        <input
          type="search"
          placeholder="Search attendee, email or expo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Registrations</option>
          <option value="registered">Registered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <p className="registration-empty">Loading registrations...</p>
      ) : filteredRegistrations.length === 0 ? (
        <p className="registration-empty">
          {registrations.length === 0
            ? "No expo registrations found."
            : "No registrations match your search or filter."}
        </p>
      ) : (
        <div className="registration-list">
          {filteredRegistrations.map((item) => (
            <div className="registration-card" key={item._id}>
              <div className="registration-card-top">
                <div>
                  <h3>{item.attendee?.name || "Unknown Attendee"}</h3>
                  <p>{item.attendee?.email || "Email unavailable"}</p>
                </div>

                <span
                  className={`registration-status ${
                    item.status === "registered" ? "active" : "cancelled"
                  }`}
                >
                  {item.status || "Unknown"}
                </span>
              </div>

              <div className="registration-expo">
                <strong>{item.expo?.title || "Expo unavailable"}</strong>
                <span>
                  Expo Dates: {formatDate(item.expo?.startDate)} –{" "}
                  {formatDate(item.expo?.endDate)}
                </span>
              </div>

              <div className="registration-card-bottom">
                <span>Registered on: {formatDate(item.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RegistrationManagement;
