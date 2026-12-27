const API_URL = "http://localhost:5000/api";

const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

const attendeeApiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("attendeeToken");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

const exhibitorApiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("exhibitorToken");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

const publicApiRequest = async (endpoint) => {
  const response = await fetch(`${API_URL}${endpoint}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

export const adminLogin = async (email, password) => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  if (data.user?.role !== "admin") {
    throw new Error("Only admin can access this dashboard");
  }

  localStorage.setItem("token", data.token);
  localStorage.setItem("adminUser", JSON.stringify(data.user));

  return data;
};

export const attendeeLogin = async (email, password) => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  if (data.user?.role !== "attendee") {
    throw new Error("Only attendees can access this page");
  }

  localStorage.setItem("attendeeToken", data.token);
  localStorage.setItem("attendeeUser", JSON.stringify(data.user));

  return data;
};

export const attendeeSignup = async (name, email, password) => {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Registration failed");
  }

  if (data.user?.role !== "attendee") {
    throw new Error("Invalid attendee account");
  }

  localStorage.setItem("attendeeToken", data.token);
  localStorage.setItem("attendeeUser", JSON.stringify(data.user));

  return data;
};

export const exhibitorLogin = async (email, password) => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Login failed");
  }

  if (data.user?.role !== "exhibitor") {
    throw new Error("Only exhibitors can access this portal");
  }

  localStorage.setItem("exhibitorToken", data.token);
  localStorage.setItem("exhibitorUser", JSON.stringify(data.user));

  return data;
};

export const exhibitorSignup = async (name, email, password) => {
  const response = await fetch(
    `${API_URL}/auth/exhibitor/register`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Registration failed");
  }

  if (data.user?.role !== "exhibitor") {
    throw new Error("Invalid exhibitor account");
  }

  localStorage.setItem("exhibitorToken", data.token);
  localStorage.setItem("exhibitorUser", JSON.stringify(data.user));

  return data;
};

export const exhibitorLogout = () => {
  localStorage.removeItem("exhibitorToken");
  localStorage.removeItem("exhibitorUser");
};

export const forgotPassword = async (email) => {
  const response = await fetch(
    `${API_URL}/auth/forgot-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Unable to send reset email");
  }

  return data;
};

