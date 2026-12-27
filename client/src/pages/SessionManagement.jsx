
import { useEffect, useState } from "react";
import {
  getAllSessions,
  getAllExpos,
  createSession,
  updateSession,
  deleteSession,
} from "../services/api";
import "./SessionManagement.css";

function SessionManagement() {
  const [sessions, setSessions] = useState([]);
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filterExpo, setFilterExpo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    expo: "",
    title: "",
    description: "",
    date: "",
    startTime: "",
    endTime: "",
    capacity: "",
    status: "scheduled",
  };

  const [formData, setFormData] = useState(emptyForm);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [sessionData, expoData] = await Promise.all([
        getAllSessions(),
        getAllExpos(),
      ]);

      setSessions(sessionData.sessions || []);
      setExpos(expoData.expos || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setFormData({
      ...emptyForm,
      expo: expos[0]?._id || "",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (session) => {
    setEditingId(session._id);

    setFormData({
      expo: session.expo?._id || session.expo || "",
      title: session.title || "",
      description: session.description || "",
      date: session.date
        ? new Date(session.date).toISOString().split("T")[0]
        : "",
      startTime: session.startTime || "",
      endTime: session.endTime || "",
      capacity: session.capacity ?? "",
      status: session.status || "scheduled",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      if (
        !formData.expo ||
        !formData.title.trim() ||
        !formData.description.trim() ||
        !formData.date ||
        !formData.startTime ||
        !formData.endTime ||
        formData.capacity === ""
      ) {
        setError("Please fill in all required fields.");
        return;
      }

      if (formData.startTime >= formData.endTime) {
        setError("End time must be later than start time.");
        return;
      }

      if (Number(formData.capacity) < 1) {
        setError("Capacity must be at least 1.");
        return;
      }

      const sessionData = {
        ...formData,
        capacity: Number(formData.capacity),
      };

      if (editingId) {
        await updateSession(editingId, sessionData);
        setSuccess("Session updated successfully.");
      } else {
        await createSession(sessionData);
        setSuccess("Session created successfully.");
      }

      setShowForm(false);
      setFormData(emptyForm);
      setEditingId(null);

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this session?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteSession(id);

      setSuccess("Session deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredSessions = sessions.filter((session) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      session.title?.toLowerCase().includes(searchText) ||
      session.description?.toLowerCase().includes(searchText) ||
      session.expo?.title?.toLowerCase().includes(searchText);

    const matchesExpo =
      !filterExpo ||
      (session.expo?._id || session.expo) === filterExpo;

    return matchesSearch && matchesExpo;
  });

  const scheduledCount = sessions.filter(
    (session) => session.status === "scheduled"
  ).length;

  const cancelledCount = sessions.filter(
    (session) => session.status === "cancelled"
  ).length;

  const completedCount = sessions.filter(
    (session) => session.status === "completed"
  ).length;

  return (
    <div className="session-management">
      <div className="session-header">
        <div>
          <h2>Session Management</h2>
          <p>Create, manage and monitor expo sessions.</p>
        </div>

        <button className="session-add-button" onClick={openCreateForm}>
          + Add New Session
        </button>
      </div>

      {error && <div className="session-alert error">{error}</div>}
      {success && <div className="session-alert success">{success}</div>}

      <div className="session-stats">
        <div className="session-stat-card">
          <h3>Total Sessions</h3>
          <strong>{sessions.length}</strong>
        </div>

        <div className="session-stat-card">
          <h3>Scheduled</h3>
          <strong>{scheduledCount}</strong>
        </div>

        <div className="session-stat-card">
          <h3>Cancelled</h3>
          <strong>{cancelledCount}</strong>
        </div>

        <div className="session-stat-card">
          <h3>Completed</h3>
          <strong>{completedCount}</strong>
        </div>
      </div>

      <div className="session-filters">
        <input
          type="text"
          placeholder="Search sessions or expos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filterExpo}
          onChange={(e) => setFilterExpo(e.target.value)}
        >
          <option value="">All Expos</option>
          {expos.map((expo) => (
            <option key={expo._id} value={expo._id}>
              {expo.title}
            </option>
          ))}
        </select>

        <button onClick={loadData}>Refresh</button>
      </div>

      {loading ? (
        <p className="session-message">Loading sessions...</p>
      ) : filteredSessions.length === 0 ? (
        <p className="session-message">No sessions found.</p>
      ) : (
        <div className="session-table-wrapper">
          <table className="session-table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Expo</th>
                <th>Date</th>
                <th>Time</th>
                <th>Capacity</th>
                <th>Registered</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredSessions.map((session) => (
                <tr key={session._id}>
                  <td>
                    <strong>{session.title}</strong>
                    <small>{session.description}</small>
                  </td>

                  <td>{session.expo?.title || "Expo unavailable"}</td>

                  <td>
                    {session.date
                      ? new Date(session.date).toLocaleDateString()
                      : "-"}
                  </td>

                  <td>
                    {session.startTime} - {session.endTime}
                  </td>

                  <td>{session.capacity}</td>

                  <td>{session.registeredCount || 0}</td>

                  <td>
                    <span
                      className={`session-status ${session.status}`}
                    >
                      {session.status}
                    </span>
                  </td>

                  <td>
                    <div className="session-actions">
                      <button
                        className="session-edit-button"
                        onClick={() => openEditForm(session)}
                      >
                        Edit
                      </button>

                      <button
                        className="session-delete-button"
                        onClick={() => handleDelete(session._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="session-modal-overlay">
          <div className="session-modal">
            <div className="session-modal-header">
              <h2>{editingId ? "Edit Session" : "Create Session"}</h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Select Expo</label>
              <select
                name="expo"
                value={formData.expo}
                onChange={handleChange}
                required
              >
                <option value="">Choose Expo</option>
                {expos.map((expo) => (
                  <option key={expo._id} value={expo._id}>
                    {expo.title}
                  </option>
                ))}
              </select>

              <label>Session Title</label>
              <input
                type="text"
                name="title"
                placeholder="Enter session title"
                value={formData.title}
                onChange={handleChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                placeholder="Enter session description"
                value={formData.description}
                onChange={handleChange}
                required
              />

              <label>Date</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />

              <div className="session-form-row">
                <div>
                  <label>Start Time</label>
                  <input
                    type="time"
                    name="startTime"
                    value={formData.startTime}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label>End Time</label>
                  <input
                    type="time"
                    name="endTime"
                    value={formData.endTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <label>Capacity</label>
              <input
                type="number"
                name="capacity"
                min="1"
                value={formData.capacity}
                onChange={handleChange}
                required
              />

              {editingId && (
                <>
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </select>
                </>
              )}

              <div className="session-form-actions">
                <button type="button" onClick={() => setShowForm(false)}>
                  Cancel
                </button>

                <button type="submit">
                  {editingId ? "Update Session" : "Create Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SessionManagement;
