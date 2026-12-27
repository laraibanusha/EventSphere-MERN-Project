import { useEffect, useState } from "react";
import {
  getAllSpeakers,
  getAllExpos,
  getAllSessions,
  createSpeaker,
  updateSpeaker,
  deleteSpeaker,
} from "../services/api";
import "./SpeakerManagement.css";

function SpeakerManagement() {
  const [speakers, setSpeakers] = useState([]);
  const [expos, setExpos] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filterExpo, setFilterExpo] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    expo: "",
    session: "",
    name: "",
    designation: "",
    company: "",
    bio: "",
    email: "",
    image: "",
  };

  const [formData, setFormData] = useState(emptyForm);

  // Load Speakers, Expos and Sessions
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [speakerData, expoData, sessionData] = await Promise.all([
        getAllSpeakers(),
        getAllExpos(),
        getAllSessions(),
      ]);

      setSpeakers(speakerData.speakers || []);
      setExpos(expoData.expos || []);
      setSessions(sessionData.sessions || []);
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
      ...(name === "expo" ? { session: "" } : {}),
    }));
  };

  const filteredFormSessions = sessions.filter((session) => {
    const sessionExpoId =
      session.expo?._id || session.expo;

    return sessionExpoId === formData.expo;
  });

  // Open Create Form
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

  // Open Edit Form
  const openEditForm = (speaker) => {
    setEditingId(speaker._id);

    const expoId = speaker.expo?._id || speaker.expo || "";

    setFormData({
      expo: expoId,
      session: speaker.session?._id || speaker.session || "",
      name: speaker.name || "",
      designation: speaker.designation || "",
      company: speaker.company || "",
      bio: speaker.bio || "",
      email: speaker.email || "",
      image: speaker.image || "",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Submit Form
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      if (
        !formData.expo ||
        !formData.name.trim() ||
        !formData.designation.trim() ||
        !formData.bio.trim()
      ) {
        setError("Please fill in all required fields.");
        return;
      }

      const speakerData = {
        ...formData,
        session: formData.session || null,
      };

      if (editingId) {
        await updateSpeaker(editingId, speakerData);
        setSuccess("Speaker updated successfully.");
      } else {
        await createSpeaker(speakerData);
        setSuccess("Speaker created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Delete Speaker
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this speaker?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteSpeaker(id);

      setSuccess("Speaker deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Search and Filter
  const filteredSpeakers = speakers.filter((speaker) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      speaker.name?.toLowerCase().includes(searchText) ||
      speaker.designation?.toLowerCase().includes(searchText) ||
      speaker.company?.toLowerCase().includes(searchText) ||
      speaker.expo?.title?.toLowerCase().includes(searchText) ||
      speaker.session?.title?.toLowerCase().includes(searchText);

    const speakerExpoId =
      speaker.expo?._id || speaker.expo;

    const matchesExpo =
      !filterExpo || speakerExpoId === filterExpo;

    return matchesSearch && matchesExpo;
  });

  return (
    <div className="speaker-management">

      {/* Header */}
      <div className="speaker-header">
        <div>
          <h2>Speaker Management</h2>
          <p>Create, manage and monitor expo speakers.</p>
        </div>

        <button
          className="speaker-add-button"
          onClick={openCreateForm}
          disabled={expos.length === 0}
        >
          + Add New Speaker
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="speaker-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="speaker-alert success">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="speaker-stats">
        <div className="speaker-stat-card">
          <h3>Total Speakers</h3>
          <strong>{speakers.length}</strong>
        </div>

        <div className="speaker-stat-card">
          <h3>Assigned to Sessions</h3>
          <strong>
            {speakers.filter((speaker) => speaker.session).length}
          </strong>
        </div>

        <div className="speaker-stat-card">
          <h3>Unassigned</h3>
          <strong>
            {speakers.filter((speaker) => !speaker.session).length}
          </strong>
        </div>

        <div className="speaker-stat-card">
          <h3>Total Expos</h3>
          <strong>{expos.length}</strong>
        </div>
      </div>

      {/* Filters */}
      <div className="speaker-filters">
        <input
          type="text"
          placeholder="Search speakers, companies or sessions..."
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

        <button onClick={loadData}>
          Refresh
        </button>
      </div>

      {/* Speakers Table */}
      {loading ? (
        <p className="speaker-message">Loading speakers...</p>
      ) : filteredSpeakers.length === 0 ? (
        <p className="speaker-message">No speakers found.</p>
      ) : (
        <div className="speaker-table-wrapper">
          <table className="speaker-table">
            <thead>
              <tr>
                <th>Speaker</th>
                <th>Designation</th>
                <th>Company</th>
                <th>Expo</th>
                <th>Session</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredSpeakers.map((speaker) => (
                <tr key={speaker._id}>
                  <td>
                    <div className="speaker-person">
                      {speaker.image ? (
                        <img
                          src={speaker.image}
                          alt={speaker.name}
                        />
                      ) : (
                        <div className="speaker-avatar">
                          {speaker.name?.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <strong>{speaker.name}</strong>
                    </div>
                  </td>

                  <td>{speaker.designation}</td>

                  <td>{speaker.company || "-"}</td>

                  <td>
                    {speaker.expo?.title || "Expo unavailable"}
                  </td>

                  <td>
                    {speaker.session?.title || "Not assigned"}
                  </td>

                  <td>{speaker.email || "-"}</td>

                  <td>
                    <div className="speaker-actions">
                      <button
                        className="speaker-edit-button"
                        onClick={() => openEditForm(speaker)}
                      >
                        Edit
                      </button>

                      <button
                        className="speaker-delete-button"
                        onClick={() => handleDelete(speaker._id)}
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

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="speaker-modal-overlay">
          <div className="speaker-modal">

            <div className="speaker-modal-header">
              <h2>
                {editingId ? "Edit Speaker" : "Create Speaker"}
              </h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Select Expo *</label>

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

              <label>Assign Session (Optional)</label>

              <select
                name="session"
                value={formData.session}
                onChange={handleChange}
              >
                <option value="">No Session Assigned</option>

                {filteredFormSessions.map((session) => (
                  <option key={session._id} value={session._id}>
                    {session.title}
                  </option>
                ))}
              </select>

              <label>Speaker Name *</label>

              <input
                type="text"
                name="name"
                placeholder="Enter speaker name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <label>Designation *</label>

              <input
                type="text"
                name="designation"
                placeholder="e.g. Software Engineer"
                value={formData.designation}
                onChange={handleChange}
                required
              />

              <label>Company</label>

              <input
                type="text"
                name="company"
                placeholder="Enter company name"
                value={formData.company}
                onChange={handleChange}
              />

              <label>Biography *</label>

              <textarea
                name="bio"
                placeholder="Enter speaker biography"
                value={formData.bio}
                onChange={handleChange}
                rows="4"
                required
              />

              <label>Email</label>

              <input
                type="email"
                name="email"
                placeholder="speaker@example.com"
                value={formData.email}
                onChange={handleChange}
              />

              <label>Image URL</label>

              <input
                type="url"
                name="image"
                placeholder="https://example.com/image.jpg"
                value={formData.image}
                onChange={handleChange}
              />

              <div className="speaker-form-actions">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit">
                  {editingId ? "Update Speaker" : "Create Speaker"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SpeakerManagement;