export const resetPassword = async (token, password) => {
  const response = await fetch(
    `${API_URL}/auth/reset-password/${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Password reset failed");
  }

  return data;
};

export const getPublishedExposForAttendee = async () => {
  return attendeeApiRequest("/schedules/attendee/expos");
};

export const getAttendeeExpoSchedule = async (expoId) => {
  return attendeeApiRequest(
    `/schedules/attendee?expo=${encodeURIComponent(expoId)}`
  );
};

export const getMyExpoRegistrations = async () => {
  return attendeeApiRequest("/registrations/my");
};

export const registerForExpo = async (expoId) => {
  return attendeeApiRequest("/registrations", {
    method: "POST",
    body: JSON.stringify({ expoId }),
  });
};

export const cancelExpoRegistration = async (registrationId) => {
  return attendeeApiRequest(`/registrations/${registrationId}`, {
    method: "DELETE",
  });
};

export const getAttendeeExhibitorDirectory = async ({
  search = "",
  industry = "",
  expoId = "",
  page = 1,
  limit = 24,
  signal
} = {}) => {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (industry.trim()) {
    params.set("industry", industry.trim());
  }

  if (expoId) {
    params.set("expo", expoId);
  }

  params.set("page", String(page));
  params.set("limit", String(limit));

  return attendeeApiRequest(
    `/exhibitors/directory?${params.toString()}`,
    { signal }
  );
};

export const getAttendeeExhibitorDetails = async (
  profileId,
  { expoId = "", signal } = {}
) => {
  if (!profileId) {
    throw new Error("Exhibitor profile ID is required.");
  }

  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return attendeeApiRequest(
    `/exhibitors/directory/${encodeURIComponent(profileId)}${query}`,
    { signal }
  );
};

export const getAttendeeSessions = async (
  expoId = "",
  { signal } = {}
) => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return attendeeApiRequest(
    `/session-registrations/sessions${query}`,
    { signal }
  );
};

export const getMySessionRegistrations = async (
  { signal } = {}
) => {
  return attendeeApiRequest(
    "/session-registrations/my",
    { signal }
  );
};

export const registerForSession = async (sessionId) => {
  if (!sessionId) {
    throw new Error("Session ID is required.");
  }

  return attendeeApiRequest("/session-registrations", {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
};

export const cancelSessionRegistration = async (registrationId) => {
  if (!registrationId) {
    throw new Error("Session registration ID is required.");
  }

  return attendeeApiRequest(
    `/session-registrations/${encodeURIComponent(registrationId)}`,
    {
      method: "DELETE",
    }
  );
};

export const getDashboardStats = async () => {
  return apiRequest("/admin/dashboard/stats");
};

export const getAllExpos = async () => {
  return apiRequest("/expos");
};

export const createExpo = async (expoData) => {
  return apiRequest("/expos", {
    method: "POST",
    body: JSON.stringify(expoData),
  });
};

export const updateExpo = async (id, expoData) => {
  return apiRequest(`/expos/${id}`, {
    method: "PUT",
    body: JSON.stringify(expoData),
  });
};

export const deleteExpo = async (id) => {
  return apiRequest(`/expos/${id}`, {
    method: "DELETE",
  });
};

export const getAllBooths = async (expoId = "") => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return apiRequest(`/booths${query}`);
};

export const createBooth = async (boothData) => {
  return apiRequest("/booths", {
    method: "POST",
    body: JSON.stringify(boothData),
  });
};

export const updateBooth = async (id, boothData) => {
  return apiRequest(`/booths/${id}`, {
    method: "PUT",
    body: JSON.stringify(boothData),
  });
};

export const deleteBooth = async (id) => {
  return apiRequest(`/booths/${id}`, {
    method: "DELETE",
  });
};

export const getAllExhibitors = async () => {
  return apiRequest("/exhibitors/admin");
};

export const getExhibitorProfile = async () => {
  return exhibitorApiRequest("/exhibitors/profile");
};

export const createExhibitorProfile = async (profileData) => {
  return exhibitorApiRequest("/exhibitors/profile", {
    method: "POST",
    body: JSON.stringify(profileData),
  });
};

export const updateExhibitorProfile = async (profileData) => {
  return exhibitorApiRequest("/exhibitors/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
};

export const deleteExhibitorProfile = async () => {
  return exhibitorApiRequest("/exhibitors/profile", {
    method: "DELETE",
  });
};

export const getPublishedExposForExhibitor = async () => {
  return publicApiRequest("/expos/published");
};

export const getMyExhibitorApplications = async () => {
  return exhibitorApiRequest("/applications/my");
};

export const submitExhibitorApplication = async (
  expo,
  applicationDescription
) => {
  return exhibitorApiRequest("/applications", {
    method: "POST",
    body: JSON.stringify({
      expo,
      applicationDescription,
    }),
  });
};

export const getAvailableExhibitorBooths = async (expoId = "") => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return exhibitorApiRequest(
    `/exhibitor-booths/available${query}`
  );
};

export const reserveExhibitorBooth = async (boothId) => {
  return exhibitorApiRequest("/exhibitor-booths/reserve", {
    method: "POST",
    body: JSON.stringify({ boothId }),
  });
};

export const getMyExhibitorBooths = async () => {
  return exhibitorApiRequest("/exhibitor-booths/my");
};

export const getMyExhibitorStaff = async () => {
  return exhibitorApiRequest("/staff/my");
};

export const createExhibitorStaff = async (staffData) => {
  return exhibitorApiRequest("/staff", {
    method: "POST",
    body: JSON.stringify(staffData),
  });
};

export const updateExhibitorStaff = async (id, staffData) => {
  return exhibitorApiRequest(`/staff/${id}`, {
    method: "PUT",
    body: JSON.stringify(staffData),
  });
};

export const deleteExhibitorStaff = async (id) => {
  return exhibitorApiRequest(`/staff/${id}`, {
    method: "DELETE",
  });
};

export const getAllAttendees = async () => {
  return apiRequest("/users/admin");
};

export const getAllSessions = async (expoId = "") => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return apiRequest(`/sessions${query}`);
};

export const createSession = async (sessionData) => {
  return apiRequest("/sessions", {
    method: "POST",
    body: JSON.stringify(sessionData),
  });
};

export const updateSession = async (id, sessionData) => {
  return apiRequest(`/sessions/${id}`, {
    method: "PUT",
    body: JSON.stringify(sessionData),
  });
};

export const deleteSession = async (id) => {
  return apiRequest(`/sessions/${id}`, {
    method: "DELETE",
  });
};

export const getAllSpeakers = async (expoId = "") => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return apiRequest(`/speakers${query}`);
};

export const createSpeaker = async (speakerData) => {
  return apiRequest("/speakers", {
    method: "POST",
    body: JSON.stringify(speakerData),
  });
};

export const updateSpeaker = async (id, speakerData) => {
  return apiRequest(`/speakers/${id}`, {
    method: "PUT",
    body: JSON.stringify(speakerData),
  });
};

export const deleteSpeaker = async (id) => {
  return apiRequest(`/speakers/${id}`, {
    method: "DELETE",
  });
};

export const getAllSchedules = async (expoId = "") => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return apiRequest(`/schedules${query}`);
};

export const createSchedule = async (scheduleData) => {
  return apiRequest("/schedules", {
    method: "POST",
    body: JSON.stringify(scheduleData),
  });
};

export const updateSchedule = async (id, scheduleData) => {
  return apiRequest(`/schedules/${id}`, {
    method: "PUT",
    body: JSON.stringify(scheduleData),
  });
};

export const deleteSchedule = async (id) => {
  return apiRequest(`/schedules/${id}`, {
    method: "DELETE",
  });
};

export const getAllSupportTickets = async () => {
  return apiRequest("/support/admin/all");
};

export const updateSupportTicket = async (id, ticketData) => {
  return apiRequest(`/support/admin/${id}`, {
    method: "PUT",
    body: JSON.stringify(ticketData),
  });
};

export const createAttendeeSupportTicket = async (ticketData) => {
  return attendeeApiRequest("/support", {
    method: "POST",
    body: JSON.stringify(ticketData),
  });
};

export const getMyAttendeeSupportTickets = async () => {
  return attendeeApiRequest("/support/my");
};

export const createExhibitorSupportTicket = async (ticketData) => {
  return exhibitorApiRequest("/support", {
    method: "POST",
    body: JSON.stringify(ticketData),
  });
};

export const getMyExhibitorSupportTickets = async () => {
  return exhibitorApiRequest("/support/my");
};

export const getAllApplications = async () => {
  return apiRequest("/applications");
};

export const updateApplicationStatus = async (
  id,
  status,
  adminRemarks = ""
) => {
  return apiRequest(`/applications/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status, adminRemarks }),
  });
};

