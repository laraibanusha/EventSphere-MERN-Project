const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const expoRoutes = require("./routes/expoRoutes");
const boothRoutes = require("./routes/boothRoutes");
const exhibitorRoutes = require("./routes/exhibitorRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const exhibitorBoothRoutes = require("./routes/exhibitorBoothRoutes");
const productRoutes = require("./routes/productRoutes");
const staffRoutes = require("./routes/staffRoutes");
const expoRegistrationRoutes = require("./routes/expoRegistrationRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const sessionRegistrationRoutes = require("./routes/sessionRegistrationRoutes");
const speakerRoutes = require("./routes/speakerRoutes");
const scheduleRoutes = require("./routes/scheduleRoutes");
const locationRoutes = require("./routes/locationRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const supportRoutes = require("./routes/supportRoutes");

const app = express();

app.use(cors());
app.use(express.json());

connectDB();

// Authentication Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/expos", expoRoutes);
app.use("/api/booths", boothRoutes);
app.use("/api/exhibitors", exhibitorRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/exhibitor-booths", exhibitorBoothRoutes);
app.use("/api/products", productRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/registrations", expoRegistrationRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/session-registrations", sessionRegistrationRoutes);
app.use("/api/speakers", speakerRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/bookmarks", bookmarkRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/support", supportRoutes);

app.get("/", (req, res) => {
  res.send("EventSphere Management API is Running!");
});

// Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`EventSphere Server running on port ${PORT}`);
});
