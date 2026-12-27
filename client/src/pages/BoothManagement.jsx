import { useEffect, useRef, useState } from "react";

import {
  getAllBooths,
  getAllExpos,
  createBooth,
  updateBooth,
  deleteBooth,
} from "../services/api";

import "./BoothManagement.css";

const emptyForm = {
  expo: "",
  boothNumber: "",
  size: "medium",
  price: "",
  status: "available",
  floorRow: "",
  floorColumn: "",
};

const MAX_FLOOR_POSITION = 100;

// ======================================
// HELPER FUNCTIONS
// ======================================

function getBoothExpoId(booth) {
  return String(
    booth?.expo?._id || booth?.expo || ""
  );
}

function hasFloorPosition(booth) {
  return (
    Number.isInteger(booth.floorRow) &&
    Number.isInteger(booth.floorColumn) &&
    booth.floorRow >= 1 &&
    booth.floorRow <= MAX_FLOOR_POSITION &&
    booth.floorColumn >= 1 &&
    booth.floorColumn <= MAX_FLOOR_POSITION
  );
}

function formatPrice(price) {
  return `Rs. ${Number(price || 0).toLocaleString("en-PK")}`;
}

function formatFloorPosition(booth) {
  if (!hasFloorPosition(booth)) {
    return "Not Positioned";
  }

  return `Row ${booth.floorRow}, Column ${booth.floorColumn}`;
}

// ======================================
// INTERACTIVE FLOOR PLAN COMPONENT
// ======================================

