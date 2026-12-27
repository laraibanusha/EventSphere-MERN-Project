import { useCallback, useEffect, useState } from "react";

import {
  getAllApplications,
  updateApplicationStatus,
  downloadAdminApplicationDocument,
} from "../services/api";

import "./ApplicationManagement.css";

function formatDocumentSize(size) {
  const bytes = Number(size);

  if (!Number.isFinite(bytes) || bytes < 0 || size == null) {
    return "Not available";
  }

  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${bytes} bytes`;
}

function formatDocumentDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getDocumentId(documentItem) {
  return (
    documentItem._id ||
    documentItem.id ||
    documentItem.documentId
  );
}

function getDocumentType(documentItem) {
  const fileName = String(
    documentItem.originalName || ""
  ).toLowerCase();

  if (
    documentItem.mimeType === "application/pdf" ||
    fileName.endsWith(".pdf")
  ) {
    return "PDF";
  }

  if (
    documentItem.mimeType === "image/jpeg" ||
    fileName.endsWith(".jpg") ||
    fileName.endsWith(".jpeg")
  ) {
    return "JPG";
  }

  if (
    documentItem.mimeType === "image/png" ||
    fileName.endsWith(".png")
  ) {
    return "PNG";
  }

  return "FILE";
}

function ApplicationManagement() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [remarks, setRemarks] = useState({});
  const [filter, setFilter] = useState("all");

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllApplications();

      const list = Array.isArray(data)
        ? data
        : data.applications || data.data?.applications || [];

      setApplications(list);
    } catch (err) {
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleStatusUpdate = async (application, status) => {
    const id = application._id || application.id;

    if (!id) {
      setError(
        "Application ID is missing. Cannot update this application."
      );
      return;
    }

    const defaultRemark =
      status === "approved"
        ? "Application approved."
        : "Application rejected.";

    const adminRemarks =
      (remarks[id] || "").trim() || defaultRemark;

    setUpdatingId(id);
    setError("");
    setSuccess("");

    try {
      await updateApplicationStatus(
        id,
        status,
        adminRemarks
      );

      setSuccess(`Application ${status} successfully.`);

      await loadApplications();
    } catch (err) {
      setError(
        err.message || "Unable to update application status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const handleDocumentDownload = async (
    application,
    documentItem
  ) => {
    const applicationId =
      application._id || application.id;

    const documentId =
      getDocumentId(documentItem);

    if (!applicationId || !documentId) {
      setError(
        "Application ID or Document ID is missing."
      );
      return;
    }

    const downloadKey =
      `${applicationId}-${documentId}`;

    setDownloadingId(downloadKey);
    setError("");
    setSuccess("");

    try {
      await downloadAdminApplicationDocument(
        applicationId,
        documentId,
        documentItem.originalName || "document"
      );

      setSuccess("Document download started.");
    } catch (err) {
      setError(
        err.message || "Unable to download document."
      );
    } finally {
      setDownloadingId("");
    }
  };

  const filteredApplications = applications.filter(
    (application) => {
      if (filter === "all") return true;

      return (
        String(application.status || "pending")
          .toLowerCase() === filter
      );
    }
  );

  const getName = (value, fallback = "Not provided") => {
    if (!value) return fallback;

    if (typeof value === "string") {
      return value;
    }

    return (
      value.name ||
      value.companyName ||
      value.title ||
      fallback
    );
  };

  if (loading) {
    return (
      <div className="application-management">
        <p className="application-loading">
          Loading applications...
        </p>
      </div>
    );
  }

  return (
    <div className="application-management">
      <div className="application-heading">
        <div>
          <h2>Exhibitor Applications</h2>

          <p>
            Review submitted applications, supporting
            documents and approve or reject participation
            requests.
          </p>
        </div>

        <button
          type="button"
          className="application-refresh"
          onClick={loadApplications}
          disabled={
            loading ||
            Boolean(updatingId) ||
            Boolean(downloadingId)
          }
        >
          Refresh
        </button>
      </div>

      {/* APPLICATION SUMMARY */}

      <div className="application-summary">
        <div>
          <span>Total</span>
          <strong>{applications.length}</strong>
        </div>

        <div>
          <span>Pending</span>

          <strong>
            {
              applications.filter(
                (a) =>
                  (a.status || "pending").toLowerCase() ===
                  "pending"
              ).length
            }
          </strong>
        </div>

        <div>
          <span>Approved</span>

          <strong>
            {
              applications.filter(
                (a) =>
                  (a.status || "").toLowerCase() === "approved"
              ).length
            }
          </strong>
        </div>

        <div>
          <span>Rejected</span>

          <strong>
            {
              applications.filter(
                (a) =>
                  (a.status || "").toLowerCase() === "rejected"
              ).length
            }
          </strong>
        </div>
      </div>

      {/* ALERT MESSAGES */}

      {error && (
        <div
          className="application-alert application-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="application-alert application-success"
          role="status"
        >
          {success}
        </div>
      )}

      {/* APPLICATION FILTER */}

      <div className="application-filter-row">
        <label htmlFor="application-status-filter">
          Filter applications
        </label>

        <select
          id="application-status-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">
            All Applications
          </option>

          <option value="pending">
            Pending
          </option>

          <option value="approved">
            Approved
          </option>

          <option value="rejected">
            Rejected
          </option>
        </select>
      </div>

      {/* APPLICATION LIST */}

      {filteredApplications.length === 0 ? (
        <div className="application-empty">
          No applications found for this filter.
        </div>
      ) : (
        <div className="application-list">
          {filteredApplications.map((application) => {
            const id = application._id || application.id;

            const status = String(
              application.status || "pending"
            ).toLowerCase();

            const exhibitor =
              application.exhibitor || application.user;

            const expo = application.expo;

            const documents = Array.isArray(
              application.documents
            )
              ? application.documents
              : [];

            return (
              <article
                className="application-card"
                key={id}
              >
                {/* APPLICATION HEADER */}

                <div className="application-card-top">
                  <div>
                    <h3>
                      {application.companyName ||
                        getName(
                          exhibitor,
                          "Unknown exhibitor"
                        )}
                    </h3>

                    <p className="application-expo-name">
                      {getName(
                        expo,
                        "Expo information unavailable"
                      )}
                    </p>
                  </div>

                  <span
                    className={`application-status status-${status}`}
                  >
                    {status}
                  </span>
                </div>

                {/* APPLICATION DETAILS */}

                <div className="application-details-grid">
                  <div>
                    <span>Exhibitor</span>

                    <strong>
                      {getName(exhibitor, "Unknown")}
                    </strong>
                  </div>

                  <div>
                    <span>Email</span>

                    <strong>
                      {exhibitor?.email || "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Venue</span>

                    <strong>
                      {expo?.venue || "Not provided"}
                    </strong>
                  </div>

                  <div>
                    <span>Submitted</span>

                    <strong>
                      {application.createdAt
                        ? new Date(
                            application.createdAt
                          ).toLocaleString()
                        : "Not available"}
                    </strong>
                  </div>
                </div>

                {/* APPLICATION DESCRIPTION */}

                <div className="application-description">
                  <h4>Application Description</h4>

                  <p>
                    {application.applicationDescription ||
                      "No description provided."}
                  </p>
                </div>

                {/* SUPPORTING DOCUMENTS */}

                <div className="application-documents-section">
                  <div className="application-documents-heading">
                    <div>
                      <h4>Supporting Documents</h4>

                      <p>
                        Review documents submitted by the exhibitor.
                      </p>
                    </div>

                    <span className="application-documents-count">
                      {documents.length}{" "}
                      {documents.length === 1
                        ? "Document"
                        : "Documents"}
                    </span>
                  </div>

                  {documents.length === 0 ? (
                    <div className="application-documents-empty">
                      <span>No Supporting Documents</span>

                      <p>
                        The exhibitor has not uploaded any
                        supporting documents for this application.
                      </p>
                    </div>
                  ) : (
                    <div className="application-documents-list">
                      {documents.map(
                        (documentItem, index) => {
                          const documentId =
                            getDocumentId(documentItem);

                          const downloadKey =
                            `${id}-${documentId}`;

                          const documentType =
                            getDocumentType(documentItem);

                          return (
                            <div
                              className="application-document-card"
                              key={
                                documentId ||
                                `${id}-document-${index}`
                              }
                            >
                              <div
                                className={`application-document-icon document-type-${documentType.toLowerCase()}`}
                                aria-hidden="true"
                              >
                                {documentType}
                              </div>

                              <div className="application-document-information">
                                <h5>
                                  {documentItem.originalName ||
                                    "Document"}
                                </h5>

                                <div className="application-document-meta">
                                  <span>
                                    <strong>Size:</strong>{" "}
                                    {formatDocumentSize(
                                      documentItem.size
                                    )}
                                  </span>

                                  <span>
                                    <strong>Uploaded:</strong>{" "}
                                    {formatDocumentDate(
                                      documentItem.uploadedAt
                                    )}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="application-download-button"
                                onClick={() =>
                                  handleDocumentDownload(
                                    application,
                                    documentItem
                                  )
                                }
                                disabled={
                                  loading ||
                                  Boolean(updatingId) ||
                                  Boolean(downloadingId) ||
                                  !documentId
                                }
                              >
                                {downloadingId === downloadKey
                                  ? "Downloading..."
                                  : "↓ Download"}
                              </button>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>

                {/* PREVIOUS ADMIN REMARKS */}

                {application.adminRemarks && (
                  <div className="application-remarks-existing">
                    <strong>
                      Previous admin remarks:
                    </strong>{" "}

                    {application.adminRemarks}
                  </div>
                )}

                {/* APPLICATION REVIEW ACTIONS */}

                {status === "pending" ? (
                  <div className="application-review-actions">
                    <label htmlFor={`remarks-${id}`}>
                      Admin remarks (optional)
                    </label>

                    <textarea
                      id={`remarks-${id}`}
                      rows="2"
                      placeholder="Write a note for the exhibitor..."
                      value={remarks[id] || ""}
                      onChange={(e) =>
                        setRemarks((previous) => ({
                          ...previous,
                          [id]: e.target.value,
                        }))
                      }
                    />

                    <div className="application-action-buttons">
                      <button
                        type="button"
                        className="approve-application"
                        onClick={() =>
                          handleStatusUpdate(
                            application,
                            "approved"
                          )
                        }
                        disabled={
                          Boolean(updatingId) ||
                          Boolean(downloadingId)
                        }
                      >
                        {updatingId === id
                          ? "Updating..."
                          : "Approve Application"}
                      </button>

                      <button
                        type="button"
                        className="reject-application"
                        onClick={() =>
                          handleStatusUpdate(
                            application,
                            "rejected"
                          )
                        }
                        disabled={
                          Boolean(updatingId) ||
                          Boolean(downloadingId)
                        }
                      >
                        Reject Application
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="application-final-note">
                    This application has already been reviewed.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ApplicationManagement;