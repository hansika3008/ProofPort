
const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
  {
    supplierName: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: true
    },
    category: {
      type: String,
      required: true
    },
    location: {
      type: String,
      required: true
    },

    // Compliance details
    complianceStatus: {
      type: String,
      default: "Pending"
    },
    documentStatus: {
      type: String,
      default: "Pending"
    },

    // Approval details
    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },
    approvalComments: {
      type: String,
      default: ""
    },
    reviewedBy: {
      type: String,
      default: ""
    },
    reviewedAt: {
      type: Date,
      default: null
    },

    // Risk assessment details
    deliveryPerformance: {
      type: Number,
      default: 100
    },
    financialStability: {
      type: String,
      default: "Stable"
    },
    securityCertified: {
      type: Boolean,
      default: false
    },
    riskScore: {
      type: Number,
      default: 0
    },
    riskLevel: {
      type: String,
      default: "Low"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Supplier", supplierSchema);
