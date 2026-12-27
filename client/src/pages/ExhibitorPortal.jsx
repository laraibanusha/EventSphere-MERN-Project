import { useEffect, useRef, useState } from "react";

import {
  exhibitorLogin,
  exhibitorSignup,
  exhibitorLogout,
  getExhibitorProfile,
  createExhibitorProfile,
  updateExhibitorProfile,
  getPublishedExposForExhibitor,
  getMyExhibitorApplications,
  submitExhibitorApplication,
  uploadExhibitorApplicationDocuments,
  downloadExhibitorApplicationDocument,
  deleteExhibitorApplicationDocument,
  getAvailableExhibitorBooths,
  getExhibitorBoothFloorPlan,
  reserveExhibitorBooth,
  getMyExhibitorBooths,
  getMyExhibitorProducts,
  createExhibitorProduct,
  updateExhibitorProduct,
  deleteExhibitorProduct,
  getMyExhibitorStaff,
  createExhibitorStaff,
  updateExhibitorStaff,
  deleteExhibitorStaff,
  createExhibitorSupportTicket,
  getMyExhibitorSupportTickets
} from "../services/exhibitorApi";

import "./ExhibitorPortal.css";

const emptyProfile = {
  companyName: "",
  industry: "",
  description: "",
  website: "",
  phone: "",
  address: "",
  logo: ""
};

const emptyProduct = {
  name: "",
  description: "",
  category: "",
  price: "",
  image: "",
  status: "active"
};

const emptyStaff = {
  name: "",
  email: "",
  phone: "",
  designation: "",
  status: "active"
};

const emptySupportTicket = {
  subject: "",
  category: "general",
  message: ""
};

const MAX_DOCUMENTS = 3;
const MAX_DOCUMENT_SIZE = 3 * 1024 * 1024;
const MAX_FLOOR_POSITION = 100;

const allowedDocumentTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png"
];

const menuItems = [
  { id: "overview", label: "Dashboard", icon: "▦" },
  { id: "profile", label: "Company Profile", icon: "▣" },
  { id: "expos", label: "Explore Expos", icon: "◇" },
  { id: "applications", label: "My Applications", icon: "▤" },
  { id: "products", label: "Products & Services", icon: "▧" },
  { id: "staff", label: "Staff Management", icon: "♙" },
  { id: "support", label: "Support Tickets", icon: "✉" },
  { id: "booths", label: "Booth Reservation", icon: "▦" }
];

// ======================================
// HELPER FUNCTIONS
// ======================================

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function getStatusClass(status) {
  const value = String(status || "pending").toLowerCase();

  if (
    value === "approved" ||
    value === "active" ||
    value === "resolved"
  ) {
    return "approved";
  }

  if (value === "rejected" || value === "inactive") {
    return "rejected";
  }

  return "pending";
}

function getExpoId(item) {
  return String(item?.expo?._id || item?.expo || "");
}

function getList(data, possibleKeys) {
  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
}

function getProfileForm(profile) {
  return {
    companyName: profile?.companyName || "",
    industry: profile?.industry || "",
    description: profile?.description || "",
    website: profile?.website || "",
    phone: profile?.phone || "",
    address: profile?.address || "",
    logo: profile?.logo || ""
  };
}

function formatPrice(price) {
  return `Rs. ${Number(price || 0).toLocaleString("en-PK")}`;
}

