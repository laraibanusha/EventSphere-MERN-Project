import { useEffect, useRef, useState } from "react";
import {
  attendeeLogin,
  attendeeSignup,
  getPublishedExposForAttendee,
  getAttendeeExpoSchedule,
  getMyExpoRegistrations,
  registerForExpo,
  cancelExpoRegistration,
  forgotPassword,
  createAttendeeSupportTicket,
  getMyAttendeeSupportTickets,
  getAttendeeExhibitorDirectory,
  getAttendeeExhibitorDetails,
  getAttendeeSessions,
  getMySessionRegistrations,
  registerForSession,
  cancelSessionRegistration,
  addExpoBookmark,
  getMyExpoBookmarks,
  removeExpoBookmark,
  addSessionBookmark,
  getMySessionBookmarks,
  removeSessionBookmark,
  createExpoReminder,
  getMyExpoReminders,
  updateExpoReminder,
  deleteExpoReminder,
  createSessionReminder,
  getMySessionReminders,
  updateSessionReminder,
  deleteSessionReminder,
} from "../services/api";

import "./AttendeeSchedule.css";

const directoryInitialFilters = {
  search: "",
  industry: "",
  expoId: "",
};

const getDirectoryUrl = (value) => {
  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
};

function DirectoryImage({ src, alt, fallback, className }) {
  const [failed, setFailed] = useState(false);
  const safeUrl = getDirectoryUrl(src);

  return (
    <div className={className}>
      {safeUrl && !failed ? (
        <img
          src={safeUrl}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span>{fallback}</span>
      )}
    </div>
  );
}

