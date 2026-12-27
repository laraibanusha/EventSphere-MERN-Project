const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("../models/User");

const createExhibitor = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected!");

    const existingUser = await User.findOne({
      email: "exhibitor@gmail.com"
    });

    if (existingUser) {
      console.log("Exhibitor account already exists!");
      process.exit();
    }

    const hashedPassword = await bcrypt.hash("Exhibitor123", 10);

    await User.create({
      name: "Test Exhibitor",
      email: "exhibitor@gmail.com",
      password: hashedPassword,
      role: "exhibitor"
    });

    console.log("Exhibitor Account Created Successfully!");
    console.log("Email: exhibitor@gmail.com");

    process.exit();
  } catch (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }
};

createExhibitor();
