const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    age: {
      type: Number,
    },
    riskProfile: {
      type: String,
    },
    monthlyIncome: {
      type: Number,
    },
    bills: {
      type: Number,
    },
    food: {
      type: Number,
    },
    health: {
      type: Number,
    },
    lifestyle: {
      type: Number,
    },
    misc: {
      type: Number,
    },
    obligations: {
      type: Number,
    },
    savings: {
      type: Number,
    },
    transport: {
      type: Number,
    },
    number: {
      type: String,
      trim: true,
    },
    emergencyEmail: {
      type: String,
      trim: true,
    },
    emergencyNumber: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Profile", profileSchema);