function AttendeeExhibitorDirectory({ expos, formatDate }) {
  const [filters, setFilters] = useState(directoryInitialFilters);

  const [query, setQuery] = useState({
    ...directoryInitialFilters,
    page: 1,
    limit: 24,
  });

  const [directory, setDirectory] = useState(null);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadDirectory = async () => {
      setDirectoryLoading(true);
      setDirectoryError("");
      setDirectory(null);

      try {
        const data = await getAttendeeExhibitorDirectory({
          ...query,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setDirectory(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setDirectoryError(
            err.message || "Unable to load the exhibitor directory."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setDirectoryLoading(false);
        }
      }
    };

    loadDirectory();

    return () => controller.abort();
  }, [query, refreshKey]);

  useEffect(() => {
    if (!selectedProfileId) return;

    const controller = new AbortController();

    const loadProfile = async () => {
      setProfileLoading(true);
      setProfileError("");
      setSelectedProfile(null);

      try {
        const data = await getAttendeeExhibitorDetails(
          selectedProfileId,
          {
            expoId: query.expoId,
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          if (!data.exhibitor) {
            throw new Error("Exhibitor profile is unavailable.");
          }

          setSelectedProfile(data.exhibitor);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setProfileError(
            err.message || "Unable to load exhibitor details."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setProfileLoading(false);
        }
      }
    };

    loadProfile();

    return () => controller.abort();
  }, [selectedProfileId, query.expoId, profileRefreshKey]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();

    setQuery({
      search: filters.search.trim(),
      industry: filters.industry.trim(),
      expoId: filters.expoId,
      page: 1,
      limit: 24,
    });
  };

  const handleClearFilters = () => {
    setFilters(directoryInitialFilters);

    setQuery({
      ...directoryInitialFilters,
      page: 1,
      limit: 24,
    });
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > (directory?.totalPages || 0)) {
      return;
    }

    setQuery((previous) => ({
      ...previous,
      page,
    }));
  };

  const handleViewProfile = (profileId) => {
    setSelectedProfile(null);
    setProfileError("");
    setProfileLoading(true);
    setSelectedProfileId(profileId);
  };

  const handleBackToDirectory = () => {
    setSelectedProfileId("");
    setSelectedProfile(null);
    setProfileError("");
    setProfileLoading(false);
  };

  const formatPrice = (price) => {
    const value = Number(price);

    if (!Number.isFinite(value)) {
      return "Price unavailable";
    }

    return `Rs. ${value.toLocaleString("en-PK", {
      maximumFractionDigits: 2,
    })}`;
  };

  const exhibitors = directory?.exhibitors || [];
  const totalExhibitors = directory?.totalExhibitors || 0;
  const totalPages = directory?.totalPages || 0;

  if (selectedProfileId) {
    return (
      <div className="attendee-directory">
        <section className="attendee-section">
          <button
            type="button"
            className="directory-secondary-button directory-back-button"
            onClick={handleBackToDirectory}
          >
            ← Back to Exhibitor Directory
          </button>

          {profileLoading ? (
            <div className="attendee-empty" role="status">
              Loading company profile...
            </div>
          ) : profileError ? (
            <>
              <p className="attendee-error" role="alert">
                {profileError}
              </p>

              <button
                type="button"
                className="directory-primary-button"
                onClick={() =>
                  setProfileRefreshKey((previous) => previous + 1)
                }
              >
                Try Again
              </button>
            </>
          ) : selectedProfile ? (
            <>
              <div className="directory-company-header">
                <DirectoryImage
                  key={`${selectedProfile._id}-${selectedProfile.logo}`}
                  className="directory-company-logo"
                  src={selectedProfile.logo}
                  alt={`${selectedProfile.companyName} logo`}
                  fallback={
                    (selectedProfile.companyName || "C")
                      .charAt(0)
                      .toUpperCase()
                  }
                />

                <div className="directory-company-name">
                  <h2>{selectedProfile.companyName}</h2>

                  <span className="directory-industry-badge">
                    {selectedProfile.industry || "Industry not specified"}
                  </span>
                </div>

                <span className="published-badge">
                  Approved Exhibitor
                </span>
              </div>

              <div className="directory-company-description">
                <h3>About the Company</h3>

                <p>
                  {selectedProfile.description ||
                    "No company description available."}
                </p>

                {getDirectoryUrl(selectedProfile.website) && (
                  <a
                    className="directory-website-link"
                    href={getDirectoryUrl(selectedProfile.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Visit Company Website ↗
                  </a>
                )}
              </div>

              <div className="directory-profile-stats">
                <div>
                  <span>Approved Expos</span>
                  <strong>{selectedProfile.totalExpos || 0}</strong>
                </div>

                <div>
                  <span>Reserved Booths</span>
                  <strong>{selectedProfile.totalBooths || 0}</strong>
                </div>

                <div>
                  <span>Active Products</span>
                  <strong>{selectedProfile.totalProducts || 0}</strong>
                </div>
              </div>
            </>
          ) : null}
        </section>

        {!profileLoading && !profileError && selectedProfile && (
          <>
            <section className="attendee-section">
              <div className="section-heading">
                <div>
                  <h2>Expo Participation & Booths</h2>
                  <p>
                    Find this company at its approved published expos.
                  </p>
                </div>

                <span className="schedule-count">
                  {selectedProfile.totalExpos || 0} Expos
                </span>
              </div>

              {(selectedProfile.expos || []).length === 0 ? (
                <div className="attendee-empty">
                  <h3>No Expo Participation</h3>
                  <p>No approved published expos are available.</p>
                </div>
              ) : (
                <div className="directory-participation-list">
                  {selectedProfile.expos.map((expo) => (
                    <article
                      key={expo._id}
                      className="directory-participation-card"
                    >
                      <div className="directory-participation-heading">
                        <h3>{expo.title}</h3>

                        <span className="published-badge">
                          Approved
                        </span>
                      </div>

                      <div className="directory-expo-meta">
                        <p>
                          <strong>Venue:</strong>{" "}
                          {expo.venue || "Not specified"}
                        </p>

                        <p>
                          <strong>Location:</strong>{" "}
                          {expo.location || "Not specified"}
                        </p>

                        <p>
                          <strong>Start Date:</strong>{" "}
                          {formatDate(expo.startDate)}
                        </p>

                        <p>
                          <strong>End Date:</strong>{" "}
                          {formatDate(expo.endDate)}
                        </p>
                      </div>

                      <div className="directory-booth-list">
                        <h4>Reserved Booths</h4>

                        {(expo.booths || []).length === 0 ? (
                          <p className="directory-no-booth">
                            No booth reserved for this expo yet.
                          </p>
                        ) : (
                          <div className="directory-booth-grid">
                            {expo.booths.map((booth) => (
                              <div
                                className="directory-booth-card"
                                key={booth._id}
                              >
                                <div className="directory-booth-heading">
                                  <strong>{booth.boothNumber}</strong>

                                  <span
                                    className={`directory-booth-status ${
                                      booth.status === "booked"
                                        ? "directory-booked"
                                        : "directory-reserved"
                                    }`}
                                  >
                                    {booth.status}
                                  </span>
                                </div>

                                <p>
                                  <strong>Size:</strong>{" "}
                                  {booth.size || "Not specified"}
                                </p>

                                <p>
                                  <strong>Floor Position:</strong>{" "}
                                  {booth.isPositioned
                                    ? `Row ${booth.floorRow}, Column ${booth.floorColumn}`
                                    : "Not Positioned"}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="attendee-section">
              <div className="section-heading">
                <div>
                  <h2>Products & Services</h2>

                  <p>
                    Explore the company's active product catalogue.
                  </p>
                </div>

                <span className="schedule-count">
                  {selectedProfile.totalProducts || 0} Products
                </span>
              </div>

              {(selectedProfile.products || []).length === 0 ? (
                <div className="attendee-empty">
                  <h3>No Products Available</h3>
                  <p>
                    This exhibitor has not published any active products.
                  </p>
                </div>
              ) : (
                <div className="directory-product-grid">
                  {selectedProfile.products.map((product) => (
                    <article
                      className="directory-product-card"
                      key={product._id}
                    >
                      <DirectoryImage
                        key={`${product._id}-${product.image}`}
                        className="directory-product-image"
                        src={product.image}
                        alt={product.name}
                        fallback="No image available"
                      />

                      <div className="directory-product-content">
                        <span className="directory-industry-badge">
                          {product.category || "Uncategorized"}
                        </span>

                        <h3>{product.name}</h3>

                        <p>
                          {product.description ||
                            "No description available."}
                        </p>

                        <div className="directory-product-footer">
                          <strong>{formatPrice(product.price)}</strong>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="attendee-directory">
      <section className="attendee-section">
        <div className="section-heading">
          <div>
            <h2>Exhibitor Directory</h2>
            <p>
              Discover companies participating in published expos,
              explore their booths, products and services.
            </p>
          </div>

          <button
            type="button"
            className="directory-secondary-button"
            onClick={() => setRefreshKey((previous) => previous + 1)}
            disabled={directoryLoading}
          >
            {directoryLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <form
          className="directory-filter-form"
          onSubmit={handleSearch}
        >
          <div className="directory-filter-grid">
            <div className="directory-field">
              <label htmlFor="directorySearch">Search Company</label>

              <input
                id="directorySearch"
                name="search"
                type="search"
                placeholder="Enter company name"
                value={filters.search}
                onChange={handleFilterChange}
                maxLength={100}
              />
            </div>

            <div className="directory-field">
              <label htmlFor="directoryIndustry">Industry</label>

              <input
                id="directoryIndustry"
                name="industry"
                type="text"
                placeholder="e.g. Sports, Technology"
                value={filters.industry}
                onChange={handleFilterChange}
                maxLength={100}
              />
            </div>

            <div className="directory-field">
              <label htmlFor="directoryExpo">Filter by Expo</label>

              <select
                id="directoryExpo"
                name="expoId"
                value={filters.expoId}
                onChange={handleFilterChange}
              >
                <option value="">All Published Expos</option>

                {expos.map((expo) => (
                  <option value={expo._id} key={expo._id}>
                    {expo.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="directory-filter-actions">
            <button
              type="submit"
              className="directory-primary-button"
              disabled={directoryLoading}
            >
              {directoryLoading ? "Searching..." : "Search Exhibitors"}
            </button>

            <button
              type="button"
              className="directory-secondary-button"
              onClick={handleClearFilters}
              disabled={directoryLoading}
            >
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      <section className="attendee-section">
        <div className="section-heading">
          <div>
            <h2>Participating Exhibitors</h2>
          </div>

          {!directoryLoading && !directoryError && (
            <span className="schedule-count">
              {totalExhibitors}{" "}
              {totalExhibitors === 1 ? "Exhibitor" : "Exhibitors"}
            </span>
          )}
        </div>

        {directoryLoading ? (
          <div className="attendee-empty" role="status">
            Loading exhibitors...
          </div>
        ) : directoryError ? (
          <>
            <p className="attendee-error" role="alert">
              {directoryError}
            </p>

            <button
              type="button"
              className="directory-primary-button"
              onClick={() =>
                setRefreshKey((previous) => previous + 1)
              }
            >
              Try Again
            </button>
          </>
        ) : exhibitors.length === 0 ? (
          <div className="attendee-empty">
            <h3>No Exhibitors Found</h3>

            <p>
              Try changing your search or clearing the selected filters.
            </p>

            <button
              type="button"
              className="directory-secondary-button"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="directory-exhibitor-grid">
            {exhibitors.map((exhibitor) => (
              <article
                className="directory-exhibitor-card"
                key={exhibitor._id}
              >
                <div className="directory-exhibitor-top">
                  <DirectoryImage
                    key={`${exhibitor._id}-${exhibitor.logo}`}
                    src={exhibitor.logo}
                    alt={`${exhibitor.companyName} logo`}
                    fallback={
                      (exhibitor.companyName || "C")
                        .charAt(0)
                        .toUpperCase()
                    }
                    className="directory-company-logo"
                  />

                  <div className="directory-company-name">
                    <h3>{exhibitor.companyName}</h3>

                    <span className="directory-industry-badge">
                      {exhibitor.industry || "Industry not specified"}
                    </span>
                  </div>
                </div>

                <p className="directory-card-description">
                  {exhibitor.description ||
                    "No company description available."}
                </p>

                <div className="directory-card-stats">
                  <div>
                    <span>Approved Expos</span>
                    <strong>{exhibitor.totalExpos || 0}</strong>
                  </div>

                  <div>
                    <span>Reserved Booths</span>
                    <strong>{exhibitor.totalBooths || 0}</strong>
                  </div>
                </div>

                <div className="directory-card-expos">
                  <h4>Participating Expos</h4>

                  {(exhibitor.expos || []).map((expo) => (
                    <div
                      className="directory-card-expo"
                      key={expo._id}
                    >
                      <strong>{expo.title}</strong>

                      <span>
                        {(expo.booths || []).length > 0
                          ? `Booths: ${expo.booths
                              .map((booth) => booth.boothNumber)
                              .join(", ")}`
                          : "No booth reserved yet"}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="directory-primary-button directory-view-button"
                  onClick={() => handleViewProfile(exhibitor._id)}
                >
                  View Company Profile →
                </button>
              </article>
            ))}
          </div>
        )}

        {!directoryLoading &&
          !directoryError &&
          totalPages > 1 && (
            <div className="directory-pagination">
              <button
                type="button"
                className="directory-secondary-button"
                disabled={query.page <= 1}
                onClick={() => handlePageChange(query.page - 1)}
              >
                ← Previous
              </button>

              <span>
                Page {query.page} of {totalPages}
              </span>

              <button
                type="button"
                className="directory-secondary-button"
                disabled={query.page >= totalPages}
                onClick={() => handlePageChange(query.page + 1)}
              >
                Next →
              </button>
            </div>
          )}
      </section>
    </div>
  );
}

function AttendeeSessionCard({
  session,
  registration = null,
  formatDate,
  actionLoading,
  actionsDisabled,
  onRegister,
  onCancel,
  planner,
}) {
  const capacity = Math.max(0, Number(session.capacity) || 0);

  const registeredCount = Math.max(
    0,
    Number(session.registeredCount) || 0
  );

  const remainingSeats = Math.max(
    0,
    capacity - registeredCount
  );

  const isFull = session.isFull ?? remainingSeats === 0;

  const isRegistered = Boolean(
    registration || session.isRegistered
  );

  const registrationId =
    registration?._id || session.registrationId;

  const sessionUnavailable =
    !session._id || session.status !== "scheduled";

  const canRegister =
    !isRegistered &&
    !isFull &&
    !sessionUnavailable &&
    session.canRegister !== false;

  const activities = session.schedules || [];
  const speakers = session.speakers || [];

  const activityTypes = new Set(
    activities.map((activity) => activity.type)
  );

  if (session.type) {
    activityTypes.add(session.type);
  }

  if (activityTypes.size === 0 && session._id) {
    activityTypes.add("session");
  }

  const actionId = session._id || registrationId;

  return (
    <article className="attendee-session-card">
      <div className="session-card-top">
        <div className="session-type-list">
          {Array.from(activityTypes).map((type) => (
            <span
              className={`session-activity-badge ${
                type === "workshop" ? "session-workshop-badge" : ""
              }`}
              key={type}
            >
              {type}
            </span>
          ))}
        </div>

        <div className="session-status-list">
          {isRegistered && (
            <span className="registered-status">
              ✓ Registered
            </span>
          )}

          {sessionUnavailable ? (
            <span className="session-unavailable-badge">
              {session.status || "Unavailable"}
            </span>
          ) : isFull ? (
            <span className="session-full-badge">
              Session Full
            </span>
          ) : (
            <span className="session-available-badge">
              Seats Available
            </span>
          )}
        </div>
      </div>

      <h3>{session.title || "Session unavailable"}</h3>

      <p className="session-card-expo">
        {session.expo?.title || "Expo information unavailable"}
      </p>

      {session.description && (
        <p className="session-card-description">
          {session.description}
        </p>
      )}

      {session._id && (
        <>
          <div className="session-info-grid">
            <div>
              <span>Session Date</span>
              <strong>{formatDate(session.date)}</strong>
            </div>

            <div>
              <span>Session Time</span>
              <strong>
                {session.startTime || "Not specified"}
                {" – "}
                {session.endTime || "Not specified"}
              </strong>
            </div>

            <div>
              <span>Expo Venue</span>
              <strong>
                {session.expo?.venue || "Not specified"}
              </strong>
            </div>

            {activities.length === 0 && (
              <div>
                <span>Session Location</span>
                <strong>
                  {session.location || "Not specified"}
                </strong>
              </div>
            )}
          </div>

          {activities.length > 0 && (
            <div className="session-linked-activities">
              <h4>Scheduled Activities</h4>

              {activities.map((activity) => (
                <div
                  className="session-linked-activity"
                  key={activity._id}
                >
                  <span
                    className={`session-activity-badge ${
                      activity.type === "workshop"
                        ? "session-workshop-badge"
                        : ""
                    }`}
                  >
                    {activity.type || "Session"}
                  </span>

                  <strong>{activity.title}</strong>

                  <p>
                    {formatDate(activity.date)}{" | "}
                    {activity.startTime || "Not specified"}
                    {" – "}
                    {activity.endTime || "Not specified"}
                  </p>

                  <p>
                    <strong>Location:</strong>{" "}
                    {activity.location || "Not specified"}
                  </p>
                </div>
              ))}

              {activities.length > 1 && (
                <p className="session-shared-registration-note">
                  These activities share one session registration
                  and seat capacity.
                </p>
              )}
            </div>
          )}

          {speakers.length > 0 && (
            <div className="session-speaker-list">
              <h4>Speakers</h4>

              {speakers.map((speaker) => (
                <div
                  className="session-speaker-card"
                  key={speaker._id}
                >
                  <DirectoryImage
                    key={`${speaker._id}-${speaker.image}`}
                    className="session-speaker-photo"
                    src={speaker.image}
                    alt={speaker.name || "Speaker"}
                    fallback={
                      (speaker.name || "S")
                        .charAt(0)
                        .toUpperCase()
                    }
                  />

                  <div className="session-speaker-details">
                    <strong>{speaker.name}</strong>

                    {speaker.designation && (
                      <p>{speaker.designation}</p>
                    )}

                    {speaker.company && (
                      <p>{speaker.company}</p>
                    )}

                    {speaker.bio && (
                      <details className="session-speaker-bio">
                        <summary>About Speaker</summary>
                        <p>{speaker.bio}</p>
                      </details>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="session-capacity-box">
            <div className="session-capacity-heading">
              <h4>Seat Availability</h4>

              <strong
                className={
                  isFull
                    ? "session-seats-full"
                    : "session-seats-available"
                }
              >
                {remainingSeats} Seats Left
              </strong>
            </div>

            <progress
              className={`session-capacity-progress ${
                isFull ? "session-capacity-full" : ""
              }`}
              max={Math.max(capacity, 1)}
              value={Math.min(registeredCount, Math.max(capacity, 1))}
              aria-label={`${registeredCount} of ${capacity} seats registered`}
            />

            <div className="session-capacity-stats">
              <div>
                <span>Capacity</span>
                <strong>{capacity}</strong>
              </div>

              <div>
                <span>Registered</span>
                <strong>{registeredCount}</strong>
              </div>

              <div>
                <span>Remaining</span>
                <strong>{remainingSeats}</strong>
              </div>
            </div>
          </div>
        </>
      )}

      {!session._id && registration && (
        <p className="session-card-description">
          This session is no longer available. You can still cancel
          its existing registration.
        </p>
      )}

      <div className="session-card-actions">
        {isRegistered ? (
          <>
            <button
              type="button"
              className="session-disabled-button"
              disabled
            >
              Already Registered
            </button>

            <button
              type="button"
              className="session-cancel-button"
              disabled={actionsDisabled || !registrationId}
              onClick={() =>
                onCancel(registrationId, actionId)
              }
            >
              {actionLoading === actionId
                ? "Cancelling..."
                : "Cancel Registration"}
            </button>
          </>
        ) : (
          <button
            type="button"
            className={
              canRegister
                ? "session-register-button"
                : "session-disabled-button"
            }
            disabled={!canRegister || actionsDisabled}
            onClick={() => onRegister(session._id)}
          >
            {actionLoading === actionId
              ? "Registering..."
              : sessionUnavailable
                ? "Session Unavailable"
                : isFull
                  ? "Session Full"
                  : session.registrationStatus === "cancelled"
                    ? "Register Again"
                    : "Register for Session"}
          </button>
        )}
      </div>

      <PlannerActions
        kind="session"
        target={session}
        planner={planner}
        disabled={actionsDisabled}
      />
    </article>
  );
}

function AttendeeSessionRegistration({
  activeView,
  expos,
  formatDate,
  onCountChange,
  onNavigate,
  planner,
}) {
  const [sessions, setSessions] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);

  const [selectedExpoId, setSelectedExpoId] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [sessionSearch, setSessionSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [sessionsError, setSessionsError] = useState("");
  const [registrationsError, setRegistrationsError] = useState("");

  const [actionLoading, setActionLoading] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const showMyRegistrations = activeView === "mySessions";

  useEffect(() => {
    const controller = new AbortController();

    const loadSessionData = async () => {
      setLoading(true);
      setSessionsError("");
      setRegistrationsError("");

      const [
        sessionsResult,
        registrationsResult,
      ] = await Promise.allSettled([
        getAttendeeSessions("", {
          signal: controller.signal,
        }),
        getMySessionRegistrations({
          signal: controller.signal,
        }),
      ]);

      if (controller.signal.aborted) return;

      if (sessionsResult.status === "fulfilled") {
        setSessions(sessionsResult.value.sessions || []);
      } else {
        setSessions([]);

        setSessionsError(
          sessionsResult.reason?.message ||
            "Unable to load sessions and workshops."
        );
      }

      if (registrationsResult.status === "fulfilled") {
        const list = registrationsResult.value.registrations || [];

        setMyRegistrations(list);
        onCountChange(list.length);
      } else {
        setMyRegistrations([]);
        onCountChange(null);

        setRegistrationsError(
          registrationsResult.reason?.message ||
            "Unable to load session registrations."
        );
      }

      setLoading(false);
    };

    loadSessionData();

    return () => controller.abort();
  }, [refreshKey, onCountChange]);

  const handleRefresh = () => {
    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  };

  const handleClearFilters = () => {
    setSelectedExpoId("");
    setSelectedType("all");
    setSessionSearch("");
  };

  const handleSessionRegister = async (sessionId) => {
    if (!sessionId || loading || actionLoading) return;

    setActionLoading(sessionId);
    setActionError("");
    setActionSuccess("");

    try {
      const data = await registerForSession(sessionId);

      setActionSuccess(
        data.message || "Session registration successful."
      );
    } catch (err) {
      setActionError(
        err.message || "Unable to register for this session."
      );
    } finally {
      handleRefresh();
      setActionLoading("");
    }
  };

  const handleSessionCancel = async (
    registrationId,
    sessionId
  ) => {
    if (!registrationId || loading || actionLoading) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this session registration?"
    );

    if (!confirmed) return;

    setActionLoading(sessionId || registrationId);
    setActionError("");
    setActionSuccess("");

    try {
      const data = await cancelSessionRegistration(registrationId);

      setActionSuccess(
        data.message || "Session registration cancelled successfully."
      );
    } catch (err) {
      setActionError(
        err.message || "Unable to cancel session registration."
      );
    } finally {
      handleRefresh();
      setActionLoading("");
    }
  };

  const filteredSessions = sessions.filter((session) => {
    const sessionExpoId = session.expo?._id || session.expo;

    const expoMatches =
      !selectedExpoId ||
      String(sessionExpoId) === String(selectedExpoId);

    const typeMatches =
      selectedType === "all" ||
      session.type === selectedType ||
      (session.schedules || []).some(
        (activity) => activity.type === selectedType
      );

    const searchText = sessionSearch.trim().toLowerCase();

    const searchableText = [
      session.title,
      session.description,
      session.expo?.title,
      ...(session.speakers || []).map(
        (speaker) => speaker.name
      ),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const searchMatches =
      !searchText || searchableText.includes(searchText);

    return expoMatches && typeMatches && searchMatches;
  });

  const sessionMap = new Map(
    sessions.map((session) => [
      String(session._id),
      session,
    ])
  );

  const registeredSessionMap = new Map(
    myRegistrations
      .filter((registration) => registration.session)
      .map((registration) => [
        String(
          registration.session?._id || registration.session
        ),
        registration,
      ])
  );

  const actionsDisabled =
    loading || Boolean(actionLoading);

  return (
    <div className="attendee-session-module">
      {actionError && (
        <p className="attendee-error" role="alert">
          {actionError}
        </p>
      )}

      {actionSuccess && (
        <p className="attendee-success" role="status">
          {actionSuccess}
        </p>
      )}

      {!showMyRegistrations && (
        <>
          <section className="attendee-section">
            <div className="section-heading">
              <div>
                <h2>Sessions & Workshops</h2>
                <p>
                  Explore scheduled activities and reserve your seat.
                </p>
              </div>

              <button
                type="button"
                className="session-secondary-button"
                onClick={handleRefresh}
                disabled={actionsDisabled}
              >
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>

            <div className="session-filter-panel">
              <div className="session-filter-grid">
                <div className="session-filter-field">
                  <label htmlFor="sessionExpoFilter">
                    Select Expo
                  </label>

                  <select
                    id="sessionExpoFilter"
                    value={selectedExpoId}
                    onChange={(e) =>
                      setSelectedExpoId(e.target.value)
                    }
                  >
                    <option value="">
                      All Published Expos
                    </option>

                    {expos.map((expo) => (
                      <option
                        key={expo._id}
                        value={expo._id}
                      >
                        {expo.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="session-filter-field">
                  <label htmlFor="sessionTypeFilter">
                    Activity Type
                  </label>

                  <select
                    id="sessionTypeFilter"
                    value={selectedType}
                    onChange={(e) =>
                      setSelectedType(e.target.value)
                    }
                  >
                    <option value="all">All Activities</option>
                    <option value="session">Sessions</option>
                    <option value="workshop">Workshops</option>
                  </select>
                </div>

                <div className="session-filter-field">
                  <label htmlFor="sessionSearch">
                    Search
                  </label>

                  <input
                    id="sessionSearch"
                    type="search"
                    placeholder="Session or speaker name"
                    value={sessionSearch}
                    onChange={(e) =>
                      setSessionSearch(e.target.value)
                    }
                  />
                </div>
              </div>

              <button
                type="button"
                className="session-secondary-button"
                onClick={handleClearFilters}
              >
                Clear Filters
              </button>
            </div>
          </section>

          <section className="attendee-section">
            <div className="section-heading">
              <div>
                <h2>Scheduled Sessions</h2>
              </div>

              {!loading && !sessionsError && (
                <span className="schedule-count">
                  {filteredSessions.length}{" "}
                  {filteredSessions.length === 1
                    ? "Session"
                    : "Sessions"}
                </span>
              )}
            </div>

            {loading ? (
              <div className="attendee-empty" role="status">
                Loading sessions and workshops...
              </div>
            ) : sessionsError ? (
              <>
                <p className="attendee-error" role="alert">
                  {sessionsError}
                </p>

                <button
                  type="button"
                  className="session-secondary-button"
                  onClick={handleRefresh}
                >
                  Try Again
                </button>
              </>
            ) : (
              <>
                {registrationsError && (
                  <p className="attendee-error" role="alert">
                    {registrationsError}
                  </p>
                )}

                {sessions.length > 0 && (
                  <div className="session-overview-grid">
                    <div>
                      <span>Total Sessions</span>
                      <strong>{sessions.length}</strong>
                    </div>

                    <div>
                      <span>Available</span>
                      <strong>
                        {sessions.filter(
                          (session) => !session.isFull
                        ).length}
                      </strong>
                    </div>

                    <div>
                      <span>Full Sessions</span>
                      <strong>
                        {sessions.filter(
                          (session) => session.isFull
                        ).length}
                      </strong>
                    </div>

                    <div>
                      <span>My Registered Sessions</span>
                      <strong>
                        {sessions.filter(
                          (session) => session.isRegistered
                        ).length}
                      </strong>
                    </div>
                  </div>
                )}

                {filteredSessions.length === 0 ? (
                  <div className="attendee-empty">
                    <h3>No Sessions Found</h3>
                    <p>No sessions match the selected filters.</p>

                    <button
                      type="button"
                      className="session-secondary-button"
                      onClick={handleClearFilters}
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="attendee-session-grid">
                    {filteredSessions.map((session) => (
                      <AttendeeSessionCard
                        key={session._id}
                        session={session}
                        registration={
                          registeredSessionMap.get(String(session._id))
                        }
                        formatDate={formatDate}
                        actionLoading={actionLoading}
                        actionsDisabled={actionsDisabled}
                        onRegister={handleSessionRegister}
                        onCancel={handleSessionCancel}
                        planner={planner}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}

      {showMyRegistrations && (
        <section className="attendee-section">
          <div className="section-heading">
            <div>
              <h2>My Session Registrations</h2>
              <p>
                View and manage your registered sessions and workshops.
              </p>
            </div>

            <button
              type="button"
              className="session-secondary-button"
              onClick={handleRefresh}
              disabled={actionsDisabled}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="attendee-empty" role="status">
              Loading your session registrations...
            </div>
          ) : registrationsError ? (
            <>
              <p className="attendee-error" role="alert">
                {registrationsError}
              </p>

              <button
                type="button"
                className="session-secondary-button"
                onClick={handleRefresh}
              >
                Try Again
              </button>
            </>
          ) : myRegistrations.length === 0 ? (
            <div className="attendee-empty">
              <h3>No Session Registrations Yet</h3>

              <p>
                Register for a session or workshop to see it here.
              </p>

              <button
                type="button"
                className="session-register-button"
                onClick={() => onNavigate("sessions")}
              >
                Explore Sessions & Workshops
              </button>
            </div>
          ) : (
            <>
              {sessionsError && (
                <p className="attendee-error" role="alert">
                  Additional session details are unavailable.
                  Your registrations can still be managed.
                </p>
              )}

              <div className="session-registration-list-heading">
                <span className="schedule-count">
                  {myRegistrations.length}{" "}
                  {myRegistrations.length === 1
                    ? "Registration"
                    : "Registrations"}
                </span>
              </div>

              <div className="attendee-session-grid">
                {myRegistrations.map((registration) => {
                  const baseSession =
                    registration.session &&
                    typeof registration.session === "object"
                      ? registration.session
                      : {};

                  const session =
                    sessionMap.get(String(baseSession._id)) ||
                    baseSession;

                  return (
                    <AttendeeSessionCard
                      key={registration._id}
                      session={session}
                      registration={registration}
                      formatDate={formatDate}
                      actionLoading={actionLoading}
                      actionsDisabled={actionsDisabled}
                      onRegister={handleSessionRegister}
                      onCancel={handleSessionCancel}
                      planner={planner}
                    />
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

const plannerEmptyLists = {
  expoBookmarks: null,
  sessionBookmarks: null,
  expoReminders: null,
  sessionReminders: null,
};

const plannerTargetId = (target) =>
  typeof target === "string" ? target : target?._id;

function plannerDateInput(value) {
  if (!value) return "";

  const time = new Date(value).getTime();

  if (!Number.isFinite(time)) return "";

  return new Date(time + 5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
}

function plannerDateLabel(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function plannerEventStart(kind, target) {
  if (!target || typeof target !== "object") {
    return null;
  }

  if (kind === "expo") {
    if (!target.startDate) return null;

    const date = new Date(target.startDate);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (!target.date) return null;

  const date = new Date(target.date);

  const match = String(target.startTime || "")
    .trim()
    .match(/^(\d{1,2}):([0-5]\d)\s*(AM|PM)?$/i);

  if (Number.isNaN(date.getTime()) || !match) {
    return null;
  }

  let hours = Number(match[1]);

  const period = match[3]?.toUpperCase();

  if (period) {
    if (hours < 1 || hours > 12) return null;

    hours = hours % 12 + (period === "PM" ? 12 : 0);
  } else if (hours > 23) {
    return null;
  }

  const time =
    String(hours).padStart(2, "0") + ":" + match[2];

  return new Date(
    date.toISOString().slice(0, 10) +
      "T" +
      time +
      ":00+05:00"
  );
}

function plannerAvailable(kind, target) {
  if (!plannerTargetId(target)) return false;

  if (kind === "expo") {
    return !target.status || target.status === "published";
  }

  return (
    target.status === "scheduled" &&
    (!target.expo?.status || target.expo.status === "published")
  );
}

function plannerCanRemind(kind, target) {
  const start = plannerEventStart(kind, target);

  return (
    plannerAvailable(kind, target) &&
    start !== null &&
    start.getTime() > Date.now()
  );
}

function useAttendeePlanner(attendee, activeMenu, onNavigate) {
  const token = attendee
    ? localStorage.getItem("attendeeToken")
    : null;

  const [snapshot, setSnapshot] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyToken, setBusyToken] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [editor, setEditor] = useState(null);

  const actionRef = useRef(null);

  const current = snapshot?.token === token ? snapshot : null;
  const lists = current?.lists || plannerEmptyLists;

  const loading =
    Boolean(token) && (!current || current.loading);

  const busy = Boolean(token) && busyToken === token;

  useEffect(() => {
    if (!token) {
      setSnapshot(null);
      setFeedback(null);
      setEditor(null);
      return;
    }

    const controller = new AbortController();

    setSnapshot((previous) => ({
      token,
      loading: true,
      lists:
        previous?.token === token
          ? previous.lists
          : plannerEmptyLists,
      errors: [],
    }));

    const requests = [
      [
        "expoBookmarks",
        "Expo bookmarks",
        "bookmarks",
        getMyExpoBookmarks,
      ],
      [
        "sessionBookmarks",
        "Session bookmarks",
        "bookmarks",
        getMySessionBookmarks,
      ],
      [
        "expoReminders",
        "Expo reminders",
        "reminders",
        getMyExpoReminders,
      ],
      [
        "sessionReminders",
        "Session reminders",
        "reminders",
        getMySessionReminders,
      ],
    ];

    const load = async () => {
      const results = await Promise.allSettled(
        requests.map(([, , , request]) =>
          request({
            signal: controller.signal,
          })
        )
      );

      if (
        controller.signal.aborted ||
        localStorage.getItem("attendeeToken") !== token
      ) {
        return;
      }

      const nextLists = {};
      const errors = [];

      results.forEach((result, index) => {
        const [key, label, responseKey] = requests[index];

        const rows =
          result.status === "fulfilled"
            ? result.value[responseKey]
            : null;

        if (Array.isArray(rows)) {
          nextLists[key] = rows;
        } else {
          nextLists[key] = null;

          errors.push(
            label +
              ": " +
              (result.reason?.message || "Unable to load records.")
          );
        }
      });

      setSnapshot({
        token,
        loading: false,
        lists: nextLists,
        errors,
      });
    };

    load();

    return () => controller.abort();
  }, [token, refreshKey, activeMenu]);

  const refresh = () => {
    setSnapshot((previous) =>
      previous?.token === token
        ? {
            ...previous,
            loading: true,
          }
        : previous
    );

    setRefreshKey((previous) => previous + 1);
  };

  const execute = async (operation, closeEditor = false) => {
    if (
      !token ||
      loading ||
      actionRef.current?.token === token
    ) {
      return;
    }

    const action = { token };

    actionRef.current = action;

    setBusyToken(token);
    setFeedback(null);

    const isCurrent = () =>
      actionRef.current === action &&
      localStorage.getItem("attendeeToken") === token;

    try {
      const result = await operation();

      if (!isCurrent()) return;

      setFeedback({
        token,
        type: "success",
        message: result.message || "Saved successfully.",
      });

      if (closeEditor) {
        setEditor(null);
      }
    } catch (err) {
      if (!isCurrent()) return;

      setFeedback({
        token,
        type: "error",
        message: err.message || "Unable to complete the request.",
      });
    } finally {
      if (isCurrent()) {
        refresh();
        setBusyToken(null);
      }

      if (actionRef.current === action) {
        actionRef.current = null;
      }
    }
  };

  const bookmarkList = (kind) =>
    kind === "expo"
      ? lists.expoBookmarks
      : lists.sessionBookmarks;

  const findBookmark = (kind, target) => {
    const id = plannerTargetId(target);

    if (!id) return null;

    return (
      bookmarkList(kind)?.find(
        (row) =>
          String(plannerTargetId(row[kind])) === String(id)
      ) || null
    );
  };

  const removeBookmark = (kind, row) => {
    if (!row?._id || busy || loading) return;

    if (!window.confirm("Remove this bookmark?")) {
      return;
    }

    return execute(() =>
      kind === "expo"
        ? removeExpoBookmark(row._id)
        : removeSessionBookmark(row._id)
    );
  };

  const toggleBookmark = (kind, target) => {
    const id = plannerTargetId(target);
    const existing = findBookmark(kind, target);

    if (!id || !bookmarkList(kind) || busy || loading) {
      return;
    }

    if (existing) {
      return removeBookmark(kind, existing);
    }

    if (!plannerAvailable(kind, target)) {
      return;
    }

    return execute(() =>
      kind === "expo"
        ? addExpoBookmark(id)
        : addSessionBookmark(id)
    );
  };

  const openReminder = (kind, target, record = null) => {
    if (
      busy ||
      loading ||
      !plannerCanRemind(kind, target)
    ) {
      return;
    }

    const start = plannerEventStart(kind, target);

    const defaultTime = Math.max(
      Date.now() + 60000,
      start.getTime() - 30 * 60000
    );

    setFeedback(null);

    setEditor({
      token,
      kind,
      target,
      recordId: record?._id || "",
      initialDate: record
        ? plannerDateInput(record.reminderDate)
        : defaultTime < start.getTime()
          ? plannerDateInput(defaultTime)
          : "",
      initialMessage: record?.message || "",
    });

    onNavigate("reminders");
  };

  const saveReminder = (form, input, message) => {
    if (
      !form ||
      form.token !== token ||
      busy ||
      loading
    ) {
      return;
    }

    const date = new Date(input + ":00+05:00");
    const start = plannerEventStart(form.kind, form.target);

    if (
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input) ||
      Number.isNaN(date.getTime()) ||
      date.getTime() <= Date.now() ||
      !start ||
      date.getTime() >= start.getTime()
    ) {
      setFeedback({
        token,
        type: "error",
        message: "Choose a future reminder time before the event starts.",
      });

      return;
    }

    const reminderDate = date.toISOString();

    const text =
      message.trim() ||
      (form.kind === "expo"
        ? "Your expo is coming soon."
        : "Your session is coming soon.");

    return execute(() => {
      if (form.recordId) {
        const values = {
          reminderDate,
          message: text,
        };

        return form.kind === "expo"
          ? updateExpoReminder(form.recordId, values)
          : updateSessionReminder(form.recordId, values);
      }

      const id = plannerTargetId(form.target);

      return form.kind === "expo"
        ? createExpoReminder(id, reminderDate, text)
        : createSessionReminder(id, reminderDate, text);
    }, true);
  };

  const setReminderStatus = (kind, row, status) => {
    if (
      !row?._id ||
      row.status !== "active" ||
      busy ||
      loading
    ) {
      return;
    }

    if (!window.confirm(`Mark this reminder as ${status}?`)) {
      return;
    }

    return execute(() =>
      kind === "expo"
        ? updateExpoReminder(row._id, { status })
        : updateSessionReminder(row._id, { status })
    );
  };

  const removeReminder = (kind, row) => {
    if (!row?._id || busy || loading) return;

    if (!window.confirm("Delete this reminder?")) {
      return;
    }

    return execute(() =>
      kind === "expo"
        ? deleteExpoReminder(row._id)
        : deleteSessionReminder(row._id)
    );
  };

  const merged = (expoRows, sessionRows) => [
    ...(expoRows || []).map((row) => ({
      kind: "expo",
      row,
    })),
    ...(sessionRows || []).map((row) => ({
      kind: "session",
      row,
    })),
  ];

  return {
    lists,

    bookmarks: merged(
      lists.expoBookmarks,
      lists.sessionBookmarks
    ).sort(
      (a, b) =>
        new Date(b.row.createdAt) -
        new Date(a.row.createdAt)
    ),

    reminders: merged(
      lists.expoReminders,
      lists.sessionReminders
    ).sort(
      (a, b) =>
        new Date(a.row.reminderDate) -
        new Date(b.row.reminderDate)
    ),

    bookmarkCount:
      lists.expoBookmarks && lists.sessionBookmarks
        ? lists.expoBookmarks.length +
          lists.sessionBookmarks.length
        : null,

    reminderCount:
      lists.expoReminders && lists.sessionReminders
        ? lists.expoReminders.length +
          lists.sessionReminders.length
        : null,

    loading,
    busy,
    errors: current?.errors || [],
    feedback: feedback?.token === token ? feedback : null,
    editor: editor?.token === token ? editor : null,
    refresh,
    bookmarkList,
    findBookmark,
    toggleBookmark,
    removeBookmark,
    openReminder,
    saveReminder,
    closeEditor: () => setEditor(null),
    setReminderStatus,
    removeReminder,
    onNavigate,
  };
}

function PlannerActions({
  kind,
  target,
  planner,
  disabled = false,
}) {
  if (!plannerTargetId(target)) return null;

  const saved = planner.findBookmark(kind, target);

  const unavailable =
    disabled || planner.loading || planner.busy;

  return (
    <div className="attendee-planner-actions">
      <button
        type="button"
        className={`planner-button ${saved ? "planner-saved" : ""}`}
        aria-pressed={Boolean(saved)}
        disabled={
          unavailable ||
          !planner.bookmarkList(kind) ||
          (!saved && !plannerAvailable(kind, target))
        }
        onClick={() =>
          planner.toggleBookmark(kind, target)
        }
      >
        {saved ? "Bookmarked - Remove" : "Bookmark"}
      </button>

      <button
        type="button"
        className="planner-button"
        disabled={
          unavailable ||
          !plannerCanRemind(kind, target)
        }
        onClick={() =>
          planner.openReminder(kind, target)
        }
      >
        Set Reminder
      </button>
    </div>
  );
}

function PlannerReminderEditor({ form, planner }) {
  const [date, setDate] = useState(form.initialDate);
  const [message, setMessage] = useState(form.initialMessage);

  const start = plannerEventStart(
    form.kind,
    form.target
  );

  return (
    <section className="attendee-section attendee-planner">
      <div className="section-heading">
        <div>
          <h2>
            {form.recordId ? "Edit Reminder" : "Set Reminder"}
          </h2>

          <p>
            {form.target?.title || "Selected event"}
          </p>
        </div>
      </div>

      <form
        className="planner-form"
        onSubmit={(event) => {
          event.preventDefault();
          planner.saveReminder(form, date, message);
        }}
      >
        <label>
          Reminder Date & Time (PKT)

          <input
            type="datetime-local"
            value={date}
            onChange={(event) =>
              setDate(event.target.value)
            }
            min={plannerDateInput(new Date())}
            max={
              start
                ? plannerDateInput(
                    new Date(start.getTime() - 60000)
                  )
                : undefined
            }
            required
          />
        </label>

        {start && (
          <p>
            Event starts: {plannerDateLabel(start)} PKT
          </p>
        )}

        <label>
          Message

          <textarea
            value={message}
            onChange={(event) =>
              setMessage(event.target.value)
            }
            rows={3}
            maxLength={500}
            placeholder="Optional reminder message"
          />
        </label>

        <div className="attendee-planner-actions">
          <button
            type="submit"
            className="planner-button planner-primary"
            disabled={
              planner.busy ||
              planner.loading ||
              !date
            }
          >
            {planner.busy
              ? "Please wait..."
              : form.recordId
                ? "Update Reminder"
                : "Save Reminder"}
          </button>

          <button
            type="button"
            className="planner-button"
            disabled={planner.busy}
            onClick={planner.closeEditor}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

function plannerReminderGroup(row) {
  if (row.status === "completed") {
    return "completed";
  }

  if (row.status === "cancelled") {
    return "cancelled";
  }

  return new Date(row.reminderDate).getTime() <= Date.now()
    ? "past"
    : "upcoming";
}

function AttendeePlannerPage({
  view,
  planner,
  formatDate,
}) {
  const [kindFilter, setKindFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const reminders = view === "reminders";

  const rows =
    reminders
      ? planner.reminders
      : planner.bookmarks;

  const visible = rows.filter(({ kind, row }) => {
    const target = row[kind];

    const text = [
      target?.title,
      target?.expo?.title,
      target?.venue,
      target?.location,
      row.message,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return (
      (kindFilter === "all" || kindFilter === kind) &&
      (!reminders ||
        statusFilter === "all" ||
        plannerReminderGroup(row) === statusFilter) &&
      text.includes(search.trim().toLowerCase())
    );
  });

  const disabled = planner.busy || planner.loading;

  return (
    <section className="attendee-section attendee-planner">
      <div className="section-heading">
        <div>
          <h2>
            {reminders ? "My Reminders" : "My Bookmarks"}
          </h2>

          <p>
            {reminders
              ? "Manage your saved reminder times."
              : "Your saved expos, sessions and workshops."}
          </p>
        </div>

        <button
          type="button"
          className="planner-button"
          disabled={disabled}
          onClick={planner.refresh}
        >
          Refresh
        </button>
      </div>

      {reminders && (
        <div className="planner-summary">
          {[
            "upcoming",
            "past",
            "completed",
            "cancelled",
          ].map((group) => (
            <div key={group}>
              <span>{group}</span>

              <strong>
                {planner.reminderCount === null
                  ? "—"
                  : rows.filter(
                      ({ row }) =>
                        plannerReminderGroup(row) === group
                    ).length}
              </strong>
            </div>
          ))}
        </div>
      )}

      <div className="planner-filters">
        <label>
          Search

          <input
            type="search"
            value={search}
            placeholder="Search saved events"
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </label>

        <label>
          Event Type

          <select
            value={kindFilter}
            onChange={(event) =>
              setKindFilter(event.target.value)
            }
          >
            <option value="all">All Events</option>
            <option value="expo">Expos</option>
            <option value="session">
              Sessions & Workshops
            </option>
          </select>
        </label>

        {reminders && (
          <label>
            Status

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="all">All Reminders</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past / Due</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        )}
      </div>

      <div className="attendee-planner-actions planner-browse">
        <button
          type="button"
          className="planner-button"
          onClick={() => planner.onNavigate("expos")}
        >
          Explore Expos
        </button>

        <button
          type="button"
          className="planner-button"
          onClick={() => planner.onNavigate("sessions")}
        >
          Explore Sessions
        </button>

        <button
          type="button"
          className="planner-button"
          onClick={() => {
            setSearch("");
            setKindFilter("all");
            setStatusFilter("all");
          }}
        >
          Clear Filters
        </button>
      </div>

      {planner.errors.map((error) => (
        <p
          key={error}
          className="attendee-error"
          role="alert"
        >
          {error}
        </p>
      ))}

      {planner.loading ? (
        <p className="loading-message" role="status">
          Loading your saved events...
        </p>
      ) : visible.length === 0 ? (
        <div className="attendee-empty">
          <h3>
            {reminders
              ? "No Reminders Found"
              : "No Bookmarks Found"}
          </h3>

          <p>
            {planner.errors.length
              ? "Some records could not be loaded. Try Refresh."
              : "Explore events or change your filters to get started."}
          </p>
        </div>
      ) : (
        <div className="planner-grid">
          {visible.map(({ kind, row }) => {
            const target = row[kind];

            const group =
              reminders
                ? plannerReminderGroup(row)
                : "";

            const active = row.status === "active";

            return (
              <article
                className="planner-card"
                key={`${kind}-${row._id}`}
              >
                <div className="planner-card-top">
                  <span className="planner-badge">
                    {kind === "expo"
                      ? "Expo"
                      : "Session / Workshop"}
                  </span>

                  {reminders && (
                    <span
                      className={`planner-status planner-${group}`}
                    >
                      {group === "past" ? "Past / Due" : group}
                    </span>
                  )}
                </div>

                <h3>
                  {target?.title || "Event no longer available"}
                </h3>

                {kind === "session" && (
                  <p>{target?.expo?.title || ""}</p>
                )}

                {target?.description && (
                  <p>{target.description}</p>
                )}

                {target && (
                  <div className="planner-detail-grid">
                    <div>
                      <span>Date</span>

                      <strong>
                        {formatDate(
                          kind === "expo"
                            ? target.startDate
                            : target.date
                        )}
                      </strong>
                    </div>

                    <div>
                      <span>
                        {kind === "expo" ? "End Date" : "Time"}
                      </span>

                      <strong>
                        {kind === "expo"
                          ? formatDate(target.endDate)
                          : [target.startTime, target.endTime]
                              .filter(Boolean)
                              .join(" - ") || "Not available"}
                      </strong>
                    </div>

                    <div>
                      <span>Venue</span>

                      <strong>
                        {target.venue ||
                          target.location ||
                          target.expo?.venue ||
                          "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <span>Saved</span>

                      <strong>
                        {formatDate(row.createdAt)}
                      </strong>
                    </div>
                  </div>
                )}

                {reminders && (
                  <div className="planner-reminder-info">
                    <strong>
                      {plannerDateLabel(row.reminderDate)} PKT
                    </strong>

                    <p>{row.message}</p>

                    <small>Status: {row.status}</small>
                  </div>
                )}

                <div className="attendee-planner-actions">
                  {!reminders ? (
                    <>
                      <button
                        type="button"
                        className="planner-button"
                        disabled={
                          disabled ||
                          !plannerCanRemind(kind, target)
                        }
                        onClick={() =>
                          planner.openReminder(kind, target)
                        }
                      >
                        Set Reminder
                      </button>

                      <button
                        type="button"
                        className="planner-button planner-danger"
                        disabled={disabled}
                        onClick={() =>
                          planner.removeBookmark(kind, row)
                        }
                      >
                        Remove Bookmark
                      </button>
                    </>
                  ) : (
                    <>
                      {active && (
                        <>
                          <button
                            type="button"
                            className="planner-button"
                            disabled={
                              disabled ||
                              !plannerCanRemind(kind, target)
                            }
                            onClick={() =>
                              planner.openReminder(
                                kind,
                                target,
                                row
                              )
                            }
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="planner-button planner-saved"
                            disabled={disabled}
                            onClick={() =>
                              planner.setReminderStatus(
                                kind,
                                row,
                                "completed"
                              )
                            }
                          >
                            Mark Completed
                          </button>

                          <button
                            type="button"
                            className="planner-button"
                            disabled={disabled}
                            onClick={() =>
                              planner.setReminderStatus(
                                kind,
                                row,
                                "cancelled"
                              )
                            }
                          >
                            Cancel Reminder
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        className="planner-button planner-danger"
                        disabled={disabled}
                        onClick={() =>
                          planner.removeReminder(kind, row)
                        }
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function AttendeeSchedule() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signupName, setSignupName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const [attendee, setAttendee] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("attendeeUser")) || null;
    } catch {
      return null;
    }
  });

  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [expos, setExpos] = useState([]);
  const [selectedExpo, setSelectedExpo] = useState("");
  const [expoDetails, setExpoDetails] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [registrations, setRegistrations] = useState([]);

  const [sessionRegistrationCount, setSessionRegistrationCount] =
    useState(null);

  const [supportTickets, setSupportTickets] = useState([]);
  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportCategory, setSupportCategory] = useState("general");
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportSubmitLoading, setSupportSubmitLoading] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [supportSuccess, setSupportSuccess] = useState("");

  const [loading, setLoading] = useState(false);
  const [scheduleLoading, setScheduleLoading] = useState(false);

  const [registrationActionLoading, setRegistrationActionLoading] =
    useState(false);

  const [cancelLoadingId, setCancelLoadingId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const menuItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "▦",
    },
    {
      id: "expos",
      label: "Published Expos",
      icon: "▤",
    },
    {
      id: "registrations",
      label: "My Registrations",
      icon: "✓",
    },
    {
      id: "schedule",
      label: "Expo Schedule",
      icon: "◷",
    },
    {
      id: "directory",
      label: "Exhibitor Directory",
      icon: "▣",
    },
    {
      id: "sessions",
      label: "Sessions & Workshops",
      icon: "▥",
    },
    {
      id: "mySessions",
      label: "My Session Registrations",
      icon: "☑",
    },
    {
      id: "bookmarks",
      label: "My Bookmarks",
      icon: "★",
    },
    {
      id: "reminders",
      label: "My Reminders",
      icon: "◷",
    },
    {
      id: "support",
      label: "Support Tickets",
      icon: "✉",
    },
  ];

  const handleMenuChange = (menu) => {
    setActiveMenu(menu);
    setSidebarOpen(false);
    setError("");
    setSuccess("");
    setSupportError("");
    setSupportSuccess("");
  };

  const planner = useAttendeePlanner(
    attendee,
    activeMenu,
    handleMenuChange
  );

  const passwordEyeStyle = {
    position: "absolute",
    right: "12px",
    top: "0",
    width: "24px",
    minWidth: "24px",
    height: "46px",
    padding: 0,
    margin: 0,
    border: "none",
    background: "transparent",
    color: "#555",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
    zIndex: 2,
  };

  const PasswordEyeIcon = ({ visible }) => (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {!visible && <path d="m3 3 18 18" />}
    </svg>
  );

  const loadSupportTickets = async () => {
    setSupportLoading(true);
    setSupportError("");

    try {
      const data = await getMyAttendeeSupportTickets();

      setSupportTickets(data.tickets || []);
    } catch (err) {
      setSupportError(
        err.message || "Unable to load support tickets."
      );
    } finally {
      setSupportLoading(false);
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    setError("");

    try {
      const [expoData, registrationData] = await Promise.all([
        getPublishedExposForAttendee(),
        getMyExpoRegistrations(),
      ]);

      setExpos(expoData.expos || []);

      setRegistrations(
        registrationData.registrations || []
      );

      await loadSupportTickets();
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (localStorage.getItem("attendeeToken") && attendee) {
      loadDashboardData();
    }
  }, []);

  useEffect(() => {
    if (!attendee || activeMenu !== "dashboard") {
      return;
    }

    const controller = new AbortController();

    const loadSessionRegistrationCount = async () => {
      try {
        const data = await getMySessionRegistrations({
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setSessionRegistrationCount(
            (data.registrations || []).length
          );
        }
      } catch {
        if (!controller.signal.aborted) {
          setSessionRegistrationCount(null);
        }
      }
    };

    loadSessionRegistrationCount();

    return () => controller.abort();
  }, [attendee, activeMenu]);

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await attendeeLogin(
        email.trim(),
        password
      );

      setAttendee(data.user);
      setPassword("");
      setShowPassword(false);
      setActiveMenu("dashboard");
      setSuccess("Login successful!");

      await loadDashboardData();
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    setLoading(true);

    try {
      const data = await attendeeSignup(
        signupName.trim(),
        email.trim(),
        password
      );

      setAttendee(data.user);
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setSignupName("");
      setActiveMenu("dashboard");

      setSuccess(
        "Account created successfully! Welcome to EventSphere."
      );

      await loadDashboardData();
    } catch (err) {
      setError(err.message || "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    setLoading(true);

    try {
      const data = await forgotPassword(email.trim());

      setSuccess(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSwitch = () => {
    setShowSignup((previous) => !previous);
    setShowForgotPassword(false);
    setEmail("");
    setPassword("");
    setSignupName("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError("");
    setSuccess("");
  };

  const handleForgotPasswordSwitch = () => {
    setShowForgotPassword(true);
    setShowSignup(false);
    setPassword("");
    setShowPassword(false);
    setError("");
    setSuccess("");
  };

  const handleBackToLogin = () => {
    setShowForgotPassword(false);
    setShowSignup(false);
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError("");
    setSuccess("");
  };

  const handleExpoChange = async (e) => {
    const expoId = e.target.value;

    setSelectedExpo(expoId);
    setSchedules([]);
    setExpoDetails(null);
    setError("");
    setSuccess("");

    if (!expoId) return;

    setScheduleLoading(true);

    try {
      const data = await getAttendeeExpoSchedule(expoId);

      setExpoDetails(data.expo);
      setSchedules(data.schedules || []);
      setSuccess("Expo schedule loaded successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setScheduleLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!selectedExpo) {
      setError("Please select an Expo first.");
      return;
    }

    setRegistrationActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await registerForExpo(selectedExpo);

      setSuccess(
        data.message || "Expo registration successful!"
      );

      const registrationData = await getMyExpoRegistrations();

      setRegistrations(
        registrationData.registrations || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistrationActionLoading(false);
    }
  };

  const handleCancelRegistration = async (registrationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this Expo registration?"
    );

    if (!confirmed) return;

    setCancelLoadingId(registrationId);
    setError("");
    setSuccess("");

    try {
      const data = await cancelExpoRegistration(registrationId);

      setSuccess(
        data.message || "Registration cancelled successfully."
      );

      const registrationData = await getMyExpoRegistrations();

      setRegistrations(
        registrationData.registrations || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCancelLoadingId("");
    }
  };

  const handleSupportTicketSubmit = async (e) => {
    e.preventDefault();

    setSupportError("");
    setSupportSuccess("");

    if (supportSubject.trim().length < 5) {
      setSupportError(
        "Subject must contain at least 5 characters."
      );
      return;
    }

    if (supportMessage.trim().length < 10) {
      setSupportError(
        "Message must contain at least 10 characters."
      );
      return;
    }

    setSupportSubmitLoading(true);

    try {
      const data = await createAttendeeSupportTicket({
        subject: supportSubject.trim(),
        message: supportMessage.trim(),
        category: supportCategory,
      });

      setSupportSuccess(
        data.message ||
          "Your support ticket has been submitted successfully."
      );

      setSupportSubject("");
      setSupportMessage("");
      setSupportCategory("general");

      await loadSupportTickets();
    } catch (err) {
      setSupportError(
        err.message || "Unable to submit your support ticket."
      );
    } finally {
      setSupportSubmitLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("attendeeToken");
    localStorage.removeItem("attendeeUser");

    setAttendee(null);
    setActiveMenu("dashboard");
    setSidebarOpen(false);
    setExpos([]);
    setSelectedExpo("");
    setExpoDetails(null);
    setSchedules([]);
    setRegistrations([]);
    setSessionRegistrationCount(null);

    setSupportTickets([]);
    setSupportSubject("");
    setSupportMessage("");
    setSupportCategory("general");
    setSupportError("");
    setSupportSuccess("");

    setEmail("");
    setPassword("");
    setSignupName("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowSignup(false);
    setShowForgotPassword(false);
    setError("");
    setSuccess("");
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-PK", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTicketDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const selectedExpoRegistration = registrations.find(
    (registration) => {
      const registrationExpoId =
        registration.expo?._id || registration.expo;

      return (
        String(registrationExpoId) === String(selectedExpo)
      );
    }
  );

  const groupedSchedules = schedules.reduce((groups, schedule) => {
    const dateKey = new Date(schedule.date).toDateString();

    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }

    groups[dateKey].push(schedule);

    return groups;
  }, {});

  if (!attendee) {
    return (
      <div className="attendee-login-page">
        <div className="attendee-login-decoration">
          <span className="decoration-circle circle-one"></span>
          <span className="decoration-circle circle-two"></span>
        </div>

        <form
          className="attendee-login-card"
          onSubmit={
            showForgotPassword
              ? handleForgotPassword
              : showSignup
                ? handleSignup
                : handleLogin
          }
        >
          <div className="login-brand-icon">ES</div>

          <h1>EventSphere</h1>

          <p className="attendee-subtitle">
            Attendee Schedule Portal
          </p>

          <div className="login-divider"></div>

          <h2 className="attendee-auth-heading">
            {showForgotPassword
              ? "Forgot Password?"
              : showSignup
                ? "Create Your Account"
                : "Welcome Back"}
          </h2>

          {showForgotPassword && (
            <p>
              Enter your registered email address. We will send you a
              password reset link if an attendee account exists.
            </p>
          )}

          {showSignup && (
            <>
              <label htmlFor="attendeeName">
                Full Name
              </label>

              <input
                id="attendeeName"
                type="text"
                placeholder="Enter your full name"
                value={signupName}
                onChange={(e) =>
                  setSignupName(e.target.value)
                }
                minLength={2}
                maxLength={100}
                required
              />
            </>
          )}

          <label htmlFor="attendeeEmail">
            Email Address
          </label>

          <input
            id="attendeeEmail"
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSuccess("");
              setError("");
            }}
            required
          />

          {!showForgotPassword && (
            <>
              <label htmlFor="attendeePassword">
                Password
              </label>

              <div style={{ position: "relative", width: "100%" }}>
                <input
                  id="attendeePassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  minLength={6}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    paddingRight: "45px",
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  style={passwordEyeStyle}
                >
                  <PasswordEyeIcon visible={showPassword} />
                </button>
              </div>
            </>
          )}

          {showSignup && (
            <>
              <label htmlFor="attendeeConfirmPassword">
                Confirm Password
              </label>

              <div style={{ position: "relative", width: "100%" }}>
                <input
                  id="attendeeConfirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  minLength={6}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    paddingRight: "45px",
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) => !previous
                    )
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  style={passwordEyeStyle}
                >
                  <PasswordEyeIcon
                    visible={showConfirmPassword}
                  />
                </button>
              </div>
            </>
          )}

          {!showSignup && !showForgotPassword && (
            <div style={{ textAlign: "right", marginTop: "10px" }}>
              <button
                type="button"
                onClick={handleForgotPasswordSwitch}
                disabled={loading}
                style={{
                  border: "none",
                  background: "none",
                  color: "#2563eb",
                  cursor: "pointer",
                  fontWeight: "bold",
                  padding: "5px 0",
                }}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {error && (
            <p className="attendee-error">{error}</p>
          )}

          {success && (
            <p className="attendee-success">{success}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : showForgotPassword
                ? "Send Reset Link"
                : showSignup
                  ? "Create Attendee Account"
                  : "Login to Your Account"}
          </button>

          {showForgotPassword ? (
            <div className="attendee-auth-switch">
              <button
                type="button"
                className="attendee-auth-switch-button"
                onClick={handleBackToLogin}
                disabled={loading}
              >
                Back to Login
              </button>
            </div>
          ) : (
            <div className="attendee-auth-switch">
              <span>
                {showSignup
                  ? "Already have an account?"
                  : "Don't have an account?"}
              </span>

              <button
                type="button"
                className="attendee-auth-switch-button"
                onClick={handleAuthSwitch}
                disabled={loading}
              >
                {showSignup
                  ? "Login Here"
                  : "Create New Account"}
              </button>
            </div>
          )}

          <p className="attendee-login-note">
            Only registered attendee accounts can access this portal.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="attendee-page attendee-dashboard-layout">
      <aside
        className={`attendee-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="attendee-sidebar-brand">
          <div className="brand-icon">ES</div>

          <div>
            <h2>EventSphere</h2>
            <p>Attendee Portal</p>
          </div>
        </div>

        <nav
          className="attendee-sidebar-nav"
          aria-label="Attendee menu"
        >
          <div className="attendee-sidebar-label">
            MAIN MENU
          </div>

          {menuItems.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`attendee-sidebar-link ${
                activeMenu === item.id ? "active" : ""
              }`}
              onClick={() => handleMenuChange(item.id)}
              aria-current={
                activeMenu === item.id ? "page" : undefined
              }
            >
              <span className="attendee-sidebar-icon">
                {item.icon}
              </span>

              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="attendee-sidebar-bottom">
          <button
            type="button"
            className="attendee-sidebar-logout"
            onClick={handleLogout}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="attendee-sidebar-overlay"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="attendee-content-area">
        <header className="attendee-header">
          <div className="attendee-brand">
            <button
              type="button"
              className="attendee-menu-toggle"
              onClick={() =>
                setSidebarOpen((previous) => !previous)
              }
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
            >
              ☰
            </button>

            <div>
              <h1>
                {menuItems.find(
                  (item) => item.id === activeMenu
                )?.label}
              </h1>

              <p>Attendee Portal</p>
            </div>
          </div>

          <div className="attendee-header-user">
            <div className="user-avatar">
              {(attendee.name || "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="user-information">
              <span className="user-welcome">
                Welcome back
              </span>

              <strong>
                {attendee.name || "Attendee"}
              </strong>
            </div>
          </div>
        </header>

        <main className="attendee-main">
          {error && (
            <p className="attendee-error">{error}</p>
          )}

          {success && (
            <p className="attendee-success">{success}</p>
          )}

          {planner.feedback && (
            <p
              className={
                planner.feedback.type === "error"
                  ? "attendee-error"
                  : "attendee-success"
              }
              role={
                planner.feedback.type === "error"
                  ? "alert"
                  : "status"
              }
            >
              {planner.feedback.message}
            </p>
          )}

          {activeMenu === "dashboard" && (
            <>
              <section className="attendee-hero">
                <div className="hero-content">
                  <span className="hero-label">
                    ATTENDEE DASHBOARD
                  </span>

                  <h2>Discover. Connect. Experience.</h2>

                  <p>
                    Explore upcoming expos, discover interesting sessions
                    and plan your event experience.
                  </p>
                </div>

                <div
                  className="hero-decoration"
                  aria-hidden="true"
                >
                  <div className="hero-decoration-circle">
                    ES
                  </div>
                </div>
              </section>

              <section className="attendee-overview attendee-overview-with-sessions attendee-overview-with-planner">
                <div className="overview-card">
                  <div className="overview-icon expo-icon">
                    ▦
                  </div>

                  <div>
                    <span>Published Expos</span>
                    <strong>{expos.length}</strong>
                  </div>
                </div>

                <div className="overview-card">
                  <div className="overview-icon schedule-icon">
                    ✓
                  </div>

                  <div>
                    <span>My Registrations</span>
                    <strong>{registrations.length}</strong>
                  </div>
                </div>

                <div className="overview-card">
                  <div className="overview-icon workshop-overview-icon">
                    ▥
                  </div>

                  <div>
                    <span>My Session Registrations</span>

                    <strong>
                      {sessionRegistrationCount ?? "—"}
                    </strong>
                  </div>
                </div>

                <div className="overview-card">
                  <div className="overview-icon session-icon">
                    ✉
                  </div>

                  <div>
                    <span>Support Tickets</span>
                    <strong>{supportTickets.length}</strong>
                  </div>
                </div>

                <div className="overview-card">
                  <div
                    className="overview-icon expo-icon"
                    aria-hidden="true"
                  >
                    ★
                  </div>

                  <div>
                    <span>My Bookmarks</span>
                    <strong>
                      {planner.bookmarkCount ?? "—"}
                    </strong>
                  </div>
                </div>

                <div className="overview-card">
                  <div
                    className="overview-icon schedule-icon"
                    aria-hidden="true"
                  >
                    ◷
                  </div>

                  <div>
                    <span>My Reminders</span>
                    <strong>
                      {planner.reminderCount ?? "—"}
                    </strong>
                  </div>
                </div>
              </section>

              {loading && (
                <p className="loading-message">
                  Loading dashboard...
                </p>
              )}

              <section className="attendee-section">
                <div className="section-heading">
                  <div>
                    <span className="section-eyebrow">
                      QUICK ACCESS
                    </span>

                    <h2>Explore Your Portal</h2>
                    <p>Select a section to continue.</p>
                  </div>
                </div>

                <div className="attendee-quick-links">
                  {menuItems
                    .filter(
                      (item) => item.id !== "dashboard"
                    )
                    .map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className="attendee-quick-link"
                        onClick={() =>
                          handleMenuChange(item.id)
                        }
                      >
                        <span>{item.icon}</span>
                        {item.label}
                        <span>→</span>
                      </button>
                    ))}
                </div>
              </section>
            </>
          )}

          {activeMenu === "expos" && (
            <>
              <section className="attendee-section">
                <div className="section-heading">
                  <div>
                    <span className="section-eyebrow">
                      EXPLORE EVENTS
                    </span>

                    <h2>Published Expos</h2>

                    <p>
                      Select an Expo to view details and register.
                    </p>
                  </div>
                </div>

                <div className="attendee-expo-selector">
                  <label htmlFor="expoSelect">
                    Select Published Expo
                  </label>

                  <select
                    id="expoSelect"
                    value={selectedExpo}
                    onChange={handleExpoChange}
                    disabled={
                      loading ||
                      scheduleLoading ||
                      expos.length === 0
                    }
                  >
                    <option value="">
                      Choose an Expo
                    </option>

                    {expos.map((expo) => (
                      <option
                        key={expo._id}
                        value={expo._id}
                      >
                        {expo.title}
                      </option>
                    ))}
                  </select>

                  {(loading || scheduleLoading) && (
                    <p className="loading-message">
                      Loading, please wait...
                    </p>
                  )}

                  {!loading && expos.length === 0 && (
                    <p className="empty-message">
                      No published Expos are currently available.
                    </p>
                  )}
                </div>
              </section>

              {expoDetails && (
                <>
                  <section className="attendee-section expo-details-section">
                    <div className="section-heading">
                      <div>
                        <span className="section-eyebrow">
                          EXPO OVERVIEW
                        </span>

                        <h2>{expoDetails.title}</h2>

                        <p>{expoDetails.description}</p>
                      </div>

                      <span className="published-badge">
                        Published
                      </span>
                    </div>

                    <div className="attendee-expo-info">
                      <div className="expo-info-card">
                        <span className="info-icon">⌖</span>

                        <div>
                          <span>Venue</span>

                          <strong>
                            {expoDetails.venue || "Not specified"}
                          </strong>
                        </div>
                      </div>

                      <div className="expo-info-card">
                        <span className="info-icon">◎</span>

                        <div>
                          <span>Location</span>

                          <strong>
                            {expoDetails.location || "Not specified"}
                          </strong>
                        </div>
                      </div>

                      <div className="expo-info-card">
                        <span className="info-icon">◷</span>

                        <div>
                          <span>Start Date</span>

                          <strong>
                            {formatDate(expoDetails.startDate)}
                          </strong>
                        </div>
                      </div>

                      <div className="expo-info-card">
                        <span className="info-icon">◷</span>

                        <div>
                          <span>End Date</span>

                          <strong>
                            {formatDate(expoDetails.endDate)}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <PlannerActions
                      kind="expo"
                      target={expoDetails}
                      planner={planner}
                    />
                  </section>

                  <section className="attendee-section registration-section">
                    <div className="section-heading">
                      <div>
                        <span className="section-eyebrow">
                          JOIN THE EVENT
                        </span>

                        <h2>Expo Registration</h2>

                        <p>
                          Register for this Expo and manage participation.
                        </p>
                      </div>
                    </div>

                    <div className="registration-action-card">
                      <div className="registration-action-content">
                        <h3>{expoDetails.title}</h3>

                        {selectedExpoRegistration ? (
                          <>
                            <p>Your registration is confirmed.</p>

                            <span className="registered-status">
                              ✓ Registered
                            </span>
                          </>
                        ) : (
                          <>
                            <p>
                              You are not registered for this Expo yet.
                              Register to confirm your participation.
                            </p>

                            <button
                              type="button"
                              className="register-expo-button"
                              onClick={handleRegister}
                              disabled={registrationActionLoading}
                            >
                              {registrationActionLoading
                                ? "Registering..."
                                : "Register for Expo"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {activeMenu === "registrations" && (
            <section className="attendee-section registration-section">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">
                    YOUR EVENTS
                  </span>

                  <h2>My Registrations</h2>

                  <p>
                    View and manage your registered Expos.
                  </p>
                </div>
              </div>

              {loading ? (
                <p className="loading-message">
                  Loading registrations...
                </p>
              ) : registrations.length === 0 ? (
                <div className="registration-empty">
                  <h3>No Registrations Yet</h3>

                  <p>
                    You have not registered for any Expo. Visit Published
                    Expos to get started.
                  </p>

                  <button
                    type="button"
                    className="register-expo-button"
                    onClick={() =>
                      handleMenuChange("expos")
                    }
                  >
                    Explore Expos
                  </button>
                </div>
              ) : (
                <div className="my-registrations-list">
                  {registrations.map((registration) => {
                    const expo = registration.expo || {};

                    return (
                      <article
                        className="my-registration-card"
                        key={registration._id}
                      >
                        <span className="registration-status-badge">
                          Registered
                        </span>

                        <h3>{expo.title || "Expo"}</h3>

                        <p>
                          <strong>Venue:</strong>{" "}
                          {expo.venue || "Not specified"}
                        </p>

                        <p>
                          <strong>Location:</strong>{" "}
                          {expo.location || "Not specified"}
                        </p>

                        <p>
                          <strong>Start Date:</strong>{" "}
                          {formatDate(expo.startDate)}
                        </p>

                        <p>
                          <strong>End Date:</strong>{" "}
                          {formatDate(expo.endDate)}
                        </p>

                        <div className="registration-card-footer">
                          <span className="registered-status">
                            ✓ Active Registration
                          </span>

                          <button
                            type="button"
                            className="cancel-registration-button"
                            onClick={() =>
                              handleCancelRegistration(
                                registration._id
                              )
                            }
                            disabled={
                              cancelLoadingId === registration._id
                            }
                          >
                            {cancelLoadingId === registration._id
                              ? "Cancelling..."
                              : "Cancel Registration"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeMenu === "schedule" && (
            <>
              <section className="attendee-section">
                <div className="section-heading">
                  <div>
                    <span className="section-eyebrow">
                      EVENT ACTIVITIES
                    </span>

                    <h2>Expo Schedule</h2>

                    <p>
                      Select an Expo to view its programme.
                    </p>
                  </div>
                </div>

                <div className="attendee-expo-selector">
                  <label htmlFor="scheduleExpoSelect">
                    Select Published Expo
                  </label>

                  <select
                    id="scheduleExpoSelect"
                    value={selectedExpo}
                    onChange={handleExpoChange}
                    disabled={
                      loading ||
                      scheduleLoading ||
                      expos.length === 0
                    }
                  >
                    <option value="">
                      Choose an Expo
                    </option>

                    {expos.map((expo) => (
                      <option
                        key={expo._id}
                        value={expo._id}
                      >
                        {expo.title}
                      </option>
                    ))}
                  </select>

                  {scheduleLoading && (
                    <p className="loading-message">
                      Loading schedule...
                    </p>
                  )}

                  {!loading && expos.length === 0 && (
                    <p className="empty-message">
                      No published Expos are currently available.
                    </p>
                  )}
                </div>
              </section>

              {expoDetails && (
                <section className="attendee-section attendee-schedule-section">
                  <div className="section-heading">
                    <div>
                      <span className="section-eyebrow">
                        EXPO PROGRAMME
                      </span>

                      <h2>{expoDetails.title}</h2>

                      <p>
                        Explore scheduled sessions and activities.
                      </p>
                    </div>

                    <span className="schedule-count">
                      {schedules.length}{" "}
                      {schedules.length === 1
                        ? "Event"
                        : "Events"}
                    </span>
                  </div>

                  {schedules.length === 0 ? (
                    <div className="attendee-empty">
                      <div className="empty-calendar-icon">
                        ▦
                      </div>

                      <h3>No Schedule Available</h3>

                      <p>
                        The schedule for this Expo has not been added yet.
                        Please check again later.
                      </p>
                    </div>
                  ) : (
                    Object.entries(groupedSchedules).map(
                      ([date, daySchedules]) => (
                        <div
                          className="attendee-day"
                          key={date}
                        >
                          <div className="day-heading">
                            <span className="day-date-icon">
                              ▣
                            </span>

                            <h3>
                              {formatDate(daySchedules[0].date)}
                            </h3>

                            <span className="day-event-count">
                              {daySchedules.length}{" "}
                              {daySchedules.length === 1
                                ? "activity"
                                : "activities"}
                            </span>
                          </div>

                          <div className="attendee-timeline">
                            {daySchedules.map((schedule) => (
                              <article
                                className="attendee-schedule-card"
                                key={schedule._id}
                              >
                                <div className="attendee-time">
                                  <strong>
                                    {schedule.startTime}
                                  </strong>

                                  <span>
                                    to {schedule.endTime}
                                  </span>
                                </div>

                                <div className="timeline-marker"></div>

                                <div className="attendee-schedule-content">
                                  <span
                                    className={`attendee-type type-${(
                                      schedule.type || "other"
                                    )
                                      .toLowerCase()
                                      .replace(/\s+/g, "-")}`}
                                  >
                                    {schedule.type || "Other"}
                                  </span>

                                  <h4>{schedule.title}</h4>

                                  {schedule.description && (
                                    <p className="schedule-description">
                                      {schedule.description}
                                    </p>
                                  )}

                                  <div className="schedule-meta">
                                    <span>
                                      <strong>Location:</strong>{" "}
                                      {schedule.location ||
                                        "Not specified"}
                                    </span>
                                  </div>

                                  {schedule.session && (
                                    <div className="attendee-detail">
                                      <span>SESSION</span>

                                      <strong>
                                        {schedule.session.title}
                                      </strong>

                                      {schedule.session.description && (
                                        <p>
                                          {schedule.session.description}
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {schedule.speaker && (
                                    <div className="attendee-speaker">
                                      <div className="speaker-avatar">
                                        {(schedule.speaker.name || "S")
                                          .charAt(0)
                                          .toUpperCase()}
                                      </div>

                                      <div>
                                        <span>Speaker</span>

                                        <strong>
                                          {schedule.speaker.name}
                                        </strong>

                                        {schedule.speaker.designation && (
                                          <p>
                                            {schedule.speaker.designation}
                                          </p>
                                        )}

                                        {schedule.speaker.company && (
                                          <p>
                                            {schedule.speaker.company}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      )
                    )
                  )}
                </section>
              )}
            </>
          )}

          {activeMenu === "directory" && (
            <AttendeeExhibitorDirectory
              key={
                attendee._id ||
                attendee.id ||
                attendee.email
              }
              expos={expos}
              formatDate={formatDate}
            />
          )}

          {(activeMenu === "sessions" ||
            activeMenu === "mySessions") && (
            <AttendeeSessionRegistration
              key={
                attendee._id ||
                attendee.id ||
                attendee.email
              }
              activeView={activeMenu}
              expos={expos}
              formatDate={formatDate}
              onCountChange={setSessionRegistrationCount}
              onNavigate={handleMenuChange}
              planner={planner}
            />
          )}

          {activeMenu === "reminders" && planner.editor && (
            <PlannerReminderEditor
              key={
                planner.editor.kind +
                ":" +
                plannerTargetId(planner.editor.target) +
                ":" +
                planner.editor.recordId
              }
              form={planner.editor}
              planner={planner}
            />
          )}

          {(activeMenu === "bookmarks" ||
            activeMenu === "reminders") && (
            <AttendeePlannerPage
              key={activeMenu}
              view={activeMenu}
              planner={planner}
              formatDate={formatDate}
            />
          )}

          {activeMenu === "support" && (
            <section className="attendee-section attendee-support-section">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">
                    HELP & SUPPORT
                  </span>

                  <h2>Support Center</h2>

                  <p>
                    Submit a support request and track the response from
                    our administration team.
                  </p>
                </div>

                <span className="schedule-count">
                  {supportTickets.length}{" "}
                  {supportTickets.length === 1
                    ? "Ticket"
                    : "Tickets"}
                </span>
              </div>

              <div className="support-form-card">
                <h3>Submit a New Support Ticket</h3>

                <p>
                  Describe your issue clearly so our team can assist you.
                </p>

                <form onSubmit={handleSupportTicketSubmit}>
                  <div className="support-form-group">
                    <label htmlFor="supportSubject">
                      Subject
                    </label>

                    <input
                      id="supportSubject"
                      type="text"
                      placeholder="Enter your issue subject"
                      value={supportSubject}
                      onChange={(e) =>
                        setSupportSubject(e.target.value)
                      }
                      minLength={5}
                      maxLength={150}
                      required
                    />

                    <small>
                      Minimum 5 and maximum 150 characters.
                    </small>
                  </div>

                  <div className="support-form-group">
                    <label htmlFor="supportCategory">
                      Category
                    </label>

                    <select
                      id="supportCategory"
                      value={supportCategory}
                      onChange={(e) =>
                        setSupportCategory(e.target.value)
                      }
                      required
                    >
                      <option value="general">General</option>
                      <option value="technical">Technical</option>
                      <option value="registration">Registration</option>
                      <option value="payment">Payment</option>
                      <option value="booth">Booth</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="support-form-group">
                    <label htmlFor="supportMessage">
                      Describe Your Issue
                    </label>

                    <textarea
                      id="supportMessage"
                      placeholder="Explain your issue in detail..."
                      value={supportMessage}
                      onChange={(e) =>
                        setSupportMessage(e.target.value)
                      }
                      minLength={10}
                      maxLength={2000}
                      rows={5}
                      required
                    />

                    <small>
                      Minimum 10 and maximum 2000 characters.
                    </small>
                  </div>

                  {supportError && (
                    <p className="support-message-error">
                      {supportError}
                    </p>
                  )}

                  {supportSuccess && (
                    <p className="support-message-success">
                      {supportSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="support-submit-button"
                    disabled={supportSubmitLoading}
                  >
                    {supportSubmitLoading
                      ? "Submitting Ticket..."
                      : "Submit Support Ticket"}
                  </button>
                </form>
              </div>

              <div className="support-ticket-list">
                <div className="support-ticket-list-heading">
                  <div>
                    <h3>My Support Tickets</h3>

                    <p>
                      Track the status and replies for your requests.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="support-refresh-button"
                    onClick={loadSupportTickets}
                    disabled={supportLoading}
                  >
                    {supportLoading
                      ? "Refreshing..."
                      : "Refresh"}
                  </button>
                </div>

                {supportLoading ? (
                  <div className="support-empty-state">
                    Loading your support tickets...
                  </div>
                ) : supportTickets.length === 0 ? (
                  <div className="support-empty-state">
                    <h4>No Support Tickets Yet</h4>

                    <p>
                      You have not submitted any support requests.
                      Use the form above if you need assistance.
                    </p>
                  </div>
                ) : (
                  <div className="support-ticket-grid">
                    {supportTickets.map((ticket) => (
                      <article
                        className="attendee-support-ticket-card"
                        key={ticket._id}
                      >
                        <div className="support-ticket-card-top">
                          <span className="support-ticket-category">
                            {(ticket.category || "general")
                              .replace(/-/g, " ")}
                          </span>

                          <span
                            className={`support-ticket-status status-${(
                              ticket.status || "pending"
                            ).replace(/-/g, "")}`}
                          >
                            {(ticket.status || "pending")
                              .replace(/-/g, " ")}
                          </span>
                        </div>

                        <h4>{ticket.subject}</h4>

                        <p className="support-ticket-message">
                          {ticket.message}
                        </p>

                        <div className="support-ticket-date">
                          Submitted:{" "}
                          {formatTicketDate(ticket.createdAt)}
                        </div>

                        <div className="support-admin-reply">
                          <strong>Admin Reply</strong>

                          {ticket.adminReply ? (
                            <p>{ticket.adminReply}</p>
                          ) : (
                            <p className="support-no-reply">
                              Our team has not replied to this ticket yet.
                            </p>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          <footer className="attendee-footer">
            <strong>EventSphere</strong>

            <span>
              Making every event experience better.
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default AttendeeSchedule;