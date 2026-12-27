
import { useEffect, useState } from "react";
import { getAllExhibitors } from "../services/api";
import "./ExhibitorManagement.css";

function ExhibitorManagement() {
  const [exhibitors, setExhibitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedExhibitor, setSelectedExhibitor] = useState(null);

  // Load All Exhibitors
  const loadExhibitors = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllExhibitors();
      setExhibitors(data.exhibitors || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExhibitors();
  }, []);

  // Search Exhibitors
  const filteredExhibitors = exhibitors.filter((exhibitor) => {
    const companyName = exhibitor.profile?.companyName || "";
    const name = exhibitor.name || "";
    const email = exhibitor.email || "";
    const industry = exhibitor.profile?.industry || "";

    const searchValue = search.toLowerCase();

    return (
      name.toLowerCase().includes(searchValue) ||
      email.toLowerCase().includes(searchValue) ||
      companyName.toLowerCase().includes(searchValue) ||
      industry.toLowerCase().includes(searchValue)
    );
  });

  const profileCount = exhibitors.filter(
    (exhibitor) => exhibitor.profile
  ).length;

  const noProfileCount = exhibitors.length - profileCount;

  return (
    <div className="exhibitor-management">
      <div className="exhibitor-heading">
        <div>
          <h2>Exhibitor Management</h2>
          <p>Manage registered exhibitors and their company profiles.</p>
        </div>

        <button
          className="exhibitor-refresh-button"
          onClick={loadExhibitors}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <div className="exhibitor-alert error">
          {error}
        </div>
      )}

      <div className="exhibitor-stats">
        <div className="exhibitor-stat-card">
          <h3>Total Exhibitors</h3>
          <h2>{exhibitors.length}</h2>
        </div>

        <div className="exhibitor-stat-card">
          <h3>Profiles Completed</h3>
          <h2>{profileCount}</h2>
        </div>

        <div className="exhibitor-stat-card">
          <h3>Profiles Pending</h3>
          <h2>{noProfileCount}</h2>
        </div>
      </div>

      <div className="exhibitor-toolbar">
        <input
          type="text"
          placeholder="Search by name, email, company or industry..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <span>
          Showing {filteredExhibitors.length} of {exhibitors.length}
        </span>
      </div>

      {loading ? (
        <div className="exhibitor-message">
          Loading exhibitors...
        </div>
      ) : filteredExhibitors.length === 0 ? (
        <div className="exhibitor-message">
          No exhibitors found.
        </div>
      ) : (
        <div className="exhibitor-table-wrapper">
          <table className="exhibitor-table">
            <thead>
              <tr>
                <th>Exhibitor</th>
                <th>Email</th>
                <th>Company</th>
                <th>Industry</th>
                <th>Profile</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredExhibitors.map((exhibitor) => (
                <tr key={exhibitor._id}>
                  <td>{exhibitor.name}</td>

                  <td>{exhibitor.email}</td>

                  <td>
                    {exhibitor.profile?.companyName || "Not Added"}
                  </td>

                  <td>
                    {exhibitor.profile?.industry || "Not Added"}
                  </td>

                  <td>
                    <span
                      className={`exhibitor-profile-status ${
                        exhibitor.profile ? "completed" : "pending"
                      }`}
                    >
                      {exhibitor.profile ? "Completed" : "Pending"}
                    </span>
                  </td>

                  <td>
                    <button
                      className="exhibitor-view-button"
                      onClick={() => setSelectedExhibitor(exhibitor)}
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

      {/* Exhibitor Details Modal */}
      {selectedExhibitor && (
        <div
          className="exhibitor-modal-overlay"
          onClick={() => setSelectedExhibitor(null)}
        >
          <div
            className="exhibitor-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="exhibitor-modal-header">
              <h2>Exhibitor Details</h2>

              <button
                onClick={() => setSelectedExhibitor(null)}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="exhibitor-detail-content">
              <h3>Account Information</h3>

              <p>
                <strong>Name:</strong>{" "}
                {selectedExhibitor.name}
              </p>

              <p>
                <strong>Email:</strong>{" "}
                {selectedExhibitor.email}
              </p>

              <p>
                <strong>Registered:</strong>{" "}
                {new Date(
                  selectedExhibitor.createdAt
                ).toLocaleDateString()}
              </p>

              <hr />

              <h3>Company Information</h3>

              {selectedExhibitor.profile ? (
                <>
                  <p>
                    <strong>Company:</strong>{" "}
                    {selectedExhibitor.profile.companyName}
                  </p>

                  <p>
                    <strong>Industry:</strong>{" "}
                    {selectedExhibitor.profile.industry}
                  </p>

                  <p>
                    <strong>Description:</strong>{" "}
                    {selectedExhibitor.profile.description}
                  </p>

                  <p>
                    <strong>Website:</strong>{" "}
                    {selectedExhibitor.profile.website || "Not Provided"}
                  </p>

                  <p>
                    <strong>Phone:</strong>{" "}
                    {selectedExhibitor.profile.phone}
                  </p>

                  <p>
                    <strong>Address:</strong>{" "}
                    {selectedExhibitor.profile.address}
                  </p>
                </>
              ) : (
                <p>This exhibitor has not created a company profile yet.</p>
              )}
            </div>

            <button
              className="exhibitor-close-button"
              onClick={() => setSelectedExhibitor(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExhibitorManagement;
