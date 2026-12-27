
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const User = require("../models/User");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ask = (question) => {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
};

const resetAttendeePassword = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI not found in .env file");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("\nMongoDB Connected Successfully!");

    const email = (await ask("\nAttendee Email: "))
      .trim()
      .toLowerCase();

    const password = await ask("Enter Your New Password: ");
    const confirmPassword = await ask("Confirm New Password: ");

    if (!email || !password) {
      throw new Error("Email and password are required");
    }

    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters");
    }

    if (password !== confirmPassword) {
      throw new Error("Passwords do not match");
    }

    const user = await User.findOne({
      email,
      role: "attendee"
    });

    if (!user) {
      throw new Error("Attendee account not found for this email");
    }

    user.password = await bcrypt.hash(password, 10);

    await user.save();

    console.log("\nPassword Reset Successfully!");
    console.log("Attendee:", user.email);
    console.log("You can now log in with your new password.");

  } catch (error) {
    console.error("\nError:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
    console.log("\nMongoDB Connection Closed.");
  }
};

resetAttendeePassword();

