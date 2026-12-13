
const express = require("express");
const mongoose = require("mongoose");
const Supplier = require("../models/Supplier");
const AuditLog = require("../models/AuditLog");

const router = express.Router();

// ==========================================
// AUDIT LOG HELPER
// ==========================================

async function recordAudit(action, supplier, description, changes = []) {
  try {
    await AuditLog.create({
      action,
      supplierId: supplier._id.toString(),
      supplierName: supplier.supplierName,
      description,
      changes
    });
    return true;
  } catch (error) {
    console.error("Audit log could not be saved:", error);
    return false;
  }
}

// ==========================================
// RISK SCORING ENGINE
// ==========================================

function calculateRisk(supplier) {
  let score = 0;
  const factors = [];

  if (supplier.complianceStatus === "Non-Compliant") {
    score += 30;
    factors.push("Non-compliant supplier");
  } else if (supplier.complianceStatus === "Pending") {
    score += 10;
    factors.push("Compliance verification pending");
  }

  if (supplier.documentStatus === "Rejected") {
    score += 20;
    factors.push("Documents rejected");
  } else if (supplier.documentStatus === "Pending") {
    score += 10;
    factors.push("Documents awaiting verification");
  }

  const delivery = supplier.deliveryPerformance;

  if (delivery < 60) {
    score += 20;
    factors.push("Poor delivery performance");
  } else if (delivery < 75) {
    score += 15;
    factors.push("Below-average delivery performance");
  } else if (delivery < 90) {
    score += 8;
    factors.push("Delivery performance needs improvement");
  }

  if (supplier.financialStability === "Weak") {
    score += 15;
    factors.push("Weak financial stability");
  } else if (supplier.financialStability === "Moderate") {
    score += 5;
    factors.push("Moderate financial stability");
  }

  if (!supplier.securityCertified) {
    score += 5;
    factors.push("Security certification not confirmed");
  }

  score = Math.min(score, 100);

  let riskLevel;

  if (score < 25) {
    riskLevel = "Low";
  } else if (score < 50) {
    riskLevel = "Medium";
  } else if (score < 75) {
    riskLevel = "High";
  } else {
    riskLevel = "Critical";
  }

  return {
    riskScore: score,
    riskLevel,
    riskFactors: factors
  };
}

// ==========================================
// CREATE SUPPLIER
// ==========================================

router.post("/", async (req, res) => {
  try {
    const supplier = new Supplier(req.body);

    const risk = calculateRisk(supplier);
    supplier.riskScore = risk.riskScore;
    supplier.riskLevel = risk.riskLevel;

    // New suppliers always enter the approval queue.
    supplier.approvalStatus = "Pending";

    await supplier.save();

    const auditLogged = await recordAudit(
      "SUPPLIER_CREATED",
      supplier,
      "New supplier registered and awaiting approval"
    );

    res.status(201).json({
      success: true,
      message: "Supplier registered successfully",
      supplier,
      riskAssessment: risk,
      auditLogged
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A supplier with this email already exists."
      });
    }

    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// GET ALL SUPPLIERS
// ==========================================

router.get("/", async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({
      createdAt: -1
    });

    res.json({
      success: true,
      count: suppliers.length,
      suppliers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// GET PENDING APPROVALS
// ==========================================

router.get("/approvals/pending", async (req, res) => {
  try {
    const suppliers = await Supplier.find({
      approvalStatus: "Pending"
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: suppliers.length,
      suppliers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// GET AUDIT HISTORY
// ==========================================

router.get("/audit", async (req, res) => {
  try {
    const requestedLimit = Number(req.query.limit) || 100;
    const limit = Math.min(Math.max(requestedLimit, 1), 500);

    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({
      success: true,
      count: logs.length,
      auditLogs: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// APPROVE OR REJECT SUPPLIER
// ==========================================

router.patch("/:id/approval", async (req, res) => {
  try {
    const { status, comments, reviewedBy } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID."
      });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Approved or Rejected."
      });
    }

    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found."
      });
    }

    if (supplier.approvalStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending suppliers can be reviewed."
      });
    }

    const oldStatus = supplier.approvalStatus;

    supplier.approvalStatus = status;
    supplier.approvalComments = comments || "";
    supplier.reviewedBy = reviewedBy || "Administrator";
    supplier.reviewedAt = new Date();

    await supplier.save();

    const action =
      status === "Approved"
        ? "SUPPLIER_APPROVED"
        : "SUPPLIER_REJECTED";

    const auditLogged = await recordAudit(
      action,
      supplier,
      `Supplier ${status.toLowerCase()} by ${supplier.reviewedBy}.`,
      [
        {
          field: "Approval Status",
          oldValue: oldStatus,
          newValue: status
        },
        {
          field: "Approval Comments",
          oldValue: "",
          newValue: supplier.approvalComments
        }
      ]
    );

    res.json({
      success: true,
      message: `Supplier ${status.toLowerCase()} successfully.`,
      supplier,
      auditLogged
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// GET SINGLE SUPPLIER
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID."
      });
    }

    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found."
      });
    }

    const risk = calculateRisk(supplier);

    res.json({
      success: true,
      supplier,
      riskAssessment: risk
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// UPDATE SUPPLIER AND RECALCULATE RISK
// ==========================================

router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID."
      });
    }

    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found."
      });
    }

    const allowedFields = [
      "supplierName",
      "email",
      "phone",
      "category",
      "location",
      "complianceStatus",
      "documentStatus",
      "deliveryPerformance",
      "financialStability",
      "securityCertified"
    ];

    const changes = [];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        const oldValue = supplier[field];
        const newValue = req.body[field];

        if (String(oldValue) !== String(newValue)) {
          changes.push({
            field,
            oldValue: String(oldValue ?? ""),
            newValue: String(newValue ?? "")
          });
        }

        supplier[field] = newValue;
      }
    });

    const risk = calculateRisk(supplier);
    supplier.riskScore = risk.riskScore;
    supplier.riskLevel = risk.riskLevel;

    await supplier.save();

    let auditLogged = false;

    if (changes.length > 0) {
      auditLogged = await recordAudit(
        "SUPPLIER_UPDATED",
        supplier,
        "Supplier details updated",
        changes
      );
    }

    res.json({
      success: true,
      message: "Supplier updated and risk reassessed successfully",
      supplier,
      riskAssessment: risk,
      auditLogged
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A supplier with this email already exists."
      });
    }

    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// DELETE SUPPLIER
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID."
      });
    }

    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found."
      });
    }

    await Supplier.findByIdAndDelete(req.params.id);

    const auditLogged = await recordAudit(
      "SUPPLIER_DELETED",
      supplier,
      "Supplier deleted from the system"
    );

    res.json({
      success: true,
      message: "Supplier deleted successfully",
      auditLogged
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
