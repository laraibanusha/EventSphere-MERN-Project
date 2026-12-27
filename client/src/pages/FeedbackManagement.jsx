import { useEffect, useState } from "react";
import { getAllFeedback, deleteAdminFeedback } from "../services/api";
import "./FeedbackManagement.css";

function FeedbackManagement() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getAllFeedback();
      setFeedback(data.feedback || []);
    } catch (err) {
      setError(err.message || "Failed to fetch feedback");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  const handleDelete = async (item) => {
    if (!window.confirm("Are you sure you want to delete this feedback?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");
      await deleteAdminFeedback(item._id);
      setFeedback((current) =>
        current.filter((entry) => entry._id !== item._id)
      );
      setSuccess("Feedback deleted successfully.");
    } catch (err) {
      setError(err.message || "Failed to delete feedback");
    }
  };

  const filteredFeedback = feedback.filter((item) => {
    const searchText = search.toLowerCase();

    return (
      item.attendee?.name?.toLowerCase().includes(searchText) ||
      item.attendee?.email?.toLowerCase().includes(searchText) ||
      item.expo?.title?.toLowerCase().includes(searchText) ||
      item.comment?.toLowerCase().includes(searchText)
    );
  });

  const averageRating = feedback.length
    ? (
        feedback.reduce((total, item) => total + item.rating, 0) /
        feedback.length
      ).toFixed(2)
    : "0.00";

  return (
    <div className="feedback-management">
      <div className="feedback-heading">
        <div>
          <h2>Feedback Management</h2>
          <p>Review feedback submitted by expo attendees.</p>
        </div>
        <button onClick={fetchFeedback} disabled={loading}>
          Refresh
        </button>
      </div>

      <div className="feedback-stats">
        <div className="feedback-stat-card">
          <span>Total Feedback</span>
          <strong>{feedback.length}</strong>
        </div>
        <div className="feedback-stat-card">
          <span>Average Rating</span>
          <strong>{averageRating} / 5</strong>
        </div>
      </div>

      {error && <p className="feedback-message error">{error}</p>}
      {success && <p className="feedback-message success">{success}</p>}

      <input
        className="feedback-search"
        type="search"
        placeholder="Search attendee, expo or comment..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <p className="feedback-empty">Loading feedback...</p>
      ) : filteredFeedback.length === 0 ? (
        <p className="feedback-empty">No feedback found.</p>
      ) : (
        <div className="feedback-list">
          {filteredFeedback.map((item) => (
            <article className="feedback-card" key={item._id}>
              <div className="feedback-card-top">
                <div>
                  <h3>{item.expo?.title || "Unknown Expo"}</h3>
                  <p>
                    {item.attendee?.name || "Unknown Attendee"}
                    {" · "}
                    {item.attendee?.email || "No email"}
                  </p>
                </div>
                <strong className="feedback-rating">Rating: {item.rating}/5</strong>
              </div>

              <p className="feedback-comment">{item.comment}</p>

              <div className="feedback-card-bottom">
                <span>
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString()
                    : "Date unavailable"}
                </span>
                <button
                  className="feedback-delete"
                  onClick={() => handleDelete(item)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default FeedbackManagement;