function formatDocumentSize(size) {
  const bytes = Number(size || 0);

  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${bytes} bytes`;
}

function getApplicationDocuments(application) {
  return Array.isArray(application?.documents)
    ? application.documents
    : [];
}

function validateDocumentSelection(files, maximum = MAX_DOCUMENTS) {
  if (files.length > maximum) {
    return `You can select a maximum of ${maximum} document(s).`;
  }

  for (const file of files) {
    const validExtension = /\.(pdf|jpg|jpeg|png)$/i.test(file.name);

    const validType =
      !file.type || allowedDocumentTypes.includes(file.type);

    if (!validExtension || !validType) {
      return `${file.name}: Only PDF, JPG, JPEG and PNG files are allowed.`;
    }

    if (file.size === 0) {
      return `${file.name}: Empty files are not allowed.`;
    }

    if (file.size > MAX_DOCUMENT_SIZE) {
      return `${file.name}: File size must not exceed 3 MB.`;
    }
  }

  return "";
}

// Floor Plan Helper Functions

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

function getFloorStatus(booth) {
  if (booth.isMyBooth) return "My Booth";

  return String(booth.status || "booked");
}

function getFloorColorClass(booth) {
  if (booth.isMyBooth) {
    return "exhibitor-floor-mine";
  }

  if (booth.status === "available") {
    return "exhibitor-floor-available";
  }

  if (booth.status === "reserved") {
    return "exhibitor-floor-reserved";
  }

  return "exhibitor-floor-booked";
}

function formatFloorPosition(booth) {
  return hasFloorPosition(booth)
    ? `Row ${booth.floorRow}, Column ${booth.floorColumn}`
    : "Not Positioned";
}

// ======================================
// REUSABLE COMPONENTS
// ======================================

function SectionHeading({
  eyebrow,
  title,
  description,
  children,
  className = ""
}) {
  return (
    <div className={`exhibitor-section-heading ${className}`}>
      <div>
        {eyebrow && (
          <p className="exhibitor-eyebrow">{eyebrow}</p>
        )}

        <h2>{title}</h2>

        {description && <p>{description}</p>}
      </div>

      {children}
    </div>
  );
}

function InfoItem({ label, value, fullWidth = false }) {
  return (
    <div className={fullWidth ? "full-width" : ""}>
      <strong>{label}</strong>
      <span>{value}</span>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`exhibitor-status ${getStatusClass(status)}`}>
      {String(status || "pending").replace(/-/g, " ")}
    </span>
  );
}

function EmptyState({ children }) {
  return (
    <div className="exhibitor-empty">
      {children}
    </div>
  );
}

// ======================================
// DOCUMENT FILE SELECTOR
// ======================================

function DocumentPicker({
  id,
  files,
  onChange,
  maximum = MAX_DOCUMENTS,
  disabled = false,
  label = "Supporting Documents (Optional)"
}) {
  const inputRef = useRef(null);

  const validationError = validateDocumentSelection(
    files,
    maximum
  );

  useEffect(() => {
    if (files.length === 0 && inputRef.current) {
      inputRef.current.value = "";
    }
  }, [files.length]);

  return (
    <div className="exhibitor-field">
      <label htmlFor={id}>{label}</label>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        multiple
        disabled={disabled || maximum <= 0}
        onChange={(e) => {
          onChange(Array.from(e.target.files || []));
        }}
      />

      <small className="exhibitor-muted">
        Maximum {maximum} document(s). PDF, JPG, JPEG and PNG
        only. Maximum 3 MB per file.
      </small>

      {validationError && (
        <div className="exhibitor-alert error" role="alert">
          {validationError}
        </div>
      )}

      {files.length > 0 && (
        <div
          style={{
            padding: "14px",
            border: "1px solid #e2e8f0",
            borderRadius: "9px",
            background: "#f8fafc"
          }}
        >
          <strong>
            Selected Documents ({files.length})
          </strong>

          <ul
            style={{
              margin: "12px 0",
              paddingLeft: "20px",
              overflowWrap: "anywhere"
            }}
          >
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                style={{ marginBottom: "8px" }}
              >
                {file.name} — {formatDocumentSize(file.size)}
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="exhibitor-cancel-btn"
            disabled={disabled}
            onClick={() => onChange([])}
          >
            Clear Selection
          </button>
        </div>
      )}
    </div>
  );
}

// ======================================
// APPLICATION DOCUMENT MANAGEMENT
// ======================================

function ApplicationDocuments({
  application,
  documentLoading,
  onUpload,
  onDownload,
  onDelete
}) {
  const [selectedFiles, setSelectedFiles] = useState([]);

  const documents = getApplicationDocuments(application);

  const isPending =
    String(application.status).toLowerCase() === "pending";

  const remainingDocuments = Math.max(
    0,
    MAX_DOCUMENTS - documents.length
  );

  const validationError = validateDocumentSelection(
    selectedFiles,
    remainingDocuments
  );

  const handleUpload = async () => {
    const success = await onUpload(
      application,
      selectedFiles
    );

    if (success) {
      setSelectedFiles([]);
    }
  };

  return (
    <div
      style={{
        marginTop: "20px",
        paddingTop: "18px",
        borderTop: "1px solid #e2e8f0"
      }}
    >
      <h3>Supporting Documents</h3>

      <p>
        {documents.length} of {MAX_DOCUMENTS} documents uploaded.
      </p>

      {documents.length === 0 ? (
        <EmptyState>
          No documents uploaded for this application.
        </EmptyState>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px"
          }}
        >
          {documents.map((documentItem) => {
            const documentId =
              documentItem._id ||
              documentItem.id ||
              documentItem.documentId;

            return (
              <div
                key={documentId}
                style={{
                  padding: "14px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "9px",
                  background: "#f8fafc",
                  overflowWrap: "anywhere"
                }}
              >
                <strong>
                  {documentItem.originalName || "Document"}
                </strong>

                <p style={{ margin: "8px 0" }}>
                  Size:{" "}
                  {formatDocumentSize(documentItem.size)}
                </p>

                <p style={{ margin: "8px 0 12px" }}>
                  Uploaded:{" "}
                  {formatDate(documentItem.uploadedAt)}
                </p>

                <div className="exhibitor-form-actions">
                  <button
                    type="button"
                    className="exhibitor-secondary-btn"
                    disabled={documentLoading || !documentId}
                    onClick={() =>
                      onDownload(application, documentItem)
                    }
                  >
                    Download
                  </button>

                  {isPending && (
                    <button
                      type="button"
                      className="exhibitor-cancel-btn"
                      disabled={documentLoading || !documentId}
                      onClick={() =>
                        onDelete(application, documentItem)
                      }
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isPending ? (
        remainingDocuments > 0 ? (
          <div style={{ marginTop: "20px" }}>
            <DocumentPicker
              id={`documents-${application._id}`}
              label="Add Supporting Documents"
              files={selectedFiles}
              onChange={setSelectedFiles}
              maximum={remainingDocuments}
              disabled={documentLoading}
            />

            <button
              type="button"
              className="exhibitor-primary-btn"
              disabled={
                documentLoading ||
                selectedFiles.length === 0 ||
                Boolean(validationError)
              }
              onClick={handleUpload}
            >
              {documentLoading
                ? "Please wait..."
                : "Upload Documents"}
            </button>
          </div>
        ) : (
          <p style={{ marginTop: "15px" }}>
            Maximum document limit reached.
          </p>
        )
      ) : (
        <p style={{ marginTop: "15px" }}>
          Documents can only be added or deleted while an
          application is pending.
        </p>
      )}
    </div>
  );
}

// ======================================
// NEW INTERACTIVE BOOTH FLOOR PLAN
// ======================================

function ExhibitorFloorPlan({
  expoId,
  floorPlan,
  floorPlanError,
  loading,
  onRefresh,
  onReserve
}) {
  const [selectedBoothId, setSelectedBoothId] = useState("");

  const booths = getList(floorPlan, ["booths"]);

  const positionedBooths = booths.filter(hasFloorPosition);
  const unpositionedBooths = booths.filter((booth) => !hasFloorPosition(booth));

  const selectedBooth = booths.find(
    (booth) => booth._id === selectedBoothId
  );

  const totalRows = Math.max(
    0,
    ...positionedBooths.map((booth) => booth.floorRow)
  );

  const totalColumns = Math.max(
    0,
    ...positionedBooths.map((booth) => booth.floorColumn)
  );

  const hasExistingReservation = Boolean(
    floorPlan?.hasExistingReservation
  );

  const floorStats = [
    { label: "Total Booths", value: floorPlan?.totalBooths ?? booths.length },
    { label: "Available", value: floorPlan?.availableBooths ?? 0 },
    { label: "Reserved", value: floorPlan?.reservedBooths ?? 0 },
    { label: "Booked", value: floorPlan?.bookedBooths ?? 0 }
  ];

  const legend = [
    { label: "Available", className: "exhibitor-floor-available" },
    { label: "Reserved", className: "exhibitor-floor-reserved" },
    { label: "Booked", className: "exhibitor-floor-booked" },
    { label: "My Booth", className: "exhibitor-floor-mine" }
  ];

  return (
    <div className="exhibitor-floor-plan">
      <div className="exhibitor-floor-heading">
        <div>
          <h3>Interactive Booth Floor Plan</h3>
          <p>Select a booth to view its details and reserve it.</p>
        </div>

        <button
          type="button"
          className="exhibitor-secondary-btn"
          disabled={loading || !expoId}
          onClick={onRefresh}
        >
          {loading ? "Loading..." : "Refresh Floor Plan"}
        </button>
      </div>

      {!expoId ? (
        <EmptyState>Please select an approved Expo.</EmptyState>
      ) : loading ? (
        <div className="exhibitor-loading">Loading floor plan...</div>
      ) : floorPlanError ? (
        <div className="exhibitor-alert error" role="alert">
          {floorPlanError}
        </div>
      ) : !floorPlan ? (
        <EmptyState>Floor plan is not available.</EmptyState>
      ) : (
        <>
          <div className="exhibitor-floor-expo-title">
            <h4>{floorPlan.expo?.title || "Expo Floor Plan"}</h4>

            {floorPlan.expo?.venue && (
              <p>{floorPlan.expo.venue}</p>
            )}
          </div>

          {/* FLOOR PLAN STATISTICS */}

          <div className="exhibitor-floor-stats">
            {floorStats.map((stat) => (
              <div className="exhibitor-floor-stat" key={stat.label}>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            ))}
          </div>

          {/* STATUS LEGEND */}

          <div className="exhibitor-floor-legend">
            {legend.map((item) => (
              <div className="exhibitor-floor-legend-item" key={item.label}>
                <span className={`exhibitor-floor-color ${item.className}`} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          {/* POSITIONED BOOTHS */}

          {positionedBooths.length === 0 ? (
            <EmptyState>
              No booths have been assigned floor positions for this Expo yet.
            </EmptyState>
          ) : (
            <div
              className="exhibitor-floor-scroll"
              role="region"
              aria-label="Interactive booth floor grid"
              tabIndex={0}
            >
              <div
                className="exhibitor-floor-grid"
                style={{
                  gridTemplateColumns: `48px repeat(${totalColumns}, 125px)`,
                  gridTemplateRows: `32px repeat(${totalRows}, 100px)`
                }}
              >
                {Array.from({ length: totalColumns }, (_, index) => (
                  <div
                    key={`column-${index + 1}`}
                    className="exhibitor-floor-axis"
                    style={{ gridRow: 1, gridColumn: index + 2 }}
                  >
                    Column {index + 1}
                  </div>
                ))}

                {Array.from({ length: totalRows }, (_, index) => (
                  <div
                    key={`row-${index + 1}`}
                    className="exhibitor-floor-axis"
                    style={{ gridRow: index + 2, gridColumn: 1 }}
                  >
                    Row {index + 1}
                  </div>
                ))}

                {positionedBooths.map((booth) => (
                  <button
                    type="button"
                    key={booth._id}
                    className={`exhibitor-floor-tile ${getFloorColorClass(booth)} ${
                      selectedBoothId === booth._id
                        ? "exhibitor-floor-selected"
                        : ""
                    }`}
                    style={{
                      gridRow: booth.floorRow + 1,
                      gridColumn: booth.floorColumn + 1
                    }}
                    onClick={() => setSelectedBoothId(booth._id)}
                    aria-pressed={selectedBoothId === booth._id}
                    aria-label={`Booth ${booth.boothNumber}, ${getFloorStatus(booth)}, ${formatFloorPosition(booth)}`}
                  >
                    <strong>{booth.boothNumber}</strong>
                    <span>{getFloorStatus(booth)}</span>
                    <small>{booth.size}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* UNPOSITIONED BOOTHS */}

          {unpositionedBooths.length > 0 && (
            <div className="exhibitor-floor-unpositioned">
              <h4>Unpositioned Booths ({unpositionedBooths.length})</h4>

              <p>
                These booths do not have floor positions yet.
                Select a booth to view its details.
              </p>

              <div className="exhibitor-floor-unpositioned-grid">
                {unpositionedBooths.map((booth) => (
                  <button
                    type="button"
                    key={booth._id}
                    className={`exhibitor-floor-unpositioned-item ${getFloorColorClass(booth)} ${
                      selectedBoothId === booth._id
                        ? "exhibitor-floor-selected"
                        : ""
                    }`}
                    onClick={() => setSelectedBoothId(booth._id)}
                    aria-pressed={selectedBoothId === booth._id}
                  >
                    <strong>{booth.boothNumber}</strong>
                    <span>{getFloorStatus(booth)}</span>
                    <small>{formatPrice(booth.price)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasExistingReservation && (
            <div className="exhibitor-floor-note">
              You already have a reserved booth for this Expo.
              Your booth is highlighted in blue.
            </div>
          )}

          {/* SELECTED BOOTH DETAILS */}

          {selectedBooth && (
            <div className="exhibitor-floor-details">
              <div className="exhibitor-floor-details-top">
                <h4>Booth {selectedBooth.boothNumber}</h4>

                <span
                  className={`exhibitor-floor-status-badge ${getFloorColorClass(selectedBooth)}`}
                >
                  {getFloorStatus(selectedBooth)}
                </span>
              </div>

              <div className="exhibitor-floor-details-grid">
                <InfoItem
                  label="Booth Number"
                  value={selectedBooth.boothNumber}
                />

                <InfoItem
                  label="Size"
                  value={String(selectedBooth.size || "").toUpperCase()}
                />

                <InfoItem
                  label="Price"
                  value={formatPrice(selectedBooth.price)}
                />

                <InfoItem
                  label="Status"
                  value={selectedBooth.status}
                />

                <InfoItem
                  label="Floor Row"
                  value={selectedBooth.floorRow ?? "Not Assigned"}
                />

                <InfoItem
                  label="Floor Column"
                  value={selectedBooth.floorColumn ?? "Not Assigned"}
                />
              </div>

              <div className="exhibitor-floor-actions">
                <button
                  type="button"
                  className="exhibitor-cancel-btn"
                  onClick={() => setSelectedBoothId("")}
                >
                  Close Details
                </button>

                {selectedBooth.isMyBooth ? (
                  <button type="button" className="exhibitor-secondary-btn" disabled>
                    Already Reserved by You
                  </button>
                ) : selectedBooth.canReserve === true && !hasExistingReservation ? (
                  <button
                    type="button"
                    className="exhibitor-primary-btn"
                    disabled={loading}
                    onClick={() => onReserve(selectedBooth)}
                  >
                    Reserve This Booth
                  </button>
                ) : (
                  <button type="button" className="exhibitor-secondary-btn" disabled>
                    {hasExistingReservation
                      ? "Expo Booth Already Reserved"
                      : "Booth Unavailable"}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ======================================
// EXHIBITOR PORTAL
// ======================================

function ExhibitorPortal() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("exhibitorUser")
      ) || null;
    } catch {
      return null;
    }
  });

  const [activeSection, setActiveSection] = useState("overview");

  const [isSignup, setIsSignup] = useState(false);

  const [authData, setAuthData] = useState({
    name: "",
    email: "",
    password: ""
  });

  // Company Profile States

  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState(emptyProfile);
  const [editingProfile, setEditingProfile] = useState(false);

  // Expo Application States

  const [expos, setExpos] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedExpo, setSelectedExpo] = useState("");
  const [applicationDescription, setApplicationDescription] =
    useState("");

  // Application Document States

  const [applicationFiles, setApplicationFiles] = useState([]);
  const [documentLoading, setDocumentLoading] = useState(false);

  // Booth Reservation States

  const [availableBooths, setAvailableBooths] = useState([]);
  const [myBooths, setMyBooths] = useState([]);
  const [selectedBoothExpo, setSelectedBoothExpo] = useState("");
  const [boothLoading, setBoothLoading] = useState(false);

  // Interactive Floor Plan States

  const [floorPlan, setFloorPlan] = useState(null);
  const [floorPlanError, setFloorPlanError] = useState("");
  const boothRequestRef = useRef(0);

  // Products & Services States

  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productLoading, setProductLoading] = useState(false);

  // Staff Management States

  const [staff, setStaff] = useState([]);
  const [staffForm, setStaffForm] = useState(emptyStaff);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [staffLoading, setStaffLoading] = useState(false);

  // Support Ticket States

  const [supportTickets, setSupportTickets] = useState([]);
  const [supportForm, setSupportForm] = useState(emptySupportTicket);
  const [supportLoading, setSupportLoading] = useState(false);

  // General States

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const approvedApplications = applications.filter(
    (application) =>
      String(application.status).toLowerCase() === "approved"
  );

  const approvedExpoIds = approvedApplications.map(getExpoId);

  const approvedExpos = expos.filter((expo) =>
    approvedExpoIds.includes(String(expo._id))
  );

  const activeProducts = products.filter(
    (product) =>
      String(product.status).toLowerCase() === "active"
  );

  // ======================================
  // MENU NAVIGATION
  // ======================================

  const handleMenuChange = (section) => {
    setActiveSection(section);
    setError("");
    setMessage("");

    if (
      section === "booths" &&
      !boothLoading &&
      !pageLoading &&
      !documentLoading
    ) {
      loadBoothData(selectedBoothExpo);
    }
  };

  // ======================================
  // LOAD PRODUCTS & SERVICES
  // ======================================

  const loadProducts = async () => {
    const token = localStorage.getItem("exhibitorToken");

    try {
      const result = await getMyExhibitorProducts();

      if (localStorage.getItem("exhibitorToken") === token) {
        setProducts(getList(result, ["products"]));
      }
    } catch (err) {
      if (localStorage.getItem("exhibitorToken") === token) {
        setError(err.message || "Unable to load products.");
      }
    }
  };

  const refreshProducts = async () => {
    setProductLoading(true);
    setError("");
    setMessage("");

    try {
      await loadProducts();
    } finally {
      setProductLoading(false);
    }
  };

  // ======================================
  // LOAD STAFF
  // ======================================

  const loadStaff = async () => {
    try {
      const result = await getMyExhibitorStaff();

      setStaff(getList(result, ["staff", "employees"]));
    } catch (err) {
      setError(err.message);
    }
  };

  // ======================================
  // LOAD SUPPORT TICKETS
  // ======================================

  const loadSupportTickets = async () => {
    try {
      const result = await getMyExhibitorSupportTickets();

      setSupportTickets(
        getList(result, ["tickets", "supportTickets"])
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // ======================================
  // LOAD BOOTHS AND INTERACTIVE FLOOR PLAN
  // ======================================

  const loadBoothData = async (expoId) => {
    const requestId = ++boothRequestRef.current;
    const token = localStorage.getItem("exhibitorToken");

    setBoothLoading(true);
    setAvailableBooths([]);
    setFloorPlan(null);
    setFloorPlanError("");

    const isCurrentRequest = () =>
      boothRequestRef.current === requestId &&
      localStorage.getItem("exhibitorToken") === token;

    try {
      const [availableResult, myResult, floorResult] =
        await Promise.allSettled([
          expoId
            ? getAvailableExhibitorBooths(expoId)
            : Promise.resolve({ booths: [] }),

          getMyExhibitorBooths(),

          expoId
            ? getExhibitorBoothFloorPlan(expoId)
            : Promise.resolve(null)
        ]);

      if (!isCurrentRequest()) return;

      // Available Booth Cards

      if (availableResult.status === "fulfilled") {
        setAvailableBooths(
          getList(availableResult.value, ["booths", "availableBooths"])
        );
      } else {
        setAvailableBooths([]);
        setError(
          availableResult.reason?.message ||
          "Unable to load available booths."
        );
      }

      // My Reserved Booths

      if (myResult.status === "fulfilled") {
        setMyBooths(
          getList(myResult.value, ["booths", "reservations", "myBooths"])
        );
      } else {
        setError(
          myResult.reason?.message ||
          "Unable to load reserved booths."
        );
      }

      // Interactive Floor Plan

      if (floorResult.status === "fulfilled") {
        setFloorPlan(floorResult.value);
      } else {
        setFloorPlan(null);
        setFloorPlanError(
          floorResult.reason?.message ||
          "Unable to load the booth floor plan."
        );
      }
    } catch (err) {
      if (isCurrentRequest()) {
        setError(err.message || "Unable to load booth information.");
      }
    } finally {
      if (isCurrentRequest()) {
        setBoothLoading(false);
      }
    }
  };

  const handleBoothExpoChange = (expoId) => {
    setSelectedBoothExpo(expoId);
    setError("");
    setMessage("");

    loadBoothData(expoId);
  };

  const refreshBoothData = async () => {
    setError("");
    setMessage("");

    await loadBoothData(selectedBoothExpo);
  };

  // ======================================
  // LOAD APPLICATION LIST
  // ======================================

  const loadApplicationList = async () => {
    const result = await getMyExhibitorApplications();

    const loadedApplications = getList(
      result,
      ["applications"]
    );

    setApplications(loadedApplications);

    return loadedApplications;
  };

  // ======================================
  // REFRESH APPLICATIONS
  // ======================================

  const refreshApplications = async () => {
    setDocumentLoading(true);
    setError("");
    setMessage("");

    try {
      const loadedApplications = await loadApplicationList();

      const approvedIds = loadedApplications
        .filter(
          (application) =>
            String(application.status).toLowerCase() ===
            "approved"
        )
        .map(getExpoId);

      const currentExpoIsApproved = approvedIds.includes(
        String(selectedBoothExpo)
      );

      const firstApprovedExpo = expos.find((expo) =>
        approvedIds.includes(String(expo._id))
      );

      const nextBoothExpo = currentExpoIsApproved
        ? selectedBoothExpo
        : firstApprovedExpo?._id || "";

      setSelectedBoothExpo(nextBoothExpo);

      await loadBoothData(nextBoothExpo);

      setMessage("Applications refreshed successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setDocumentLoading(false);
    }
  };

  // ======================================
  // LOAD EXHIBITOR DASHBOARD
  // ======================================

  const loadPortal = async () => {
    setPageLoading(true);
    setError("");

    try {
      const [
        profileResult,
        expoResult,
        applicationResult
      ] = await Promise.allSettled([
        getExhibitorProfile(),
        getPublishedExposForExhibitor(),
        getMyExhibitorApplications()
      ]);

      if (profileResult.status === "fulfilled") {
        const currentProfile =
          profileResult.value.profile || null;

        setProfile(currentProfile);
        setProfileForm(getProfileForm(currentProfile));
        setEditingProfile(false);
      } else {
        setProfile(null);
        setProfileForm(emptyProfile);

        const profileError = String(
          profileResult.reason?.message || ""
        ).toLowerCase();

        if (!profileError.includes("not found")) {
          setError(
            profileResult.reason?.message ||
              "Unable to load profile."
          );
        }
      }

      let loadedExpos = [];
      let loadedApplications = [];

      if (expoResult.status === "fulfilled") {
        loadedExpos = getList(expoResult.value, ["expos"]);

        setExpos(loadedExpos);
      } else {
        setError(expoResult.reason.message);
      }

      if (applicationResult.status === "fulfilled") {
        loadedApplications = getList(
          applicationResult.value,
          ["applications"]
        );

        setApplications(loadedApplications);
      } else {
        setError(applicationResult.reason.message);
      }

      const approvedIds = loadedApplications
        .filter(
          (application) =>
            String(application.status).toLowerCase() ===
            "approved"
        )
        .map(getExpoId);

      const firstApprovedExpo = loadedExpos.find((expo) =>
        approvedIds.includes(String(expo._id))
      );

      const initialBoothExpo = firstApprovedExpo?._id || "";

      setSelectedBoothExpo(initialBoothExpo);

      await Promise.all([
        loadBoothData(initialBoothExpo),
        loadProducts(),
        loadStaff(),
        loadSupportTickets()
      ]);
    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    if (localStorage.getItem("exhibitorToken")) {
      loadPortal();
    }
  }, []);

  // ======================================
  // AUTHENTICATION INPUT
  // ======================================

  const handleAuthChange = (e) => {
    const { name, value } = e.target;

    setAuthData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // ======================================
  // LOGIN / SIGNUP
  // ======================================

  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      let result;

      if (isSignup) {
        result = await exhibitorSignup(
          authData.name.trim(),
          authData.email.trim(),
          authData.password
        );
      } else {
        result = await exhibitorLogin(
          authData.email.trim(),
          authData.password
        );
      }

      setUser(result.user);
      setActiveSection("overview");

      setMessage(
        isSignup
          ? "Exhibitor account created successfully."
          : "Login successful."
      );

      setAuthData({
        name: "",
        email: "",
        password: ""
      });

      await loadPortal();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // COMPANY PROFILE
  // ======================================

  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      let result;

      if (profile) {
        result = await updateExhibitorProfile(profileForm);
      } else {
        result = await createExhibitorProfile(profileForm);
      }

      setProfile(result.profile);
      setProfileForm(getProfileForm(result.profile));
      setEditingProfile(false);

      setMessage(
        profile
          ? "Company profile updated successfully."
          : "Company profile created successfully."
      );

      const [
        expoResult,
        applicationResult
      ] = await Promise.allSettled([
        getPublishedExposForExhibitor(),
        getMyExhibitorApplications()
      ]);

      if (expoResult.status === "fulfilled") {
        setExpos(getList(expoResult.value, ["expos"]));
      }

      if (applicationResult.status === "fulfilled") {
        setApplications(
          getList(applicationResult.value, ["applications"])
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // EXPO APPLICATION
  // ======================================

  const hasAppliedForExpo = (expoId) => {
    return applications.some(
      (application) =>
        getExpoId(application) === String(expoId)
    );
  };

  const isDeadlinePassed = (expo) => {
    return Boolean(
      expo.registrationDeadline &&
        new Date(expo.registrationDeadline).getTime() <
          new Date().setHours(0, 0, 0, 0)
    );
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!profile) {
      setError("Please create your Company Profile first.");
      return;
    }

    if (!selectedExpo) {
      setError("Please select an Expo.");
      return;
    }

    if (applicationDescription.trim().length < 10) {
      setError(
        "Application description must contain at least 10 characters."
      );
      return;
    }

    const documentError = validateDocumentSelection(
      applicationFiles
    );

    if (documentError) {
      setError(documentError);
      return;
    }

    setLoading(true);

    try {
      const result = await submitExhibitorApplication(
        selectedExpo,
        applicationDescription.trim(),
        applicationFiles
      );

      setMessage(
        result.message ||
          "Expo application submitted successfully."
      );

      setSelectedExpo("");
      setApplicationDescription("");
      setApplicationFiles([]);

      try {
        await loadApplicationList();
      } catch {
        setError(
          "Application submitted successfully, but the application list could not be refreshed. Please refresh My Applications."
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ======================================
  // UPLOAD APPLICATION DOCUMENTS
  // ======================================

  const handleUploadDocuments = async (
    application,
    files
  ) => {
    setError("");
    setMessage("");

    if (
      String(application.status).toLowerCase() !== "pending"
    ) {
      setError(
        "Documents can only be added to pending applications."
      );
      return false;
    }

    if (files.length === 0) {
      setError("Please select at least one document.");
      return false;
    }

    const existingDocuments =
      getApplicationDocuments(application);

    const remainingDocuments = Math.max(
      0,
      MAX_DOCUMENTS - existingDocuments.length
    );

    const validationError = validateDocumentSelection(
      files,
      remainingDocuments
    );

    if (validationError) {
      setError(validationError);
      return false;
    }

    setDocumentLoading(true);

    try {
      const result =
        await uploadExhibitorApplicationDocuments(
          application._id,
          files
        );

      setMessage(
        result.message || "Documents uploaded successfully."
      );

      try {
        await loadApplicationList();
      } catch {
        setError(
          "Documents uploaded successfully, but the list could not be refreshed. Please refresh My Applications."
        );
      }

      return true;
    } catch (err) {
      setError(
        err.message || "Unable to upload documents."
      );

      return false;
    } finally {
      setDocumentLoading(false);
    }
  };

  // ======================================
  // DOWNLOAD APPLICATION DOCUMENT
  // ======================================

  const handleDownloadDocument = async (
    application,
    documentItem
  ) => {
    setError("");
    setMessage("");

    const documentId =
      documentItem._id ||
      documentItem.id ||
      documentItem.documentId;

    if (!documentId) {
      setError("Document ID is missing.");
      return;
    }

    setDocumentLoading(true);

    try {
      await downloadExhibitorApplicationDocument(
        application._id,
        documentId,
        documentItem.originalName || "document"
      );

      setMessage("Document download started.");
    } catch (err) {
      setError(
        err.message || "Unable to download document."
      );
    } finally {
      setDocumentLoading(false);
    }
  };

  // ======================================
  // DELETE APPLICATION DOCUMENT
  // ======================================

  const handleDeleteDocument = async (
    application,
    documentItem
  ) => {
    setError("");
    setMessage("");

    if (
      String(application.status).toLowerCase() !== "pending"
    ) {
      setError(
        "Documents can only be deleted from pending applications."
      );
      return;
    }

    const documentId =
      documentItem._id ||
      documentItem.id ||
      documentItem.documentId;

    if (!documentId) {
      setError("Document ID is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${
        documentItem.originalName || "this document"
      }"?`
    );

    if (!confirmed) return;

    setDocumentLoading(true);

    try {
      const result =
        await deleteExhibitorApplicationDocument(
          application._id,
          documentId
        );

      setMessage(
        result.message || "Document deleted successfully."
      );

      try {
        await loadApplicationList();
      } catch {
        setError(
          "Document deleted, but the list could not be refreshed. Please refresh My Applications."
        );
      }
    } catch (err) {
      setError(
        err.message || "Unable to delete document."
      );
    } finally {
      setDocumentLoading(false);
    }
  };

  // ======================================
  // RESERVE BOOTH
  // ======================================

  const handleReserveBooth = async (booth) => {
    if (boothLoading || documentLoading) return;

    const token = localStorage.getItem("exhibitorToken");

    setError("");
    setMessage("");

    const boothExpoId = getExpoId(booth);

    const isApproved = approvedExpoIds.includes(boothExpoId);

    if (!isApproved) {
      setError(
        "Your application for this Expo must be approved first."
      );
      return;
    }

    const alreadyReservedForExpo = myBooths.some(
      (item) =>
        getExpoId(item) === boothExpoId &&
        ["reserved", "booked"].includes(
          String(item.status).toLowerCase()
        )
    );

    if (
      alreadyReservedForExpo ||
      (
        String(selectedBoothExpo) === boothExpoId &&
        floorPlan?.hasExistingReservation
      )
    ) {
      setError(
        "You already have a reserved booth for this Expo."
      );
      return;
    }

    const floorBooth = floorPlan?.booths?.find(
      (item) => String(item._id) === String(booth._id)
    );

    if (
      booth.status !== "available" ||
      booth.canReserve === false ||
      floorBooth?.canReserve === false
    ) {
      setError("This booth is no longer available.");
      return;
    }

    const confirmed = window.confirm(
      `Do you want to reserve Booth ${booth.boothNumber}?`
    );

    if (!confirmed) return;

    setBoothLoading(true);

    try {
      const result = await reserveExhibitorBooth(booth._id);

      if (localStorage.getItem("exhibitorToken") !== token) return;

      setMessage(
        result.message || "Booth reserved successfully."
      );

      await loadBoothData(selectedBoothExpo);
    } catch (err) {
      if (localStorage.getItem("exhibitorToken") === token) {
        setError(err.message || "Unable to reserve booth.");

        // Refresh availability if the reservation fails.
        await loadBoothData(selectedBoothExpo);
      }
    } finally {
      if (localStorage.getItem("exhibitorToken") === token) {
        setBoothLoading(false);
      }
    }
  };

  // ======================================
  // PRODUCTS & SERVICES FORM
  // ======================================

  const handleProductChange = (e) => {
    const { name, value } = e.target;

    setProductForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const resetProductForm = () => {
    setProductForm(emptyProduct);
    setEditingProductId(null);
  };

  // ======================================
  // ADD / UPDATE PRODUCT
  // ======================================

  const handleProductSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (
      !productForm.name.trim() ||
      !productForm.description.trim() ||
      !productForm.category.trim()
    ) {
      setError(
        "Please provide all required product or service details."
      );
      return;
    }

    const price = Number(productForm.price);

    if (
      String(productForm.price).trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Please enter a valid product price.");
      return;
    }

    setProductLoading(true);

    try {
      const productData = {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        category: productForm.category.trim(),
        price,
        image: productForm.image.trim()
      };

      let result;

      if (editingProductId) {
        result = await updateExhibitorProduct(
          editingProductId,
          {
            ...productData,
            status: productForm.status
          }
        );

        setMessage(
          result.message || "Product updated successfully."
        );
      } else {
        result = await createExhibitorProduct(productData);

        setMessage(
          result.message || "Product created successfully."
        );
      }

      resetProductForm();

      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setProductLoading(false);
    }
  };

  // ======================================
  // EDIT PRODUCT
  // ======================================

  const handleEditProduct = (product) => {
    setProductForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category || "",
      price: product.price ?? "",
      image: product.image || "",
      status: String(
        product.status || "active"
      ).toLowerCase()
    });

    setEditingProductId(product._id);
    setError("");
    setMessage("");
    setActiveSection("products");

    setTimeout(() => {
      document
        .getElementById("exhibitor-product-form")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
    }, 100);
  };

  // ======================================
  // CHANGE PRODUCT STATUS
  // ======================================

  const handleProductStatus = async (product) => {
    const nextStatus =
      String(product.status).toLowerCase() === "active"
        ? "inactive"
        : "active";

    setProductLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await updateExhibitorProduct(
        product._id,
        {
          status: nextStatus
        }
      );

      setMessage(
        result.message || `Product marked as ${nextStatus}.`
      );

      if (editingProductId === product._id) {
        setProductForm((previous) => ({
          ...previous,
          status: nextStatus
        }));
      }

      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setProductLoading(false);
    }
  };

  // ======================================
  // DELETE PRODUCT
  // ======================================

  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setProductLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await deleteExhibitorProduct(
        product._id
      );

      setMessage(
        result.message || "Product deleted successfully."
      );

      if (editingProductId === product._id) {
        resetProductForm();
      }

      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    } finally {
      setProductLoading(false);
    }
  };

  // ======================================
  // STAFF FORM
  // ======================================

  const handleStaffChange = (e) => {
    const { name, value } = e.target;

    setStaffForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const resetStaffForm = () => {
    setStaffForm(emptyStaff);
    setEditingStaffId(null);
  };

  // ======================================
  // ADD / UPDATE STAFF
  // ======================================

  const handleStaffSubmit = async (e) => {
    e.preventDefault();

    setStaffLoading(true);
    setError("");
    setMessage("");

    try {
      const staffData = {
        name: staffForm.name.trim(),
        email: staffForm.email.trim().toLowerCase(),
        phone: staffForm.phone.trim(),
        designation: staffForm.designation.trim()
      };

      let result;

      if (editingStaffId) {
        result = await updateExhibitorStaff(
          editingStaffId,
          {
            ...staffData,
            status: staffForm.status
          }
        );

        setMessage(
          result.message || "Staff member updated successfully."
        );
      } else {
        result = await createExhibitorStaff(staffData);

        setMessage(
          result.message || "Staff member added successfully."
        );
      }

      resetStaffForm();

      await loadStaff();
    } catch (err) {
      setError(err.message);
    } finally {
      setStaffLoading(false);
    }
  };

  // ======================================
  // EDIT STAFF
  // ======================================

  const handleEditStaff = (staffMember) => {
    setStaffForm({
      name: staffMember.name || "",
      email: staffMember.email || "",
      phone: staffMember.phone || "",
      designation: staffMember.designation || "",
      status: String(
        staffMember.status || "active"
      ).toLowerCase()
    });

    setEditingStaffId(staffMember._id);
    setError("");
    setMessage("");
    setActiveSection("staff");

    setTimeout(() => {
      document
        .getElementById("exhibitor-staff-form")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
    }, 100);
  };

  // ======================================
  // DELETE STAFF
  // ======================================

  const handleDeleteStaff = async (staffMember) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${staffMember.name}?`
    );

    if (!confirmed) return;

    setStaffLoading(true);
    setError("");
    setMessage("");

    try {
      const result = await deleteExhibitorStaff(
        staffMember._id
      );

      setMessage(
        result.message || "Staff member deleted successfully."
      );

      if (editingStaffId === staffMember._id) {
        resetStaffForm();
      }

      await loadStaff();
    } catch (err) {
      setError(err.message);
    } finally {
      setStaffLoading(false);
    }
  };

  // ======================================
  // SUPPORT TICKETS
  // ======================================

  const handleSupportChange = (e) => {
    const { name, value } = e.target;

    setSupportForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSupportSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (supportForm.subject.trim().length < 5) {
      setError(
        "Subject must contain at least 5 characters."
      );
      return;
    }

    if (supportForm.message.trim().length < 10) {
      setError(
        "Message must contain at least 10 characters."
      );
      return;
    }

    setSupportLoading(true);

    try {
      const ticketData = {
        subject: supportForm.subject.trim(),
        category: supportForm.category,
        message: supportForm.message.trim()
      };

      const result = await createExhibitorSupportTicket(
        ticketData
      );

      setMessage(
        result.message ||
          "Support ticket submitted successfully."
      );

      setSupportForm(emptySupportTicket);

      await loadSupportTickets();
    } catch (err) {
      setError(err.message);
    } finally {
      setSupportLoading(false);
    }
  };

  // ======================================
  // LOGOUT
  // ======================================

  const handleLogout = () => {
    exhibitorLogout();

    boothRequestRef.current += 1;

    setUser(null);
    setProfile(null);
    setProfileForm(emptyProfile);
    setEditingProfile(false);

    setExpos([]);
    setApplications([]);
    setSelectedExpo("");
    setApplicationDescription("");
    setApplicationFiles([]);
    setDocumentLoading(false);

    setAvailableBooths([]);
    setMyBooths([]);
    setSelectedBoothExpo("");
    setFloorPlan(null);
    setFloorPlanError("");

    setProducts([]);
    resetProductForm();

    setStaff([]);
    resetStaffForm();

    setSupportTickets([]);
    setSupportForm(emptySupportTicket);

    setActiveSection("overview");
    setIsSignup(false);

    setAuthData({
      name: "",
      email: "",
      password: ""
    });

    setLoading(false);
    setPageLoading(false);
    setProductLoading(false);
    setStaffLoading(false);
    setSupportLoading(false);
    setBoothLoading(false);

    setMessage("");
    setError("");
  };

  // ======================================
  // DASHBOARD STATISTICS
  // ======================================

  const dashboardStats = [
    {
      title: "Published Expos",
      value: expos.length,
      icon: "▦",
      description: "Available opportunities"
    },
    {
      title: "My Applications",
      value: applications.length,
      icon: "▤",
      description: "Submitted applications"
    },
    {
      title: "Approved Applications",
      value: approvedApplications.length,
      icon: "✓",
      description: "Approved participation requests"
    },
    {
      title: "Products & Services",
      value: products.length,
      icon: "▧",
      description: `${activeProducts.length} active listings`
    },
    {
      title: "Company Staff",
      value: staff.length,
      icon: "♙",
      description: "Registered staff members"
    },
    {
      title: "Reserved Booths",
      value: myBooths.length,
      icon: "◇",
      description: "Your booth reservations"
    },
    {
      title: "Support Tickets",
      value: supportTickets.length,
      icon: "✉",
      description: "Submitted support requests"
    }
  ];

  const currentSectionTitle =
    menuItems.find(
      (item) => item.id === activeSection
    )?.label || "Dashboard";

  // ======================================
  // LOGIN / SIGNUP SCREEN
  // ======================================

  if (!localStorage.getItem("exhibitorToken")) {
    return (
      <div className="exhibitor-auth-page">
        <div className="exhibitor-auth-card">
          <div className="exhibitor-brand">
            EVENTSPHERE
          </div>

          <p className="exhibitor-subtitle">
            Exhibitor Portal
          </p>

          <h2>
            {isSignup
              ? "Create Exhibitor Account"
              : "Welcome Back"}
          </h2>

          <p className="exhibitor-muted">
            {isSignup
              ? "Register your company to participate in expos."
              : "Login to manage your company and expo applications."}
          </p>

          {error && (
            <div className="exhibitor-alert error">
              {error}
            </div>
          )}

          {message && (
            <div className="exhibitor-alert success">
              {message}
            </div>
          )}

          <form onSubmit={handleAuthSubmit}>
            {isSignup && (
              <div className="exhibitor-field">
                <label>Full Name</label>

                <input
                  name="name"
                  value={authData.name}
                  onChange={handleAuthChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>
            )}

            <div className="exhibitor-field">
              <label>Email Address</label>

              <input
                type="email"
                name="email"
                value={authData.email}
                onChange={handleAuthChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="exhibitor-field">
              <label>Password</label>

              <input
                type="password"
                name="password"
                value={authData.password}
                onChange={handleAuthChange}
                placeholder="Enter your password"
                required
              />
            </div>

            <button
              type="submit"
              className="exhibitor-primary-btn"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create Account"
                  : "Login"}
            </button>
          </form>

          <p className="exhibitor-switch">
            {isSignup
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
                setMessage("");
              }}
              disabled={loading}
            >
              {isSignup ? "Login" : "Sign Up"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ======================================
  // EXHIBITOR DASHBOARD
  // ======================================

  return (
    <div className="exhibitor-dashboard">
      <div className="exhibitor-layout">

        {/* SIDEBAR */}

        <aside className="exhibitor-sidebar">
          <div className="exhibitor-sidebar-heading">
            <span className="exhibitor-sidebar-avatar">
              ES
            </span>

            <div>
              <strong>EventSphere</strong>
              <span>Exhibitor Portal</span>
            </div>
          </div>

          <p className="exhibitor-menu-label">
            MAIN MENU
          </p>

          <nav className="exhibitor-sidebar-nav">
            {menuItems.map((item) => (
              <button
                type="button"
                key={item.id}
                className={
                  activeSection === item.id
                    ? "exhibitor-nav-item active"
                    : "exhibitor-nav-item"
                }
                onClick={() => handleMenuChange(item.id)}
                aria-current={
                  activeSection === item.id
                    ? "page"
                    : undefined
                }
              >
                <span className="exhibitor-nav-icon">
                  {item.icon}
                </span>

                <span>{item.label}</span>

                {item.id === "applications" &&
                  applications.length > 0 && (
                    <span className="exhibitor-nav-count">
                      {applications.length}
                    </span>
                  )}

                {item.id === "products" &&
                  products.length > 0 && (
                    <span className="exhibitor-nav-count">
                      {products.length}
                    </span>
                  )}
              </button>
            ))}
          </nav>

          <div className="exhibitor-sidebar-bottom">
            <button
              type="button"
              className="exhibitor-sidebar-logout"
              onClick={handleLogout}
              disabled={
                loading ||
                pageLoading ||
                productLoading ||
                staffLoading ||
                supportLoading ||
                boothLoading ||
                documentLoading
              }
            >
              <span>↪</span> Logout
            </button>
          </div>
        </aside>

        {/* MAIN WORKSPACE */}

        <div className="exhibitor-workspace">

          {/* HEADER */}

          <header className="exhibitor-header">
            <div>
              <h2 className="edit">
                {currentSectionTitle}
              </h2>

              <span>Exhibitor Portal</span>
            </div>

            <div className="exhibitor-header-right">
              <div className="exhibitor-user-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "E"}
              </div>

              <div className="exhibitor-user-details">
                <span>Welcome back</span>

                <strong>
                  {user?.name || "Exhibitor"}
                </strong>
              </div>
            </div>
          </header>

          <main className="exhibitor-content">
            {error && (
              <div
                className="exhibitor-alert error"
                role="alert"
              >
                {error}
              </div>
            )}

            {message && (
              <div
                className="exhibitor-alert success"
                role="status"
              >
                {message}
              </div>
            )}

            {pageLoading ? (
              <div className="exhibitor-loading">
                Loading your dashboard...
              </div>
            ) : (
              <>

                {/* DASHBOARD OVERVIEW */}

                {activeSection === "overview" && (
                  <>
                    <section className="exhibitor-overview-welcome">
                      <div>
                        <p className="exhibitor-eyebrow">
                          YOUR BUSINESS SPACE
                        </p>

                        <h2 className="title">
                          Welcome to EventSphere
                        </h2>

                        <p className="subtitle">
                          Manage your company profile, products,
                          expo applications, staff members, support
                          requests and booth reservations from one
                          place.
                        </p>
                      </div>

                      <div
                        className="exhibitor-banner-mark"
                        aria-hidden="true"
                      >
                        ES
                      </div>
                    </section>

                    <div className="exhibitor-stat-grid">
                      {dashboardStats.map((stat) => (
                        <div
                          className="exhibitor-stat-card"
                          key={stat.title}
                        >
                          <div
                            className="exhibitor-stat-icon"
                            aria-hidden="true"
                          >
                            {stat.icon}
                          </div>

                          <div className="exhibitor-stat-details">
                            <span>{stat.title}</span>
                            <strong>{stat.value}</strong>
                            <small>{stat.description}</small>
                          </div>
                        </div>
                      ))}
                    </div>

                    {!profile && (
                      <section className="exhibitor-section">
                        <SectionHeading
                          title="Complete Your Company Profile"
                          description="Add your company information before applying for expos."
                        />

                        <button
                          type="button"
                          className="exhibitor-primary-btn"
                          onClick={() => handleMenuChange("profile")}
                        >
                          Create Company Profile
                        </button>
                      </section>
                    )}

                    <section className="exhibitor-section">
                      <SectionHeading
                        eyebrow="QUICK ACCESS"
                        title="Manage Your Account"
                        description="Choose a section to continue."
                      />

                      <div className="exhibitor-quick-grid">
                        {menuItems
                          .filter((item) => item.id !== "overview")
                          .map((item) => (
                            <button
                              type="button"
                              key={item.id}
                              className="exhibitor-quick-card"
                              onClick={() =>
                                handleMenuChange(item.id)
                              }
                            >
                              <span>{item.icon}</span>
                              <strong>{item.label}</strong>
                              <small aria-hidden="true">→</small>
                            </button>
                          ))}
                      </div>
                    </section>
                  </>
                )}

                {/* COMPANY PROFILE */}

                {activeSection === "profile" && (
                  <section className="exhibitor-section">
                    <SectionHeading
                      eyebrow="COMPANY INFORMATION"
                      title="Company Profile"
                      description="Add your business details to apply for published expos."
                    >
                      {profile && !editingProfile && (
                        <button
                          type="button"
                          className="exhibitor-secondary-btn"
                          onClick={() => setEditingProfile(true)}
                        >
                          Edit Profile
                        </button>
                      )}
                    </SectionHeading>

                    {!profile || editingProfile ? (
                      <form
                        className="exhibitor-profile-form"
                        onSubmit={handleProfileSubmit}
                      >
                        <div className="exhibitor-form-grid">
                          <div className="exhibitor-field">
                            <label>Company Name *</label>
                            <input
                              name="companyName"
                              value={profileForm.companyName}
                              onChange={handleProfileChange}
                              required
                            />
                          </div>

                          <div className="exhibitor-field">
                            <label>Industry *</label>
                            <input
                              name="industry"
                              value={profileForm.industry}
                              onChange={handleProfileChange}
                              required
                            />
                          </div>

                          <div className="exhibitor-field">
                            <label>Phone *</label>
                            <input
                              name="phone"
                              value={profileForm.phone}
                              onChange={handleProfileChange}
                              required
                            />
                          </div>

                          <div className="exhibitor-field">
                            <label>Website</label>
                            <input
                              name="website"
                              value={profileForm.website}
                              onChange={handleProfileChange}
                              placeholder="https://yourcompany.com"
                            />
                          </div>

                          <div className="exhibitor-field full-width">
                            <label>Company Description *</label>
                            <textarea
                              name="description"
                              value={profileForm.description}
                              onChange={handleProfileChange}
                              rows="4"
                              required
                            />
                          </div>

                          <div className="exhibitor-field full-width">
                            <label>Address *</label>
                            <textarea
                              name="address"
                              value={profileForm.address}
                              onChange={handleProfileChange}
                              rows="2"
                              required
                            />
                          </div>

                          <div className="exhibitor-field full-width">
                            <label>Company Logo URL</label>
                            <input
                              name="logo"
                              value={profileForm.logo}
                              onChange={handleProfileChange}
                              placeholder="Optional logo URL"
                            />
                          </div>
                        </div>

                        <div className="exhibitor-form-actions">
                          <button
                            type="submit"
                            className="exhibitor-primary-btn"
                            disabled={loading || documentLoading}
                          >
                            {loading
                              ? "Saving..."
                              : profile
                                ? "Update Profile"
                                : "Create Profile"}
                          </button>

                          {profile && (
                            <button
                              type="button"
                              className="exhibitor-cancel-btn"
                              onClick={() => {
                                setEditingProfile(false);
                                setProfileForm(
                                  getProfileForm(profile)
                                );
                              }}
                              disabled={loading}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    ) : (
                      <div className="exhibitor-profile-card">
                        <div className="exhibitor-company-avatar">
                          {profile.logo ? (
                            <img
                              src={profile.logo}
                              alt="Company Logo"
                            />
                          ) : (
                            profile.companyName
                              ?.charAt(0)
                              ?.toUpperCase() || "C"
                          )}
                        </div>

                        <div className="exhibitor-company-details">
                          <h3>{profile.companyName}</h3>

                          <span className="exhibitor-industry">
                            {profile.industry}
                          </span>

                          <p>{profile.description}</p>

                          <div className="exhibitor-info-grid">
                            <InfoItem
                              label="Phone"
                              value={profile.phone}
                            />

                            <InfoItem
                              label="Website"
                              value={profile.website || "Not provided"}
                            />

                            <InfoItem
                              label="Address"
                              value={profile.address}
                              fullWidth
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* EXPLORE EXPOS */}

                {activeSection === "expos" && (
                  <>
                    {!profile ? (
                      <EmptyState>
                        <p>
                          Please create your Company Profile
                          before applying for an Expo.
                        </p>

                        <button
                          type="button"
                          className="exhibitor-primary-btn"
                          onClick={() => handleMenuChange("profile")}
                        >
                          Create Company Profile
                        </button>
                      </EmptyState>
                    ) : (
                      <>
                        <section className="exhibitor-section">
                          <SectionHeading
                            eyebrow="PARTICIPATION"
                            title="Published Expos"
                            description="Explore published expos and apply for participation."
                          />

                          {expos.length === 0 ? (
                            <EmptyState>
                              No published expos are currently
                              available.
                            </EmptyState>
                          ) : (
                            <div className="exhibitor-expo-grid">
                              {expos.map((expo) => {
                                const alreadyApplied =
                                  hasAppliedForExpo(expo._id);

                                const deadlinePassed =
                                  isDeadlinePassed(expo);

                                return (
                                  <article
                                    className="exhibitor-expo-card"
                                    key={expo._id}
                                  >
                                    <div className="exhibitor-expo-top">
                                      <span className="exhibitor-published-badge">
                                        Published
                                      </span>

                                      <span className="exhibitor-expo-year">
                                        {new Date(
                                          expo.startDate
                                        ).getFullYear()}
                                      </span>
                                    </div>

                                    <h3>{expo.title}</h3>

                                    <p className="exhibitor-expo-description">
                                      {expo.description}
                                    </p>

                                    <div className="exhibitor-expo-meta">
                                      <InfoItem
                                        label="Venue"
                                        value={expo.venue}
                                      />

                                      <InfoItem
                                        label="Location"
                                        value={expo.location}
                                      />

                                      <InfoItem
                                        label="Start Date"
                                        value={formatDate(expo.startDate)}
                                      />

                                      <InfoItem
                                        label="End Date"
                                        value={formatDate(expo.endDate)}
                                      />

                                      <InfoItem
                                        label="Application Deadline"
                                        value={formatDate(
                                          expo.registrationDeadline
                                        )}
                                      />
                                    </div>

                                    {alreadyApplied ? (
                                      <button
                                        type="button"
                                        className="exhibitor-disabled-btn"
                                        disabled
                                      >
                                        Already Applied
                                      </button>
                                    ) : deadlinePassed ? (
                                      <button
                                        type="button"
                                        className="exhibitor-disabled-btn"
                                        disabled
                                      >
                                        Deadline Passed
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="exhibitor-primary-btn"
                                        disabled={loading || documentLoading}
                                        onClick={() => {
                                          setSelectedExpo(expo._id);
                                          setError("");
                                          setMessage("");

                                          document
                                            .getElementById(
                                              "exhibitor-application-form"
                                            )
                                            ?.scrollIntoView({
                                              behavior: "smooth",
                                              block: "center"
                                            });
                                        }}
                                      >
                                        Apply for This Expo
                                      </button>
                                    )}
                                  </article>
                                );
                              })}
                            </div>
                          )}
                        </section>

                        {/* EXPO APPLICATION FORM */}

                        <section
                          className="exhibitor-section"
                          id="exhibitor-application-form"
                        >
                          <SectionHeading
                            eyebrow="SUBMIT REQUEST"
                            title="Expo Application Form"
                            description="Explain why your company wants to participate."
                          />

                          <form
                            className="exhibitor-profile-form"
                            onSubmit={handleApplicationSubmit}
                          >
                            <div className="exhibitor-field">
                              <label>Select Expo *</label>

                              <select
                                value={selectedExpo}
                                disabled={loading || documentLoading}
                                onChange={(e) =>
                                  setSelectedExpo(e.target.value)
                                }
                                required
                              >
                                <option value="">
                                  Choose an Expo
                                </option>

                                {expos.map((expo) => (
                                  <option
                                    key={expo._id}
                                    value={expo._id}
                                    disabled={
                                      hasAppliedForExpo(expo._id) ||
                                      isDeadlinePassed(expo)
                                    }
                                  >
                                    {expo.title}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="exhibitor-field">
                              <label>Application Description *</label>

                              <textarea
                                value={applicationDescription}
                                onChange={(e) =>
                                  setApplicationDescription(
                                    e.target.value
                                  )
                                }
                                disabled={loading || documentLoading}
                                rows="5"
                                minLength="10"
                                placeholder="Describe your company, products and why you want to participate in this expo..."
                                required
                              />
                            </div>

                            {/* SUPPORTING DOCUMENTS */}

                            <DocumentPicker
                              id="application-documents"
                              files={applicationFiles}
                              onChange={setApplicationFiles}
                              maximum={MAX_DOCUMENTS}
                              disabled={loading || documentLoading}
                            />

                            <button
                              type="submit"
                              className="exhibitor-primary-btn"
                              disabled={
                                loading ||
                                documentLoading ||
                                !selectedExpo ||
                                Boolean(
                                  validateDocumentSelection(
                                    applicationFiles
                                  )
                                )
                              }
                            >
                              {loading
                                ? "Submitting..."
                                : "Submit Application"}
                            </button>
                          </form>
                        </section>
                      </>
                    )}
                  </>
                )}

                {/* MY APPLICATIONS */}

                {activeSection === "applications" && (
                  <section className="exhibitor-section">
                    <SectionHeading
                      eyebrow="APPLICATION HISTORY"
                      title="My Applications"
                      description="Track your submitted applications and manage supporting documents."
                    >
                      <button
                        type="button"
                        className="exhibitor-secondary-btn"
                        onClick={refreshApplications}
                        disabled={
                          documentLoading || loading || boothLoading
                        }
                      >
                        Refresh Applications
                      </button>
                    </SectionHeading>

                    {applications.length === 0 ? (
                      <EmptyState>
                        You have not submitted any expo
                        applications yet.
                      </EmptyState>
                    ) : (
                      <div className="exhibitor-application-list">
                        {applications.map((application) => (
                          <article
                            className="exhibitor-application-card"
                            key={application._id}
                          >
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <h3>
                                {application.expo?.title ||
                                  "Expo Application"}
                              </h3>

                              <p>
                                {application.applicationDescription}
                              </p>

                              <span className="exhibitor-application-date">
                                Submitted:{" "}
                                {formatDate(application.createdAt)}
                              </span>

                              {application.adminRemarks && (
                                <div className="exhibitor-admin-remarks">
                                  <strong>Admin Remarks:</strong>
                                  <p>{application.adminRemarks}</p>
                                </div>
                              )}

                              <ApplicationDocuments
                                application={application}
                                documentLoading={
                                  documentLoading || loading
                                }
                                onUpload={handleUploadDocuments}
                                onDownload={handleDownloadDocument}
                                onDelete={handleDeleteDocument}
                              />
                            </div>

                            <StatusBadge
                              status={application.status}
                            />
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* PRODUCTS & SERVICES */}

                {activeSection === "products" && (
                  <>
                    <section className="exhibitor-section">
                      <SectionHeading
                        eyebrow="COMPANY OFFERINGS"
                        title="Products & Services"
                        description="Add and manage the products or services offered by your company."
                      >
                        <button
                          type="button"
                          className="exhibitor-secondary-btn"
                          onClick={refreshProducts}
                          disabled={productLoading}
                        >
                          Refresh Products
                        </button>
                      </SectionHeading>

                      <form
                        id="exhibitor-product-form"
                        className="exhibitor-profile-form"
                        onSubmit={handleProductSubmit}
                      >
                        <h3>
                          {editingProductId
                            ? "Edit Product / Service"
                            : "Add New Product / Service"}
                        </h3>

                        <div className="exhibitor-form-grid">
                          <div className="exhibitor-field">
                            <label>Product / Service Name *</label>

                            <input
                              name="name"
                              value={productForm.name}
                              onChange={handleProductChange}
                              placeholder="Enter product or service name"
                              required
                            />
                          </div>

                          <div className="exhibitor-field">
                            <label>Category *</label>

                            <input
                              name="category"
                              value={productForm.category}
                              onChange={handleProductChange}
                              placeholder="e.g. Technology, Sportswear"
                              required
                            />
                          </div>

                          <div className="exhibitor-field">
                            <label>Price (PKR) *</label>

                            <input
                              type="number"
                              name="price"
                              value={productForm.price}
                              onChange={handleProductChange}
                              placeholder="Enter price"
                              min="0"
                              step="0.01"
                              required
                            />
                          </div>

                          <div className="exhibitor-field">
                            <label>Image URL</label>

                            <input
                              type="url"
                              name="image"
                              value={productForm.image}
                              onChange={handleProductChange}
                              placeholder="Optional product image URL"
                            />
                          </div>

                          <div className="exhibitor-field full-width">
                            <label>Description *</label>

                            <textarea
                              name="description"
                              value={productForm.description}
                              onChange={handleProductChange}
                              rows="5"
                              placeholder="Describe your product or service..."
                              required
                            />
                          </div>

                          {editingProductId && (
                            <div className="exhibitor-field">
                              <label>Status</label>

                              <select
                                name="status"
                                value={productForm.status}
                                onChange={handleProductChange}
                              >
                                <option value="active">
                                  Active
                                </option>

                                <option value="inactive">
                                  Inactive
                                </option>
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="exhibitor-form-actions">
                          <button
                            type="submit"
                            className="exhibitor-primary-btn"
                            disabled={productLoading}
                          >
                            {productLoading
                              ? "Please wait..."
                              : editingProductId
                                ? "Update Product"
                                : "Add Product / Service"}
                          </button>

                          {editingProductId && (
                            <button
                              type="button"
                              className="exhibitor-cancel-btn"
                              onClick={resetProductForm}
                              disabled={productLoading}
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                      </form>
                    </section>

                    {/* PRODUCTS LIST */}

                    <section className="exhibitor-section">
                      <SectionHeading
                        eyebrow="PRODUCT CATALOG"
                        title="My Products & Services"
                        description={`${products.length} listing(s) — ${activeProducts.length} active`}
                      />

                      {productLoading && products.length === 0 ? (
                        <div className="exhibitor-loading">
                          Loading products...
                        </div>
                      ) : products.length === 0 ? (
                        <EmptyState>
                          No products or services added yet.
                          Use the form above to add your first product.
                        </EmptyState>
                      ) : (
                        <div className="exhibitor-expo-grid">
                          {products.map((product) => (
                            <article
                              className="exhibitor-expo-card"
                              key={product._id}
                            >
                              <div className="exhibitor-expo-top">
                                <span className="exhibitor-industry">
                                  {product.category}
                                </span>

                                <StatusBadge
                                  status={product.status || "active"}
                                />
                              </div>

                              {product.image && (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  loading="lazy"
                                  style={{
                                    width: "100%",
                                    height: "190px",
                                    objectFit: "contain",
                                    background: "#f8fafc",
                                    borderRadius: "10px",
                                    marginBottom: "16px"
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.style.display =
                                      "none";
                                  }}
                                />
                              )}

                              <h3>{product.name}</h3>

                              <p className="exhibitor-expo-description">
                                {product.description}
                              </p>

                              <div className="exhibitor-expo-meta">
                                <InfoItem
                                  label="Price"
                                  value={formatPrice(product.price)}
                                />

                                <InfoItem
                                  label="Category"
                                  value={product.category}
                                />

                                <InfoItem
                                  label="Added On"
                                  value={formatDate(product.createdAt)}
                                />

                                <InfoItem
                                  label="Last Updated"
                                  value={formatDate(product.updatedAt)}
                                />
                              </div>

                              <div className="exhibitor-form-actions">
                                <button
                                  type="button"
                                  className="exhibitor-secondary-btn"
                                  onClick={() =>
                                    handleEditProduct(product)
                                  }
                                  disabled={productLoading}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  className="exhibitor-primary-btn"
                                  onClick={() =>
                                    handleProductStatus(product)
                                  }
                                  disabled={productLoading}
                                >
                                  {String(
                                    product.status
                                  ).toLowerCase() === "active"
                                    ? "Deactivate"
                                    : "Activate"}
                                </button>

                                <button
                                  type="button"
                                  className="exhibitor-cancel-btn"
                                  onClick={() =>
                                    handleDeleteProduct(product)
                                  }
                                  disabled={productLoading}
                                >
                                  Delete
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>
                  </>
                )}

                {/* STAFF MANAGEMENT */}

                {activeSection === "staff" && (
                  <section className="exhibitor-section">
                    <SectionHeading
                      eyebrow="COMPANY TEAM"
                      title="Staff Management"
                      description="Add and manage the staff members representing your company."
                    >
                      <button
                        type="button"
                        className="exhibitor-secondary-btn"
                        disabled={staffLoading}
                        onClick={loadStaff}
                      >
                        Refresh Staff
                      </button>
                    </SectionHeading>

                    <form
                      id="exhibitor-staff-form"
                      className="exhibitor-profile-form"
                      onSubmit={handleStaffSubmit}
                    >
                      <div className="exhibitor-form-grid">
                        <div className="exhibitor-field">
                          <label>Full Name *</label>

                          <input
                            name="name"
                            value={staffForm.name}
                            onChange={handleStaffChange}
                            placeholder="Enter staff member name"
                            required
                          />
                        </div>

                        <div className="exhibitor-field">
                          <label>Email Address *</label>

                          <input
                            type="email"
                            name="email"
                            value={staffForm.email}
                            onChange={handleStaffChange}
                            placeholder="staff@gmail.com"
                            required
                          />
                        </div>

                        <div className="exhibitor-field">
                          <label>Phone Number *</label>

                          <input
                            name="phone"
                            value={staffForm.phone}
                            onChange={handleStaffChange}
                            placeholder="03XXXXXXXXX"
                            required
                          />
                        </div>

                        <div className="exhibitor-field">
                          <label>Designation *</label>

                          <input
                            name="designation"
                            value={staffForm.designation}
                            onChange={handleStaffChange}
                            placeholder="e.g. Sales Manager"
                            required
                          />
                        </div>

                        {editingStaffId && (
                          <div className="exhibitor-field">
                            <label>Status</label>

                            <select
                              name="status"
                              value={staffForm.status}
                              onChange={handleStaffChange}
                            >
                              <option value="active">
                                Active
                              </option>

                              <option value="inactive">
                                Inactive
                              </option>
                            </select>
                          </div>
                        )}
                      </div>

                      <div className="exhibitor-form-actions">
                        <button
                          type="submit"
                          className="exhibitor-primary-btn"
                          disabled={staffLoading}
                        >
                          {staffLoading
                            ? "Please wait..."
                            : editingStaffId
                              ? "Update Staff Member"
                              : "Add Staff Member"}
                        </button>

                        {editingStaffId && (
                          <button
                            type="button"
                            className="exhibitor-cancel-btn"
                            onClick={resetStaffForm}
                            disabled={staffLoading}
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>
                    </form>

                    <SectionHeading
                      className="booth-subheading"
                      title="Company Staff"
                      description={`${staff.length} staff member(s) registered.`}
                    />

                    {staffLoading && staff.length === 0 ? (
                      <div className="exhibitor-loading">
                        Loading staff...
                      </div>
                    ) : staff.length === 0 ? (
                      <EmptyState>
                        No staff members added yet. Use the form
                        above to add your first staff member.
                      </EmptyState>
                    ) : (
                      <div className="exhibitor-application-list">
                        {staff.map((staffMember) => (
                          <article
                            className="exhibitor-application-card"
                            key={staffMember._id}
                          >
                            <div>
                              <h3>{staffMember.name}</h3>
                              <p>{staffMember.designation}</p>

                              <div className="exhibitor-info-grid">
                                <InfoItem
                                  label="Email"
                                  value={staffMember.email}
                                />

                                <InfoItem
                                  label="Phone"
                                  value={staffMember.phone}
                                />
                              </div>
                            </div>

                            <div className="exhibitor-staff-actions">
                              <StatusBadge
                                status={staffMember.status || "active"}
                              />

                              <button
                                type="button"
                                className="exhibitor-secondary-btn"
                                onClick={() =>
                                  handleEditStaff(staffMember)
                                }
                                disabled={staffLoading}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="exhibitor-cancel-btn"
                                onClick={() =>
                                  handleDeleteStaff(staffMember)
                                }
                                disabled={staffLoading}
                              >
                                Delete
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* SUPPORT TICKETS */}

                {activeSection === "support" && (
                  <section className="exhibitor-section">
                    <SectionHeading
                      eyebrow="HELP & SUPPORT"
                      title="Support Tickets"
                      description="Submit a support request and track replies from the Admin."
                    >
                      <button
                        type="button"
                        className="exhibitor-secondary-btn"
                        onClick={loadSupportTickets}
                        disabled={supportLoading}
                      >
                        Refresh Tickets
                      </button>
                    </SectionHeading>

                    <form
                      className="exhibitor-profile-form"
                      onSubmit={handleSupportSubmit}
                    >
                      <div className="exhibitor-form-grid">
                        <div className="exhibitor-field">
                          <label>Subject *</label>

                          <input
                            name="subject"
                            value={supportForm.subject}
                            onChange={handleSupportChange}
                            minLength="5"
                            maxLength="150"
                            placeholder="Enter your support subject"
                            required
                          />
                        </div>

                        <div className="exhibitor-field">
                          <label>Category *</label>

                          <select
                            name="category"
                            value={supportForm.category}
                            onChange={handleSupportChange}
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

                        <div className="exhibitor-field full-width">
                          <label>Message *</label>

                          <textarea
                            name="message"
                            value={supportForm.message}
                            onChange={handleSupportChange}
                            rows="5"
                            minLength="10"
                            maxLength="2000"
                            placeholder="Explain your issue in detail..."
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="exhibitor-primary-btn"
                        disabled={supportLoading}
                      >
                        {supportLoading
                          ? "Submitting..."
                          : "Submit Support Ticket"}
                      </button>
                    </form>

                    <SectionHeading
                      className="booth-subheading"
                      title="My Support Requests"
                      description={`${supportTickets.length} ticket(s) submitted.`}
                    />

                    {supportLoading && supportTickets.length === 0 ? (
                      <div className="exhibitor-loading">
                        Loading support tickets...
                      </div>
                    ) : supportTickets.length === 0 ? (
                      <EmptyState>
                        You have not submitted any support tickets yet.
                      </EmptyState>
                    ) : (
                      <div className="exhibitor-application-list">
                        {supportTickets.map((ticket) => (
                          <article
                            className="exhibitor-application-card"
                            key={ticket._id}
                          >
                            <div>
                              <h3>{ticket.subject}</h3>

                              <p>
                                Category:{" "}
                                {String(
                                  ticket.category || "general"
                                ).replace(/-/g, " ")}
                              </p>

                              <p>{ticket.message}</p>

                              <span className="exhibitor-application-date">
                                Submitted:{" "}
                                {formatDate(ticket.createdAt)}
                              </span>

                              {ticket.adminReply && (
                                <div className="exhibitor-admin-remarks">
                                  <strong>Admin Reply:</strong>
                                  <p>{ticket.adminReply}</p>
                                </div>
                              )}
                            </div>

                            <StatusBadge status={ticket.status} />
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {activeSection === "booths" && (
                  <>
                    <section className="exhibitor-section">
                      <SectionHeading
                        eyebrow="BOOTH MANAGEMENT"
                        title="Booth Reservation"
                        description="Select an Expo with an approved application to view and reserve available booths."
                      />

                      {approvedExpos.length === 0 ? (
                        <EmptyState>
                          You do not have any approved Expo
                          applications yet. Booth reservation
                          will become available after Admin
                          approves your application.
                        </EmptyState>
                      ) : (
                        <>
                          <div className="exhibitor-field booth-expo-select">
                            <label htmlFor="exhibitor-approved-expo">
                              Select Approved Expo
                            </label>

                            <select
                              id="exhibitor-approved-expo"
                              value={selectedBoothExpo}
                              disabled={boothLoading || documentLoading}
                              onChange={(e) =>
                                handleBoothExpoChange(e.target.value)
                              }
                            >
                              <option value="">
                                Choose an Expo
                              </option>

                              {approvedExpos.map((expo) => (
                                <option
                                  key={expo._id}
                                  value={expo._id}
                                >
                                  {expo.title}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* INTERACTIVE BOOTH FLOOR PLAN */}

                          <ExhibitorFloorPlan
                            key={selectedBoothExpo}
                            expoId={selectedBoothExpo}
                            floorPlan={floorPlan}
                            floorPlanError={floorPlanError}
                            loading={boothLoading || documentLoading}
                            onRefresh={refreshBoothData}
                            onReserve={handleReserveBooth}
                          />

                          {/* EXISTING AVAILABLE BOOTHS */}

                          <SectionHeading
                            className="booth-subheading"
                            title="Available Booths"
                            description="Choose an available booth for your approved Expo."
                          >
                            <button
                              type="button"
                              className="exhibitor-secondary-btn"
                              disabled={boothLoading || documentLoading}
                              onClick={refreshBoothData}
                            >
                              Refresh Booths
                            </button>
                          </SectionHeading>

                          {boothLoading ? (
                            <div className="exhibitor-loading">
                              Loading booths...
                            </div>
                          ) : !selectedBoothExpo ? (
                            <EmptyState>
                              Please select an approved Expo to
                              view available booths.
                            </EmptyState>
                          ) : availableBooths.length === 0 ? (
                            <EmptyState>
                              No available booths found for this Expo.
                            </EmptyState>
                          ) : (
                            <div className="exhibitor-booth-grid">
                              {availableBooths.map((booth) => (
                                <article
                                  className="exhibitor-booth-card"
                                  key={booth._id}
                                >
                                  <div className="exhibitor-booth-top">
                                    <span className="exhibitor-booth-label">
                                      Booth
                                    </span>

                                    <span className="exhibitor-booth-status">
                                      {booth.status}
                                    </span>
                                  </div>

                                  <h3>{booth.boothNumber}</h3>

                                  <div className="exhibitor-booth-details">
                                    <InfoItem
                                      label="Size"
                                      value={String(
                                        booth.size || ""
                                      ).toUpperCase()}
                                    />

                                    <InfoItem
                                      label="Price"
                                      value={formatPrice(booth.price)}
                                    />

                                    <InfoItem
                                      label="Floor Position"
                                      value={formatFloorPosition(booth)}
                                    />
                                  </div>

                                  <button
                                    type="button"
                                    className="exhibitor-primary-btn"
                                    disabled={
                                      boothLoading ||
                                      documentLoading ||
                                      Boolean(floorPlan?.hasExistingReservation) ||
                                      myBooths.some(
                                        (item) =>
                                          getExpoId(item) === getExpoId(booth) &&
                                          ["reserved", "booked"].includes(
                                            String(item.status).toLowerCase()
                                          )
                                      ) ||
                                      floorPlan?.booths?.some(
                                        (item) =>
                                          String(item._id) === String(booth._id) &&
                                          item.canReserve === false
                                      ) === true
                                    }
                                    onClick={() =>
                                      handleReserveBooth(booth)
                                    }
                                  >
                                    {floorPlan?.hasExistingReservation
                                      ? "Expo Booth Already Reserved"
                                      : "Reserve Booth"}
                                  </button>
                                </article>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </section>

                    {/* MY RESERVED BOOTHS */}

                    <section className="exhibitor-section">
                      <SectionHeading
                        eyebrow="RESERVATION HISTORY"
                        title="My Reserved Booths"
                        description="View booths reserved or booked under your account."
                      >
                        <button
                          type="button"
                          className="exhibitor-secondary-btn"
                          onClick={refreshBoothData}
                          disabled={boothLoading || documentLoading}
                        >
                          Refresh My Booths
                        </button>
                      </SectionHeading>

                      {myBooths.length === 0 ? (
                        <EmptyState>
                          You have not reserved any booths yet.
                        </EmptyState>
                      ) : (
                        <div className="exhibitor-booth-grid">
                          {myBooths.map((booth) => (
                            <article
                              className="exhibitor-booth-card reserved"
                              key={booth._id}
                            >
                              <div className="exhibitor-booth-top">
                                <span className="exhibitor-booth-label">
                                  Booth
                                </span>

                                <span
                                  className={`exhibitor-booth-status ${String(
                                    booth.status
                                  ).toLowerCase()}`}
                                >
                                  {booth.status}
                                </span>
                              </div>

                              <h3>{booth.boothNumber}</h3>

                              <div className="exhibitor-booth-details">
                                <InfoItem
                                  label="Expo"
                                  value={booth.expo?.title || "Expo"}
                                />

                                <InfoItem
                                  label="Size"
                                  value={String(
                                    booth.size || ""
                                  ).toUpperCase()}
                                />

                                <InfoItem
                                  label="Price"
                                  value={formatPrice(booth.price)}
                                />

                                <InfoItem
                                  label="Floor Position"
                                  value={formatFloorPosition(booth)}
                                />
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>
                  </>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

export default ExhibitorPortal;