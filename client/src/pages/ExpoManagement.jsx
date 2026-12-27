
import { useEffect, useState } from "react";
import {
  getAllExpos,
  createExpo,
  updateExpo,
  deleteExpo,
} from "../services/api";
import "./ExpoManagement.css";

const emptyForm = {
  title: "",
  description: "",
  venue: "",
  location: "",
  startDate: "",
  endDate: "",
  registrationDeadline: "",
  status: "draft",
};

const formatDate = (date) => {
  if (!date) return "";
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().slice(0, 10);
};

function ExpoManagement() {
  const [expos, setExpos] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Fetch all Expos
  const loadExpos = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllExpos();
      setExpos(data.expos || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpos();
  }, []);

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Open Create Form
  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Open Edit Form
  const openEditForm = (expo) => {
    setForm({
      title: expo.title || "",
      description: expo.description || "",
      venue: expo.venue || "",
      location: expo.location || "",
      startDate: formatDate(expo.startDate),
      endDate: formatDate(expo.endDate),
      registrationDeadline: formatDate(expo.registrationDeadline),
      status: expo.status || "draft",
    });

    setEditingId(expo._id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Create or Update Expo
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError("End date cannot be before start date.");
      setSaving(false);
      return;
    }

    if (
      form.registrationDeadline &&
      new Date(form.registrationDeadline) > new Date(form.startDate)
    ) {
      setError("Registration deadline cannot be after expo start date.");
      setSaving(false);
      return;
    }

    const expoData = {
      title: form.title.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      location: form.location.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      registrationDeadline: form.registrationDeadline || null,
    };

    try {
      if (editingId) {
        await updateExpo(editingId, {
          ...expoData,
          status: form.status,
        });

        setSuccess("Expo updated successfully.");
      } else {
        await createExpo(expoData);
        setSuccess("Expo created successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);

      await loadExpos();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Update Expo Status Directly From Table
  const handleStatusChange = async (id, newStatus) => {
    setUpdatingStatusId(id);
    setError("");
    setSuccess("");

    try {
      await updateExpo(id, { status: newStatus });

      setSuccess(
        `Expo status successfully changed to ${newStatus}.`
      );

      await loadExpos();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Delete Expo
  const handleDelete = async (id, title) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteExpo(id);
      setSuccess("Expo deleted successfully.");
      await loadExpos();
    } catch (err) {
      setError(err.message);
    }
  };

  // Search and Status Filter
  const filteredExpos = expos.filter((expo) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      expo.title?.toLowerCase().includes(searchText) ||
      expo.venue?.toLowerCase().includes(searchText) ||
      expo.location?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "all" || expo.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Close Form
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  return (
    <section className="expo-management">
      <div className="expo-heading">
        <div>
          <h2>Expo Management</h2>
          <p>Create, update and manage all EventSphere expos.</p>
        </div>

        <button
          className="expo-primary-button"
          onClick={openCreateForm}
        >
          + Create New Expo
        </button>
      </div>

      {error && (
        <div className="expo-alert expo-error">
          {error}
        </div>
      )}

      {success && (
        <div className="expo-alert expo-success">
          {success}
        </div>
      )}

      {/* Create and Edit Form */}
      {showForm && (
        <div className="expo-form-card">
          <div className="expo-form-heading">
            <h3>{editingId ? "Edit Expo" : "Create New Expo"}</h3>

            <button
              type="button"
              className="expo-close-button"
              onClick={closeForm}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="expo-form-grid">
              <div className="expo-field">
                <label>Expo Title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter expo title"
                  required
                />
              </div>

              <div className="expo-field">
                <label>Venue *</label>
                <input
                  name="venue"
                  value={form.venue}
                  onChange={handleChange}
                  placeholder="Enter venue"
                  required
                />
              </div>

              <div className="expo-field expo-full-width">
                <label>Location *</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Enter complete location"
                  required
                />
              </div>

              <div className="expo-field expo-full-width">
                <label>Description *</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe this expo"
                  rows="4"
                  required
                />
              </div>

              <div className="expo-field">
                <label>Start Date *</label>
                <input
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="expo-field">
                <label>End Date *</label>
                <input
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  onChange={handleChange}
                  min={form.startDate || undefined}
                  required
                />
              </div>

              <div className="expo-field">
                <label>Registration Deadline</label>
                <input
                  type="date"
                  name="registrationDeadline"
                  value={form.registrationDeadline}
                  onChange={handleChange}
                  max={form.startDate || undefined}
                />
              </div>

              {editingId && (
                <div className="expo-field">
                  <label>Expo Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              )}
            </div>

            <div className="expo-form-actions">
              <button
                type="button"
                className="expo-secondary-button"
                onClick={closeForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="expo-primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Expo"
                    : "Create Expo"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search and Filter */}
      <div className="expo-toolbar">
        <input
          type="search"
          placeholder="Search by title, venue or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>

        <button
          className="expo-secondary-button"
          onClick={loadExpos}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {/* Expo Table */}
      <div className="expo-table-card">
        <div className="expo-table-heading">
          <h3>All Expos</h3>
          <span>{filteredExpos.length} expos found</span>
        </div>

        {loading ? (
          <p className="expo-empty">Loading expos...</p>
        ) : filteredExpos.length === 0 ? (
          <p className="expo-empty">No expos found.</p>
        ) : (
          <div className="expo-table-wrapper">
            <table className="expo-table">
              <thead>
                <tr>
                  <th>Expo Details</th>
                  <th>Venue</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredExpos.map((expo) => (
                  <tr key={expo._id}>
                    <td>
                      <strong>{expo.title}</strong>
                      <small>{expo.location}</small>
                    </td>

                    <td>{expo.venue}</td>

                    <td>
                      {new Date(expo.startDate).toLocaleDateString()}
                    </td>

                    <td>
                      {new Date(expo.endDate).toLocaleDateString()}
                    </td>

                    <td>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "7px",
                          minWidth: "115px",
                        }}
                      >
                        <span
                          className={`expo-status status-${expo.status}`}
                        >
                          {expo.status}
                        </span>

                        <select
                          aria-label={`Change status for ${expo.title}`}
                          value={expo.status}
                          disabled={updatingStatusId === expo._id}
                          onChange={(e) =>
                            handleStatusChange(
                              expo._id,
                              e.target.value
                            )
                          }
                          style={{
                            width: "100%",
                            padding: "6px",
                            border: "1px solid #d1d5db",
                            borderRadius: "5px",
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="completed">Completed</option>
                        </select>

                        {updatingStatusId === expo._id && (
                          <small>Updating...</small>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="expo-row-actions">
                        <button
                          className="expo-edit-button"
                          onClick={() => openEditForm(expo)}
                        >
                          Edit
                        </button>

                        <button
                          className="expo-delete-button"
                          onClick={() =>
                            handleDelete(expo._id, expo.title)
                          }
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
      </div>
    </section>
  );
}

export default ExpoManagement;
