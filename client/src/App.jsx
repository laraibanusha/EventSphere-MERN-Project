
import { useEffect, useState } from "react";
import { adminLogin, getDashboardStats } from "./services/api";

import ExpoManagement from "./pages/ExpoManagement";
import BoothManagement from "./pages/BoothManagement";
import ExhibitorManagement from "./pages/ExhibitorManagement";
import AttendeeManagement from "./pages/AttendeeManagement";
import SessionManagement from "./pages/SessionManagement";
import SpeakerManagement from "./pages/SpeakerManagement";
import ScheduleManagement from "./pages/ScheduleManagement";
import SupportTicketManagement from "./pages/SupportTicketManagement";
import FeedbackManagement from "./pages/FeedbackManagement";
import RegistrationManagement from "./pages/RegistrationManagement";
import ApplicationManagement from "./pages/ApplicationManagement";
import AttendeeSchedule from "./pages/AttendeeSchedule";
import ExhibitorPortal from "./pages/ExhibitorPortal";
import ResetPassword from "./pages/ResetPassword";

import "./App.css";

function PasswordEyeIcon({ visible }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {!visible && <path d="m3 3 18 18" />}
    </svg>
  );
}

function AdminApp() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePage, setActivePage] = useState("dashboard");

  const [adminName, setAdminName] = useState(() => {
    const savedUser = localStorage.getItem("adminUser");

    try {
      return savedUser ? JSON.parse(savedUser).name : "Admin";
    } catch {
      return "Admin";
    }
  });

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getDashboardStats();
      setStats(data);
      setIsLoggedIn(true);
    } catch (err) {
      localStorage.removeItem("token");
      localStorage.removeItem("adminUser");

      setAdminName("Admin");
      setStats(null);
      setIsLoggedIn(false);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (localStorage.getItem("token")) {
      loadDashboard();
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const data = await adminLogin(email, password);
      setAdminName(data.user.name);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("adminUser");

    setStats(null);
    setIsLoggedIn(false);
    setAdminName("Admin");
    setActivePage("dashboard");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setError("");
  };

  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <form className="login-card" onSubmit={handleLogin}>
          <h1>EventSphere</h1>
          <p>Admin Portal Login</p>

          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <div
            style={{
              position: "relative",
              width: "100%",
              boxSizing: "border-box",
            }}
          >
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px 40px 12px 12px",
                margin: 0,
              }}
            />

            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: "12px",
                top: "0",
                height: "100%",
                width: "24px",
                padding: 0,
                margin: 0,
                border: "none",
                background: "transparent",
                color: "#555",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {showPassword ? (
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
                </svg>
              ) : (
                <PasswordEyeIcon visible={false} />
              )}
            </button>
          </div>

          {error && <p className="error-message">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : "Login to Dashboard"}
          </button>
        </form>
      </div>
    );
  }

  if (loading && !stats) {
    return <h2 className="loading-message">Loading Dashboard...</h2>;
  }

  const cards = [
    { title: "Total Users", value: stats.users.total },
    { title: "Total Admins", value: stats.users.admins },
    { title: "Total Attendees", value: stats.users.attendees },
    { title: "Total Exhibitors", value: stats.users.exhibitors },
    { title: "Total Expos", value: stats.expos.total },
    { title: "Published Expos", value: stats.expos.published },
    { title: "Total Booths", value: stats.booths.total },
    { title: "Available Booths", value: stats.booths.available },
    { title: "Booked Booths", value: stats.booths.booked },
    { title: "Expo Registrations", value: stats.expoRegistrations.total },
    {
      title: "Active Expo Registrations",
      value: stats.expoRegistrations.active,
    },
    { title: "Total Sessions", value: stats.sessions.total },
    {
      title: "Session Registrations",
      value: stats.sessions.activeRegistrations,
    },
    { title: "Feedback", value: stats.feedback.total },
    { title: "Average Rating", value: stats.feedback.averageRating },
    { title: "Support Tickets", value: stats.supportTickets.total },
    { title: "Pending Tickets", value: stats.supportTickets.pending },
    { title: "In Progress Tickets", value: stats.supportTickets.inProgress },
  ];

  const userChart = [
    { label: "Admins", value: stats.users.admins },
    { label: "Attendees", value: stats.users.attendees },
    { label: "Exhibitors", value: stats.users.exhibitors },
  ];

  const expoChart = [
    { label: "Published", value: stats.expos.published },
    { label: "Draft", value: stats.expos.draft },
    { label: "Cancelled", value: stats.expos.cancelled },
    { label: "Completed", value: stats.expos.completed },
  ];

  const boothChart = [
    { label: "Available", value: stats.booths.available },
    { label: "Reserved", value: stats.booths.reserved },
    { label: "Booked", value: stats.booths.booked },
  ];

  const supportChart = [
    { label: "Pending", value: stats.supportTickets.pending },
    { label: "In Progress", value: stats.supportTickets.inProgress },
    { label: "Resolved", value: stats.supportTickets.resolved },
    { label: "Rejected", value: stats.supportTickets.rejected },
  ];

  const getPercentage = (value, total) =>
    total > 0 ? (value / total) * 100 : 0;

  const pageTitles = {
    dashboard: "Admin Dashboard",
    expos: "Expo Management",
    booths: "Booth Management",
    exhibitors: "Exhibitor Management",
    applications: "Application Management",
    attendees: "Attendee Management",
    sessions: "Session Management",
    speakers: "Speaker Management",
    schedules: "Schedule Management",
    support: "Support Ticket Management",
    feedback: "Feedback Management",
    registrations: "Registration Management",
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>EventSphere</h2>
        <p className="sidebar-label">MAIN MENU</p>

        <nav>
          <a
            href="#"
            className={activePage === "dashboard" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("dashboard");
            }}
          >
            Dashboard
          </a>

          <a
            href="#"
            className={activePage === "expos" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("expos");
            }}
          >
            Expo Management
          </a>

          <a
            href="#"
            className={activePage === "booths" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("booths");
            }}
          >
            Booth Management
          </a>

          <a
            href="#"
            className={activePage === "exhibitors" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("exhibitors");
            }}
          >
            Exhibitors
          </a>

          <a
            href="#"
            className={activePage === "applications" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("applications");
            }}
          >
            Applications
          </a>

          <a
            href="#"
            className={activePage === "attendees" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("attendees");
            }}
          >
            Attendees
          </a>

          <a
            href="#"
            className={activePage === "sessions" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("sessions");
            }}
          >
            Sessions
          </a>

          <a
            href="#"
            className={activePage === "speakers" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("speakers");
            }}
          >
            Speakers
          </a>

          <a
            href="#"
            className={activePage === "schedules" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("schedules");
            }}
          >
            Schedules
          </a>

          <a
  href="#"
  className={activePage === "registrations" ? "active" : ""}
  onClick={(e) => {
    e.preventDefault();
    setActivePage("registrations");
  }}