function BoothFloorPlan({
  expos,
  booths,
  selectedExpo,
  onExpoChange,
  selectedBoothId,
  onSelectBooth,
  onEditBooth,
  loading,
  busy,
}) {
  const floorExpo = expos.find(
    (expo) => String(expo._id) === String(selectedExpo)
  );

  const expoBooths = booths.filter(
    (booth) =>
      getBoothExpoId(booth) === String(selectedExpo)
  );

  const positionedBooths = expoBooths.filter(
    hasFloorPosition
  );

  const unpositionedBooths = expoBooths.filter(
    (booth) => !hasFloorPosition(booth)
  );

  const selectedBooth = expoBooths.find(
    (booth) => booth._id === selectedBoothId
  );

  const availableCount = expoBooths.filter(
    (booth) => booth.status === "available"
  ).length;

  const reservedCount = expoBooths.filter(
    (booth) => booth.status === "reserved"
  ).length;

  const bookedCount = expoBooths.filter(
    (booth) => booth.status === "booked"
  ).length;

  const totalRows = Math.max(
    0,
    ...positionedBooths.map((booth) => booth.floorRow)
  );

  const totalColumns = Math.max(
    0,
    ...positionedBooths.map((booth) => booth.floorColumn)
  );

  return (
    <section className="booth-floor-card">
      <div className="booth-floor-heading">
        <div>
          <h3>Interactive Booth Floor Plan</h3>

          <p>
            Select an Expo and click a booth to view or
            edit its position.
          </p>
        </div>

        <div className="booth-floor-expo-selector">
          <label htmlFor="booth-floor-expo">
            Select Expo
          </label>

          <select
            id="booth-floor-expo"
            value={selectedExpo}
            onChange={(e) =>
              onExpoChange(e.target.value)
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
        </div>
      </div>

      {!selectedExpo ? (
        <div className="booth-floor-empty">
          Please select an Expo to view its floor plan.
        </div>
      ) : loading ? (
        <div className="booth-floor-empty">
          Loading floor plan...
        </div>
      ) : (
        <>
          {/* FLOOR PLAN INFORMATION */}

          <div className="booth-floor-title">
            <h4>
              {floorExpo?.title || "Expo Floor Plan"}
            </h4>

            {floorExpo?.venue && (
              <p>{floorExpo.venue}</p>
            )}
          </div>

          {/* FLOOR PLAN STATISTICS */}

          <div className="booth-floor-summary">
            <div>
              <span>Positioned Booths</span>
              <strong>{positionedBooths.length}</strong>
            </div>

            <div>
              <span>Not Positioned</span>
              <strong>{unpositionedBooths.length}</strong>
            </div>

            <div>
              <span>Total Booths</span>
              <strong>{expoBooths.length}</strong>
            </div>
          </div>

          {/* COLOR LEGEND */}

          <div className="booth-floor-legend">
            <div className="booth-floor-legend-item">
              <span className="booth-floor-color floor-color-available" />

              <span>
                Available ({availableCount})
              </span>
            </div>

            <div className="booth-floor-legend-item">
              <span className="booth-floor-color floor-color-reserved" />

              <span>
                Reserved ({reservedCount})
              </span>
            </div>

            <div className="booth-floor-legend-item">
              <span className="booth-floor-color floor-color-booked" />

              <span>
                Booked ({bookedCount})
              </span>
            </div>
          </div>

          {/* INTERACTIVE FLOOR GRID */}

          {positionedBooths.length === 0 ? (
            <div className="booth-floor-empty">
              <h4>No Positioned Booths</h4>

              <p>
                Assign row and column positions to your
                booths to display them on the floor plan.
              </p>
            </div>
          ) : (
            <div
              className="booth-floor-scroll"
              role="region"
              aria-label="Interactive booth floor grid"
              tabIndex={0}
            >
              <div
                className="booth-floor-grid"
                style={{
                  gridTemplateColumns:
                    `48px repeat(${totalColumns}, 125px)`,

                  gridTemplateRows:
                    `32px repeat(${totalRows}, 100px)`,
                }}
              >
                {/* COLUMN HEADINGS */}

                {Array.from(
                  { length: totalColumns },
                  (_, index) => (
                    <div
                      key={`column-${index + 1}`}
                      className="booth-floor-axis"
                      style={{
                        gridRow: 1,
                        gridColumn: index + 2,
                      }}
                    >
                      Column {index + 1}
                    </div>
                  )
                )}

                {/* ROW HEADINGS */}

                {Array.from(
                  { length: totalRows },
                  (_, index) => (
                    <div
                      key={`row-${index + 1}`}
                      className="booth-floor-axis"
                      style={{
                        gridRow: index + 2,
                        gridColumn: 1,
                      }}
                    >
                      Row {index + 1}
                    </div>
                  )
                )}

                {/* POSITIONED BOOTHS */}

                {positionedBooths.map((booth) => (
                  <button
                    type="button"
                    key={booth._id}
                    className={`booth-floor-tile booth-floor-tile-${booth.status} ${
                      selectedBoothId === booth._id
                        ? "booth-floor-tile-selected"
                        : ""
                    }`}
                    style={{
                      gridRow: booth.floorRow + 1,
                      gridColumn: booth.floorColumn + 1,
                    }}
                    onClick={() =>
                      onSelectBooth(booth._id)
                    }
                    aria-pressed={
                      selectedBoothId === booth._id
                    }
                    aria-label={
                      `Booth ${booth.boothNumber}, ${booth.status}, ` +
                      `Row ${booth.floorRow}, Column ${booth.floorColumn}`
                    }
                    title={
                      `${booth.boothNumber} - ${formatPrice(
                        booth.price
                      )}`
                    }
                  >
                    <strong>
                      {booth.boothNumber}
                    </strong>

                    <span>
                      {booth.status}
                    </span>

                    <small>
                      {booth.size}
                    </small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* UNPOSITIONED BOOTHS */}

          <div className="booth-unpositioned-section">
            <div className="booth-unpositioned-heading">
              <div>
                <h4>Unpositioned Booths</h4>

                <p>
                  Select a booth to assign its floor position.
                </p>
              </div>

              <span className="booth-unpositioned-count">
                {unpositionedBooths.length}
              </span>
            </div>

            {unpositionedBooths.length === 0 ? (
              <div className="booth-floor-empty">
                {expoBooths.length === 0
                  ? "No booths have been created for this Expo."
                  : "All booths have been assigned a floor position."}
              </div>
            ) : (
              <div className="booth-unpositioned-grid">
                {unpositionedBooths.map((booth) => (
                  <button
                    key={booth._id}
                    type="button"
                    className={`booth-unpositioned-item ${
                      selectedBoothId === booth._id
                        ? "booth-unpositioned-selected"
                        : ""
                    }`}
                    onClick={() =>
                      onSelectBooth(booth._id)
                    }
                    aria-pressed={
                      selectedBoothId === booth._id
                    }
                  >
                    <strong>
                      {booth.boothNumber}
                    </strong>

                    <span className="booth-capitalize">
                      {booth.size}
                    </span>

                    <small>
                      {formatPrice(booth.price)}
                    </small>

                    <span
                      className={`booth-status status-${booth.status}`}
                    >
                      {booth.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* SELECTED BOOTH DETAILS */}

          {selectedBooth && (
            <div className="booth-floor-details">
              <div className="booth-floor-details-heading">
                <div>
                  <h4>
                    Booth {selectedBooth.boothNumber}
                  </h4>

                  <p>Selected Booth Details</p>
                </div>

                <span
                  className={`booth-status status-${selectedBooth.status}`}
                >
                  {selectedBooth.status}
                </span>
              </div>

              <div className="booth-floor-details-grid">
                <div>
                  <span>Booth Number</span>
                  <strong>
                    {selectedBooth.boothNumber}
                  </strong>
                </div>

                <div>
                  <span>Booth Size</span>

                  <strong className="booth-capitalize">
                    {selectedBooth.size}
                  </strong>
                </div>

                <div>
                  <span>Price</span>

                  <strong>
                    {formatPrice(selectedBooth.price)}
                  </strong>
                </div>

                <div>
                  <span>Exhibitor</span>

                  <strong>
                    {selectedBooth.exhibitor?.name ||
                      "Not Assigned"}
                  </strong>
                </div>

                <div>
                  <span>Floor Row</span>

                  <strong>
                    {hasFloorPosition(selectedBooth)
                      ? selectedBooth.floorRow
                      : "Not Assigned"}
                  </strong>
                </div>

                <div>
                  <span>Floor Column</span>

                  <strong>
                    {hasFloorPosition(selectedBooth)
                      ? selectedBooth.floorColumn
                      : "Not Assigned"}
                  </strong>
                </div>
              </div>

              <div className="booth-floor-details-actions">
                <button
                  type="button"
                  className="booth-secondary-button"
                  onClick={() => onSelectBooth("")}
                >
                  Close Details
                </button>

                <button
                  type="button"
                  className="booth-primary-button"
                  disabled={busy}
                  onClick={() =>
                    onEditBooth(selectedBooth)
                  }
                >
                  {hasFloorPosition(selectedBooth)
                    ? "Edit Booth / Position"
                    : "Assign Floor Position"}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ======================================
// BOOTH MANAGEMENT
// ======================================

function BoothManagement() {
  const [booths, setBooths] = useState([]);
  const [expos, setExpos] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [updatingStatusId, setUpdatingStatusId] =
    useState(null);

  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [expoFilter, setExpoFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Floor Plan States

  const [floorExpoId, setFloorExpoId] = useState("");

  const [selectedFloorBoothId, setSelectedFloorBoothId] =
    useState("");

  const formRef = useRef(null);

  const busy =
    saving ||
    Boolean(updatingStatusId) ||
    Boolean(deletingId);

  // ======================================
  // LOAD EXPOS
  // ======================================

  const loadExpos = async () => {
    try {
      const data = await getAllExpos();
      const expoList = data.expos || [];

      setExpos(expoList);

      setFloorExpoId((previous) => {
        const stillExists = expoList.some(
          (expo) => String(expo._id) === String(previous)
        );

        return stillExists
          ? previous
          : expoList[0]?._id || "";
      });
    } catch (err) {
      setError(err.message);
    }
  };

  // ======================================
  // LOAD BOOTHS
  // ======================================

  const loadBooths = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllBooths();

      setBooths(data.booths || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpos();
    loadBooths();
  }, []);

  // Scroll to the create or edit form

  useEffect(() => {
    if (showForm && formRef.current) {
      formRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [showForm, editingId]);

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ======================================
  // FLOOR PLAN EXPO SELECTION
  // ======================================

  const handleFloorExpoChange = (expoId) => {
    setFloorExpoId(expoId);
    setSelectedFloorBoothId("");
  };

  // ======================================
  // OPEN CREATE FORM
  // ======================================

  const openCreateForm = () => {
    setForm({
      ...emptyForm,
      expo: floorExpoId || expos[0]?._id || "",
    });

    setEditingId(null);
    setShowForm(true);
    setError("");
    setSuccess("");

    if (showForm && formRef.current) {
      formRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  // ======================================
  // OPEN EDIT FORM
  // ======================================

  const openEditForm = (booth) => {
    setForm({
      expo: getBoothExpoId(booth),
      boothNumber: booth.boothNumber || "",
      size: booth.size || "medium",
      price: booth.price ?? "",
      status: booth.status || "available",

      floorRow: booth.floorRow ?? "",
      floorColumn: booth.floorColumn ?? "",
    });

    setEditingId(booth._id);
    setShowForm(true);
    setError("");
    setSuccess("");

    if (showForm && formRef.current) {
      formRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  // ======================================
  // CLEAR FLOOR POSITION
  // ======================================

  const clearFloorPosition = () => {
    setForm((previous) => ({
      ...previous,
      floorRow: "",
      floorColumn: "",
    }));
  };

  // ======================================
  // CREATE OR UPDATE BOOTH
  // ======================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!editingId && !form.expo) {
      setError("Please select an Expo.");
      return;
    }

    if (!form.boothNumber.trim()) {
      setError("Please enter a booth number.");
      return;
    }

    const price = Number(form.price);

    if (
      form.price === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Please enter a valid booth price.");
      return;
    }

    // Validate optional floor position

    const hasRow =
      String(form.floorRow).trim() !== "";

    const hasColumn =
      String(form.floorColumn).trim() !== "";

    if (hasRow !== hasColumn) {
      setError(
        "Please provide both floor row and floor column, or leave both empty."
      );
      return;
    }

    let floorRow = null;
    let floorColumn = null;

    if (hasRow && hasColumn) {
      floorRow = Number(form.floorRow);
      floorColumn = Number(form.floorColumn);

      if (
        !Number.isInteger(floorRow) ||
        floorRow < 1 ||
        floorRow > MAX_FLOOR_POSITION
      ) {
        setError(
          "Floor row must be a whole number between 1 and 100."
        );
        return;
      }

      if (
        !Number.isInteger(floorColumn) ||
        floorColumn < 1 ||
        floorColumn > MAX_FLOOR_POSITION
      ) {
        setError(
          "Floor column must be a whole number between 1 and 100."
        );
        return;
      }

      // Check if another booth already occupies this position

      const occupiedPosition = booths.some(
        (booth) =>
          booth._id !== editingId &&
          getBoothExpoId(booth) === String(form.expo) &&
          booth.floorRow === floorRow &&
          booth.floorColumn === floorColumn
      );

      if (occupiedPosition) {
        setError(
          "Another booth is already placed at this floor position."
        );
        return;
      }
    }

    const boothData = {
      boothNumber: form.boothNumber.trim(),
      size: form.size,
      price,
      floorRow,
      floorColumn,
    };

    setSaving(true);

    try {
      let result;

      if (editingId) {
        result = await updateBooth(editingId, {
          ...boothData,
          status: form.status,
        });

        setSuccess("Booth updated successfully.");
      } else {
        result = await createBooth({
          ...boothData,
          expo: form.expo,
        });

        setSuccess("Booth created successfully.");
      }

      // Display the updated booth on its Expo floor plan

      setFloorExpoId(form.expo);

      setSelectedFloorBoothId(
        result?.booth?._id ||
        editingId ||
        ""
      );

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);

      await loadBooths();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // UPDATE BOOTH STATUS DIRECTLY
  // ======================================

  const handleStatusChange = async (id, newStatus) => {
    setUpdatingStatusId(id);
    setError("");
    setSuccess("");

    try {
      await updateBooth(id, {
        status: newStatus,
      });

      if (editingId === id) {
        setForm((previous) => ({
          ...previous,
          status: newStatus,
        }));
      }

      setSuccess(
        `Booth status changed to ${newStatus}.`
      );

      await loadBooths();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // ======================================
  // DELETE BOOTH
  // ======================================

  const handleDelete = async (id, boothNumber) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete booth "${boothNumber}"?`
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setSuccess("");

    try {
      await deleteBooth(id);

      setSuccess("Booth deleted successfully.");

      if (selectedFloorBoothId === id) {
        setSelectedFloorBoothId("");
      }

      if (editingId === id) {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadBooths();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // ======================================
  // CLOSE FORM
  // ======================================

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  // ======================================
  // SEARCH AND FILTERS
  // ======================================

  const filteredBooths = booths.filter((booth) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      booth.boothNumber
        ?.toLowerCase()
        .includes(searchText) ||
      booth.expo?.title
        ?.toLowerCase()
        .includes(searchText);

    const matchesExpo =
      expoFilter === "all" ||
      getBoothExpoId(booth) === expoFilter;

    const matchesStatus =
      statusFilter === "all" ||
      booth.status === statusFilter;

    return (
      matchesSearch &&
      matchesExpo &&
      matchesStatus
    );
  });

  // ======================================
  // BOOTH STATISTICS
  // ======================================

  const availableCount = booths.filter(
    (booth) => booth.status === "available"
  ).length;

  const reservedCount = booths.filter(
    (booth) => booth.status === "reserved"
  ).length;

  const bookedCount = booths.filter(
    (booth) => booth.status === "booked"
  ).length;

  return (
    <section className="booth-management">
      <div className="booth-heading">
        <div>
          <h2>Booth Management</h2>

          <p>
            Create, update and manage Expo booths
            and floor plan positions.
          </p>
        </div>

        <button
          type="button"
          className="booth-primary-button"
          onClick={openCreateForm}
          disabled={busy}
        >
          + Create New Booth
        </button>
      </div>

      {/* ALERTS */}

      {error && (
        <div
          className="booth-alert booth-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="booth-alert booth-success"
          role="status"
        >
          {success}
        </div>
      )}

      {/* BOOTH STATISTICS */}

      <div className="booth-stats-grid">
        <div className="booth-stat-card">
          <span>Total Booths</span>
          <strong>{booths.length}</strong>
        </div>

        <div className="booth-stat-card">
          <span>Available</span>
          <strong>{availableCount}</strong>
        </div>

        <div className="booth-stat-card">
          <span>Reserved</span>
          <strong>{reservedCount}</strong>
        </div>

        <div className="booth-stat-card">
          <span>Booked</span>
          <strong>{bookedCount}</strong>
        </div>
      </div>

      {/* CREATE AND EDIT FORM */}

      {showForm && (
        <div
          className="booth-form-card"
          ref={formRef}
        >
          <div className="booth-form-heading">
            <h3>
              {editingId
                ? "Edit Booth"
                : "Create New Booth"}
            </h3>

            <button
              type="button"
              className="booth-close-button"
              onClick={closeForm}
              disabled={busy}
              aria-label="Close booth form"
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="booth-form-grid">

              {/* EXPO SELECTION */}

              {!editingId && (
                <div className="booth-field">
                  <label htmlFor="booth-expo">
                    Select Expo *
                  </label>

                  <select
                    id="booth-expo"
                    name="expo"
                    value={form.expo}
                    onChange={handleChange}
                    disabled={busy}
                    required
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
                </div>
              )}

              {editingId && (
                <div className="booth-field">
                  <label>Expo</label>

                  <input
                    value={
                      expos.find(
                        (expo) =>
                          String(expo._id) === form.expo
                      )?.title || "Selected Expo"
                    }
                    disabled
                  />
                </div>
              )}

              {/* BOOTH NUMBER */}

              <div className="booth-field">
                <label htmlFor="booth-number">
                  Booth Number *
                </label>

                <input
                  id="booth-number"
                  name="boothNumber"
                  value={form.boothNumber}
                  onChange={handleChange}
                  placeholder="Example: B-101"
                  disabled={busy}
                  required
                />
              </div>

              {/* BOOTH SIZE */}

              <div className="booth-field">
                <label htmlFor="booth-size">
                  Booth Size *
                </label>

                <select
                  id="booth-size"
                  name="size"
                  value={form.size}
                  onChange={handleChange}
                  disabled={busy}
                  required
                >
                  <option value="small">
                    Small
                  </option>

                  <option value="medium">
                    Medium
                  </option>

                  <option value="large">
                    Large
                  </option>
                </select>
              </div>

              {/* BOOTH PRICE */}

              <div className="booth-field">
                <label htmlFor="booth-price">
                  Price (PKR) *
                </label>

                <input
                  id="booth-price"
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="Enter booth price"
                  min="0"
                  disabled={busy}
                  required
                />
              </div>

              {/* BOOTH STATUS */}

              {editingId && (
                <div className="booth-field">
                  <label htmlFor="booth-status">
                    Booth Status
                  </label>

                  <select
                    id="booth-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    disabled={busy}
                  >
                    <option value="available">
                      Available
                    </option>

                    <option value="reserved">
                      Reserved
                    </option>

                    <option value="booked">
                      Booked
                    </option>
                  </select>
                </div>
              )}
            </div>

            {/* FLOOR POSITION FIELDS */}

            <div className="booth-position-form">
              <div className="booth-position-form-heading">
                <div>
                  <h4>Floor Plan Position</h4>

                  <p>
                    Assign a row and column to place this booth
                    on the interactive floor plan.
                  </p>
                </div>

                <button
                  type="button"
                  className="booth-secondary-button"
                  onClick={clearFloorPosition}
                  disabled={
                    busy ||
                    (
                      form.floorRow === "" &&
                      form.floorColumn === ""
                    )
                  }
                >
                  Clear Position
                </button>
              </div>

              <div className="booth-form-grid">
                <div className="booth-field">
                  <label htmlFor="booth-floor-row">
                    Floor Row
                  </label>

                  <input
                    id="booth-floor-row"
                    type="number"
                    name="floorRow"
                    value={form.floorRow}
                    onChange={handleChange}
                    placeholder="Example: 1"
                    min="1"
                    max={MAX_FLOOR_POSITION}
                    step="1"
                    disabled={busy}
                  />

                  <small>
                    Enter a whole number between 1 and 100.
                  </small>
                </div>

                <div className="booth-field">
                  <label htmlFor="booth-floor-column">
                    Floor Column
                  </label>

                  <input
                    id="booth-floor-column"
                    type="number"
                    name="floorColumn"
                    value={form.floorColumn}
                    onChange={handleChange}
                    placeholder="Example: 2"
                    min="1"
                    max={MAX_FLOOR_POSITION}
                    step="1"
                    disabled={busy}
                  />

                  <small>
                    Enter a whole number between 1 and 100.
                  </small>
                </div>
              </div>

              <p className="booth-position-note">
                Floor position is optional. Leave both
                fields empty and save to keep the booth
                unpositioned.
              </p>
            </div>

            <div className="booth-form-actions">
              <button
                type="button"
                className="booth-secondary-button"
                onClick={closeForm}
                disabled={busy}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="booth-primary-button"
                disabled={busy}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Booth"
                    : "Create Booth"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INTERACTIVE BOOTH FLOOR PLAN */}

      <BoothFloorPlan
        expos={expos}
        booths={booths}
        selectedExpo={floorExpoId}
        onExpoChange={handleFloorExpoChange}
        selectedBoothId={selectedFloorBoothId}
        onSelectBooth={setSelectedFloorBoothId}
        onEditBooth={openEditForm}
        loading={loading}
        busy={busy}
      />

      {/* SEARCH AND FILTERS */}

      <div className="booth-toolbar">
        <input
          type="search"
          placeholder="Search booth number or Expo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={expoFilter}
          onChange={(e) => setExpoFilter(e.target.value)}
        >
          <option value="all">
            All Expos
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

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">
            All Statuses
          </option>

          <option value="available">
            Available
          </option>

          <option value="reserved">
            Reserved
          </option>

          <option value="booked">
            Booked
          </option>
        </select>

        <button
          type="button"
          className="booth-secondary-button"
          onClick={loadBooths}
          disabled={loading || busy}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {/* EXISTING BOOTH TABLE */}

      <div className="booth-table-card">
        <div className="booth-table-heading">
          <h3>All Booths</h3>

          <span>
            {filteredBooths.length} booths found
          </span>
        </div>

        {loading ? (
          <p className="booth-empty">
            Loading booths...
          </p>
        ) : filteredBooths.length === 0 ? (
          <p className="booth-empty">
            No booths found.
          </p>
        ) : (
          <div className="booth-table-wrapper">
            <table className="booth-table">
              <thead>
                <tr>
                  <th>Booth Number</th>
                  <th>Expo</th>
                  <th>Size</th>
                  <th>Price</th>
                  <th>Floor Position</th>
                  <th>Exhibitor</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredBooths.map((booth) => (
                  <tr key={booth._id}>
                    <td>
                      <strong>
                        {booth.boothNumber}
                      </strong>
                    </td>

                    <td>
                      {booth.expo?.title || "N/A"}
                    </td>

                    <td className="booth-capitalize">
                      {booth.size}
                    </td>

                    <td>
                      {formatPrice(booth.price)}
                    </td>

                    <td>
                      <span
                        className={
                          hasFloorPosition(booth)
                            ? "booth-position-badge"
                            : "booth-position-badge booth-position-unassigned"
                        }
                      >
                        {formatFloorPosition(booth)}
                      </span>
                    </td>

                    <td>
                      {booth.exhibitor?.name ||
                        "Not Assigned"}
                    </td>

                    <td>
                      <div className="booth-status-cell">
                        <span
                          className={`booth-status status-${booth.status}`}
                        >
                          {booth.status}
                        </span>

                        <select
                          value={booth.status}
                          aria-label={
                            `Change status for ${booth.boothNumber}`
                          }
                          disabled={busy}
                          onChange={(e) =>
                            handleStatusChange(
                              booth._id,
                              e.target.value
                            )
                          }
                        >
                          <option value="available">
                            Available
                          </option>

                          <option value="reserved">
                            Reserved
                          </option>

                          <option value="booked">
                            Booked
                          </option>
                        </select>

                        {updatingStatusId === booth._id && (
                          <small>
                            Updating...
                          </small>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="booth-row-actions">
                        <button
                          type="button"
                          className="booth-edit-button"
                          onClick={() =>
                            openEditForm(booth)
                          }
                          disabled={busy}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="booth-delete-button"
                          onClick={() =>
                            handleDelete(
                              booth._id,
                              booth.boothNumber
                            )
                          }
                          disabled={busy}
                        >
                          {deletingId === booth._id
                            ? "Deleting..."
                            : "Delete"}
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

export default BoothManagement;