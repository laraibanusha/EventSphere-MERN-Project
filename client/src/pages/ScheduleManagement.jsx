
import { useEffect, useState } from "react";
import {
  getAllSchedules,
  getAllExpos,
  getAllSessions,
  getAllSpeakers,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../services/api";
import "./ScheduleManagement.css";

const initialForm = {
  expo: "",
  session: "",
  speaker: "",
  title: "",
  description: "",
  type: "other",
  date: "",
  startTime: "",
  endTime: "",
  location: "",
};

function ScheduleManagement() {
  const [schedules, setSchedules] = useState([]);
  const [expos, setExpos] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [speakers, setSpeakers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filterExpo, setFilterExpo] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(initialForm);

  // Load All Data
  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [scheduleData, expoData, sessionData, speakerData] =
        await Promise.all([
          getAllSchedules(),
          getAllExpos(),
          getAllSessions(),
          getAllSpeakers(),
        ]);

      setSchedules(scheduleData.schedules || []);
      setExpos(expoData.expos || []);
      setSessions(sessionData.sessions || []);
      setSpeakers(speakerData.speakers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Form Input
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "expo"
        ? { session: "", speaker: "" }
        : {}),
    }));
  };

  // Selected Expo
  const selectedExpo = expos.find(
    (expo) => expo._id === formData.expo
  );

  // Filter Sessions and Speakers by Expo
  const filteredSessions = sessions.filter(
    (session) =>
      (session.expo?._id || session.expo) === formData.expo
  );

  const filteredSpeakers = speakers.filter(
    (speaker) =>
      (speaker.expo?._id || speaker.expo) === formData.expo
  );

  // Open Create Form
  const openCreateForm = () => {
    setEditingId(null);
    setFormData({
      ...initialForm,
      expo: expos[0]?._id || "",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Open Edit Form
  const openEditForm = (schedule) => {
    setEditingId(schedule._id);

    setFormData({
      expo: schedule.expo?._id || schedule.expo || "",
      session: schedule.session?._id || schedule.session || "",
      speaker: schedule.speaker?._id || schedule.speaker || "",
      title: schedule.title || "",
      description: schedule.description || "",
      type: schedule.type || "other",
      date: schedule.date
        ? new Date(schedule.date).toISOString().split("T")[0]
        : "",
      startTime: schedule.startTime || "",
      endTime: schedule.endTime || "",
      location: schedule.location || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Submit Schedule
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (formData.startTime >= formData.endTime) {
      setError("End time must be later than start time.");
      return;
    }

    if (!formData.expo) {
      setError("Please select an Expo.");
      return;
    }

    const payload = {
      ...formData,
      session: formData.session || null,
      speaker: formData.speaker || null,
    };

    try {
      if (editingId) {
        await updateSchedule(editingId, payload);
        setSuccess("Schedule updated successfully.");
      } else {
        await createSchedule(payload);
        setSuccess("Schedule created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setFormData(initialForm);

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete Schedule
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this schedule?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteSchedule(id);
      setSuccess("Schedule deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Search and Filter
  const filteredSchedules = schedules.filter((schedule) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      schedule.title?.toLowerCase().includes(searchText) ||
      schedule.location?.toLowerCase().includes(searchText) ||
      schedule.type?.toLowerCase().includes(searchText) ||
      schedule.speaker?.name?.toLowerCase().includes(searchText) ||
      schedule.session?.title?.toLowerCase().includes(searchText);

    const scheduleExpo =
      schedule.expo?._id || schedule.expo || "";

    const matchesExpo =
      !filterExpo || scheduleExpo === filterExpo;

    return matchesSearch && matchesExpo;
  });

  // Statistics
  const totalSchedules = schedules.length;

  const assignedSessions = schedules.filter(
    (schedule) => schedule.session
  ).length;

  const assignedSpeakers = schedules.filter(
    (schedule) => schedule.speaker
  ).length;

  const unassigned = schedules.filter(
    (schedule) => !schedule.session && !schedule.speaker
  ).length;

  const scheduleTypes = [
    "opening",
    "keynote",
    "session",
    "workshop",
    "break",
    "networking",
    "closing",
    "other",
  ];

  return (
    <div className="schedule-management">

      {/* Header */}
      <div className="schedule-header">
        <div>
          <h2>Schedule Management</h2>
          <p>Manage Expo events, sessions and activities.</p>
        </div>

        <button
          className="schedule-add-button"
          onClick={openCreateForm}
          disabled={expos.length === 0}
        >
          + Add New Schedule
        </button>
      </div>

      {/* Messages */}
      {error && <div className="schedule-error">{error}</div>}
      {success && <div className="schedule-success">{success}</div>}

      {/* Statistics */}
      <div className="schedule-stats">
        <div className="schedule-stat-card">
          <h3>Total Schedules</h3>
          <strong>{totalSchedules}</strong>
        </div>

        <div className="schedule-stat-card">
          <h3>Assigned Sessions</h3>
          <strong>{assignedSessions}</strong>
        </div>

        <div className="schedule-stat-card">
          <h3>Assigned Speakers</h3>
          <strong>{assignedSpeakers}</strong>
        </div>

        <div className="schedule-stat-card">
          <h3>Unassigned</h3>
          <strong>{unassigned}</strong>
        </div>
      </div>

      {/* Filters */}
      <div className="schedule-filters">
        <input
          type="text"
          placeholder="Search schedules..."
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
      </div>

      {/* Schedule Table */}
      <div className="schedule-table-container">
        {loading ? (
          <p className="schedule-loading">Loading schedules...</p>
        ) : (
          <table className="schedule-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Expo</th>
                <th>Session</th>
                <th>Speaker</th>
                <th>Type</th>
                <th>Date</th>
                <th>Time</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredSchedules.length === 0 ? (
                <tr>
                  <td colSpan="9" className="schedule-empty">
                    No schedules found.
                  </td>
                </tr>
              ) : (
                filteredSchedules.map((schedule) => (
                  <tr key={schedule._id}>
                    <td>
                      <strong>{schedule.title}</strong>
                      <small>{schedule.description}</small>
                    </td>

                    <td>
                      {schedule.expo?.title || "Expo unavailable"}
                    </td>

                    <td>
                      {schedule.session?.title || "Not assigned"}
                    </td>

                    <td>
                      {schedule.speaker?.name || "Not assigned"}
                    </td>

                    <td>
                      <span className="schedule-type">
                        {schedule.type}
                      </span>
                    </td>

                    <td>
                      {schedule.date
                        ? new Date(schedule.date).toLocaleDateString()
                        : "-"}
                    </td>

                    <td>
                      {schedule.startTime} - {schedule.endTime}
                    </td>

                    <td>{schedule.location}</td>

                    <td>
                      <div className="schedule-actions">
                        <button
                          className="schedule-edit-button"
                          onClick={() => openEditForm(schedule)}
                        >
                          Edit
                        </button>

                        <button
                          className="schedule-delete-button"
                          onClick={() => handleDelete(schedule._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="schedule-modal-overlay">
          <div className="schedule-modal">

            <div className="schedule-modal-header">
              <h2>
                {editingId ? "Edit Schedule" : "Create New Schedule"}
              </h2>

              <button
                type="button"
                className="schedule-close-button"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="schedule-form-grid">

                {/* Expo */}
                <div className="schedule-form-group">
                  <label>Expo *</label>

                  <select
                    name="expo"
                    value={formData.expo}
                    onChange={handleChange}
                    required
                    disabled={Boolean(editingId)}
                  >
                    <option value="">Select Expo</option>

                    {expos.map((expo) => (
                      <option key={expo._id} value={expo._id}>
                        {expo.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Session */}
                <div className="schedule-form-group">
                  <label>Session (Optional)</label>

                  <select
                    name="session"
                    value={formData.session}
                    onChange={handleChange}
                  >
                    <option value="">No Session</option>

                    {filteredSessions.map((session) => (
                      <option key={session._id} value={session._id}>
                        {session.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Speaker */}
                <div className="schedule-form-group">
                  <label>Speaker (Optional)</label>

                  <select
                    name="speaker"
                    value={formData.speaker}
                    onChange={handleChange}
                  >
                    <option value="">No Speaker</option>

                    {filteredSpeakers.map((speaker) => (
                      <option key={speaker._id} value={speaker._id}>
                        {speaker.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div className="schedule-form-group">
                  <label>Schedule Title *</label>

                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Enter schedule title"
                    required
                  />
                </div>

                {/* Type */}
                <div className="schedule-form-group">
                  <label>Schedule Type</label>

                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                  >
                    {scheduleTypes.map((type) => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div className="schedule-form-group">
                  <label>Date *</label>

                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    min={
                      selectedExpo?.startDate
                        ? new Date(selectedExpo.startDate)
                            .toISOString().split("T")[0]
                        : undefined
                    }
                    max={
                      selectedExpo?.endDate
                        ? new Date(selectedExpo.endDate)
                            .toISOString().split("T")[0]
                        : undefined
                    }
                    required
                  />
                </div>

                {/* Start Time */}
                <div className="schedule-form-group">
                  <label>Start Time *</label>

                  <input
                    type="time"
                    name="startTime"
                    value={formData.startTime}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* End Time */}
                <div className="schedule-form-group">
                  <label>End Time *</label>

                  <input
                    type="time"
                    name="endTime"
                    value={formData.endTime}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Location */}
                <div className="schedule-form-group">
                  <label>Location *</label>

                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Enter location"
                    required
                  />
                </div>

                {/* Description */}
                <div className="schedule-form-group schedule-full-width">
                  <label>Description</label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Enter schedule description"
                    rows="4"
                  />
                </div>

              </div>

              <div className="schedule-form-actions">
                <button
                  type="button"
                  className="schedule-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="schedule-save-button"
                >
                  {editingId ? "Update Schedule" : "Create Schedule"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}
    </div>
  );
}

export default ScheduleManagement;