>
  Registrations
</a>

          <a
            href="#"
            className={activePage === "feedback" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("feedback");
            }}
          >
            Feedback
          </a>

          <a
            href="#"
            className={activePage === "support" ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("support");
            }}
          >
            Support Tickets
          </a>
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>{pageTitles[activePage] || "Admin Dashboard"}</h1>
            <p>Welcome back, {adminName}!</p>
          </div>

          <div className="header-actions">
            {activePage === "dashboard" && (
              <button
                className="refresh-button"
                onClick={loadDashboard}
                disabled={loading}
              >
                {loading ? "Refreshing..." : "↻ Refresh"}
              </button>
            )}

            <button className="logout-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {activePage === "expos" && (
          <section className="dashboard-content">
            <ExpoManagement />
          </section>
        )}

        {activePage === "booths" && (
          <section className="dashboard-content">
            <BoothManagement />
          </section>
        )}

        {activePage === "exhibitors" && (
          <section className="dashboard-content">
            <ExhibitorManagement />
          </section>
        )}

        {activePage === "applications" && (
          <section className="dashboard-content">
            <ApplicationManagement />
          </section>
        )}

        {activePage === "attendees" && (
          <section className="dashboard-content">
            <AttendeeManagement />
          </section>
        )}

        {activePage === "sessions" && (
          <section className="dashboard-content">
            <SessionManagement />
          </section>
        )}

        {activePage === "speakers" && (
          <section className="dashboard-content">
            <SpeakerManagement />
          </section>
        )}

        {activePage === "schedules" && (
          <section className="dashboard-content">
            <ScheduleManagement />
          </section>
        )}

        {activePage === "support" && (
          <section className="dashboard-content">
            <SupportTicketManagement />
          </section>
        )}
        {activePage === "feedback" && (
          <section className="dashboard-content">
            <FeedbackManagement />
          </section>
        )}

        {activePage === "registrations" && (
          <section className="dashboard-content">
            <RegistrationManagement />
          </section>
        )}

        {activePage === "dashboard" && (
          <section className="dashboard-content">
            <h2>Dashboard Overview</h2>
            <p>Live statistics from EventSphere database.</p>

            {error && <p className="error-message">{error}</p>}

            <div className="stats-grid">
              {cards.map((card) => (
                <div className="stat-card" key={card.title}>
                  <h3>{card.title}</h3>
                  <h2>{card.value}</h2>
                </div>
              ))}
            </div>

            <div className="charts-grid">
              <div className="chart-card">
                <h2>User Distribution</h2>

                {userChart.map((item) => (
                  <div className="chart-item" key={item.label}>
                    <div className="chart-info">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>

                    <div className="chart-track">
                      <div
                        className="chart-bar"
                        style={{
                          width: `${getPercentage(
                            item.value,
                            stats.users.total
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="chart-card">
                <h2>Expo Status</h2>

                {expoChart.map((item) => (
                  <div className="chart-item" key={item.label}>
                    <div className="chart-info">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>

                    <div className="chart-track">
                      <div
                        className="chart-bar"
                        style={{
                          width: `${getPercentage(
                            item.value,
                            stats.expos.total
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="chart-card">
                <h2>Booth Availability</h2>

                {boothChart.map((item) => (
                  <div className="chart-item" key={item.label}>
                    <div className="chart-info">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>

                    <div className="chart-track">
                      <div
                        className="chart-bar"
                        style={{
                          width: `${getPercentage(
                            item.value,
                            stats.booths.total
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="chart-card">
                <h2>Support Ticket Status</h2>

                {supportChart.map((item) => (
                  <div className="chart-item" key={item.label}>
                    <div className="chart-info">
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>

                    <div className="chart-track">
                      <div
                        className="chart-bar"
                        style={{
                          width: `${getPercentage(
                            item.value,
                            stats.supportTickets.total
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="activity-section">
              <h2>Recent Activities</h2>

              {stats.recentActivities.length === 0 ? (
                <p>No recent activities found.</p>
              ) : (
                <div className="activity-list">
                  {stats.recentActivities.map((activity, index) => (
                    <div
                      className="activity-item"
                      key={`${activity.type}-${index}`}
                    >
                      <div>
                        <strong>{activity.type.replaceAll("-", " ")}</strong>
                        <p>{activity.description}</p>
                      </div>

                      <small>
                        {new Date(activity.createdAt).toLocaleString()}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function App() {
  const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";

  if (currentPath.startsWith("/reset-password/")) {
    const token = currentPath.split("/")[2];

    if (!token) {
      return <h2>Invalid password reset link.</h2>;
    }

    return <ResetPassword token={token} />;
  }

  if (
    currentPath === "/attendee" ||
    currentPath === "/attendee-schedule"
  ) {
    return <AttendeeSchedule />;
  }

  if (currentPath === "/exhibitor") {
    return <ExhibitorPortal />;
  }

  return <AdminApp />;
}

export default App;