export const downloadAdminApplicationDocument = async (
  applicationId,
  documentId,
  originalName = "document"
) => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Please login to the Admin Portal first.");
  }

  if (!applicationId || !documentId) {
    throw new Error("Application ID or Document ID is missing.");
  }

  const response = await fetch(
    `${API_URL}/applications/${encodeURIComponent(
      applicationId
    )}/documents/${encodeURIComponent(documentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.message || "Unable to download document."
    );
  }

  const blob = await response.blob();

  if (localStorage.getItem("token") !== token) {
    throw new Error("Admin session has changed. Please login again.");
  }

  const downloadUrl = window.URL.createObjectURL(blob);

  const safeFileName = String(originalName || "document")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .trim() || "document";

  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = safeFileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    window.URL.revokeObjectURL(downloadUrl);
  }, 30000);
};

export const addExpoBookmark = async (expoId) => {
  return attendeeApiRequest("/bookmarks", {
    method: "POST",
    body: JSON.stringify({ expoId }),
  });
};

export const getMyExpoBookmarks = async ({ signal } = {}) => {
  return attendeeApiRequest("/bookmarks/my", { signal });
};

export const removeExpoBookmark = async (bookmarkId) => {
  return attendeeApiRequest(
    `/bookmarks/${encodeURIComponent(bookmarkId)}`,
    { method: "DELETE" }
  );
};

export const addSessionBookmark = async (sessionId) => {
  return attendeeApiRequest("/bookmarks/sessions", {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
};

export const getMySessionBookmarks = async ({ signal } = {}) => {
  return attendeeApiRequest("/bookmarks/sessions/my", { signal });
};

export const removeSessionBookmark = async (bookmarkId) => {
  return attendeeApiRequest(
    `/bookmarks/sessions/${encodeURIComponent(bookmarkId)}`,
    { method: "DELETE" }
  );
};

export const createExpoReminder = async (
  expoId,
  reminderDate,
  message
) => {
  return attendeeApiRequest("/reminders", {
    method: "POST",
    body: JSON.stringify({ expoId, reminderDate, message }),
  });
};

export const getMyExpoReminders = async ({ signal } = {}) => {
  return attendeeApiRequest("/reminders/my", { signal });
};

export const updateExpoReminder = async (reminderId, reminderData) => {
  return attendeeApiRequest(
    `/reminders/${encodeURIComponent(reminderId)}`,
    {
      method: "PUT",
      body: JSON.stringify(reminderData),
    }
  );
};

export const deleteExpoReminder = async (reminderId) => {
  return attendeeApiRequest(
    `/reminders/${encodeURIComponent(reminderId)}`,
    { method: "DELETE" }
  );
};

export const createSessionReminder = async (
  sessionId,
  reminderDate,
  message
) => {
  return attendeeApiRequest("/reminders/sessions", {
    method: "POST",
    body: JSON.stringify({ sessionId, reminderDate, message }),
  });
};

export const getMySessionReminders = async ({ signal } = {}) => {
  return attendeeApiRequest("/reminders/sessions/my", { signal });
};

export const updateSessionReminder = async (
  reminderId,
  reminderData
) => {
  return attendeeApiRequest(
    `/reminders/sessions/${encodeURIComponent(reminderId)}`,
    {
      method: "PUT",
      body: JSON.stringify(reminderData),
    }
  );
};

export const deleteSessionReminder = async (reminderId) => {
  return attendeeApiRequest(
    `/reminders/sessions/${encodeURIComponent(reminderId)}`,
    { method: "DELETE" }
  );
};
export const getAllFeedback = async ({ signal } = {}) => {
  return apiRequest("/feedback/admin/all", { signal });
};

export const deleteAdminFeedback = async (feedbackId) => {
  return apiRequest(
    `/feedback/admin/${encodeURIComponent(feedbackId)}`,
    { method: "DELETE" }
  );
};

export const getAllExpoRegistrations = async ({ signal } = {}) => {
  return apiRequest("/admin/registrations", { signal });
};
