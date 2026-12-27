
require("dotenv").config();
const mongoose = require("mongoose");

const checkDuplicates = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const duplicates = await mongoose.connection.db
      .collection("feedbacks")
      .aggregate([
        {
          $group: {
            _id: {
              attendee: "$attendee",
              expo: "$expo"
            },
            count: { $sum: 1 },
            ids: { $push: "$_id" }
          }
        },
        {
          $match: {
            count: { $gt: 1 }
          }
        }
      ])
      .toArray();

    console.log("Duplicate Feedback Records:");
    console.log(JSON.stringify(duplicates, null, 2));

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

checkDuplicates();
