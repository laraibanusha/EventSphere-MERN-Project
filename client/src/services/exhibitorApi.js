const API_URL = "http://localhost:5000/api";

const exhibitorApiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("exhibitorToken");

  const {
    responseType = "json",
    ...requestOptions
  } = options;

  const headers = new Headers(requestOptions.headers || {});

  if (requestOptions.body instanceof FormData) {
    headers.delete("Content-Type");
  } else if (requestOptions.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...requestOptions,
    headers
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.message ||
      `Request failed (${response.status})`
    );
  }

  if (responseType === "blob") {
    return response.blob();
  }

  return response.json();
};

export const exhibitorLogin = async (email, password) => {
  const data = await exhibitorApiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });

  if (data.user?.role !== "exhibitor") {
    throw new Error("This account is not an exhibitor account");
  }

  localStorage.setItem("exhibitorToken", data.token);
  localStorage.setItem("exhibitorUser", JSON.stringify(data.user));

  return data;
};

export const exhibitorSignup = async (name, email, password) => {
  const data = await exhibitorApiRequest("/auth/exhibitor/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password })
  });

  if (data.user?.role !== "exhibitor") {
    throw new Error("Exhibitor registration failed");
  }

  localStorage.setItem("exhibitorToken", data.token);
  localStorage.setItem("exhibitorUser", JSON.stringify(data.user));

  return data;
};

export const exhibitorLogout = () => {
  localStorage.removeItem("exhibitorToken");
  localStorage.removeItem("exhibitorUser");
};

export const getExhibitorProfile = async () => {
  return exhibitorApiRequest("/exhibitors/profile");
};

export const createExhibitorProfile = async (profileData) => {
  return exhibitorApiRequest("/exhibitors/profile", {
    method: "POST",
    body: JSON.stringify(profileData)
  });
};

export const updateExhibitorProfile = async (profileData) => {
  return exhibitorApiRequest("/exhibitors/profile", {
    method: "PUT",
    body: JSON.stringify(profileData)
  });
};

export const deleteExhibitorProfile = async () => {
  return exhibitorApiRequest("/exhibitors/profile", {
    method: "DELETE"
  });
};

export const getPublishedExposForExhibitor = async () => {
  return exhibitorApiRequest("/schedules/exhibitor/expos");
};

export const getMyExhibitorApplications = async () => {
  return exhibitorApiRequest("/applications/my");
};

export const submitExhibitorApplication = async (
  expo,
  applicationDescription,
  documents = []
) => {
  const files = Array.from(documents || []);

  if (files.length > 3) {
    throw new Error("You can upload a maximum of 3 documents.");
  }

  if (files.length === 0) {
    return exhibitorApiRequest("/applications", {
      method: "POST",
      body: JSON.stringify({
        expo,
        applicationDescription
      })
    });
  }

  const formData = new FormData();

  formData.append("expo", expo);

  formData.append(
    "applicationDescription",
    applicationDescription
  );

  files.forEach((file) => {
    formData.append("documents", file);
  });

  return exhibitorApiRequest("/applications", {
    method: "POST",
    body: formData
  });
};

export const uploadExhibitorApplicationDocuments = async (
  applicationId,
  documents
) => {
  const files = Array.from(documents || []);

  if (files.length === 0) {
    throw new Error("Please select at least one document.");
  }

  if (files.length > 3) {
    throw new Error("You can upload a maximum of 3 documents.");
  }

  const formData = new FormData();

  files.forEach((file) => {
    formData.append("documents", file);
  });

  return exhibitorApiRequest(
    `/applications/${applicationId}/documents`,
    {
      method: "POST",
      body: formData
    }
  );
};

export const downloadExhibitorApplicationDocument = async (
  applicationId,
  documentId,
  originalName = "document"
) => {
  const blob = await exhibitorApiRequest(
    `/applications/${applicationId}/documents/${documentId}`,
    {
      method: "GET",
      responseType: "blob"
    }
  );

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

export const deleteExhibitorApplicationDocument = async (
  applicationId,
  documentId
) => {
  return exhibitorApiRequest(
    `/applications/${applicationId}/documents/${documentId}`,
    {
      method: "DELETE"
    }
  );
};

export const getAvailableExhibitorBooths = async (expoId = "") => {
  const query = expoId
    ? `?expo=${encodeURIComponent(expoId)}`
    : "";

  return exhibitorApiRequest(
    `/exhibitor-booths/available${query}`
  );
};

export const getExhibitorBoothFloorPlan = async (expoId) => {
  if (!expoId) {
    throw new Error(
      "Please select an Expo to view its floor plan."
    );
  }

  return exhibitorApiRequest(
    `/exhibitor-booths/floor-plan?expo=${encodeURIComponent(expoId)}`,
    {
      method: "GET"
    }
  );
};

export const reserveExhibitorBooth = async (boothId) => {
  return exhibitorApiRequest("/exhibitor-booths/reserve", {
    method: "POST",
    body: JSON.stringify({ boothId })
  });
};

export const getMyExhibitorBooths = async () => {
  return exhibitorApiRequest("/exhibitor-booths/my");
};

export const getMyExhibitorProducts = async () => {
  return exhibitorApiRequest("/products/my");
};

export const createExhibitorProduct = async (productData) => {
  return exhibitorApiRequest("/products", {
    method: "POST",
    body: JSON.stringify(productData)
  });
};

export const updateExhibitorProduct = async (id, productData) => {
  return exhibitorApiRequest(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(productData)
  });
};

export const deleteExhibitorProduct = async (id) => {
  return exhibitorApiRequest(`/products/${id}`, {
    method: "DELETE"
  });
};

export const getMyExhibitorStaff = async () => {
  return exhibitorApiRequest("/staff/my");
};

export const createExhibitorStaff = async (staffData) => {
  return exhibitorApiRequest("/staff", {
    method: "POST",
    body: JSON.stringify(staffData)
  });
};

export const updateExhibitorStaff = async (id, staffData) => {
  return exhibitorApiRequest(`/staff/${id}`, {
    method: "PUT",
    body: JSON.stringify(staffData)
  });
};

export const deleteExhibitorStaff = async (id) => {
  return exhibitorApiRequest(`/staff/${id}`, {
    method: "DELETE"
  });
};

export const createExhibitorSupportTicket = async (ticketData) => {
  return exhibitorApiRequest("/support", {
    method: "POST",
    body: JSON.stringify(ticketData)
  });
};

export const getMyExhibitorSupportTickets = async () => {
  return exhibitorApiRequest("/support/my");
};