
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

const Document = require("../models/Document");
const Supplier = require("../models/Supplier");
const AuditLog = require("../models/AuditLog");
const upload = require("../middleware/upload");

const router = express.Router();

// Helper: create an Audit History entry
async function createDocumentAudit(
  action,
  supplier,
  description,
  changes = []
) {
  await AuditLog.create({
    action,
    supplierId: supplier._id.toString(),
    supplierName: supplier.supplierName,
    description,
    changes
  });
}

// Helper: synchronize supplier document status
async function updateSupplierDocumentStatus(supplierId) {
  const documents = await Document.find({ supplierId });

  let newStatus = "Pending";

  if (documents.length > 0) {
    if (documents.some(doc => doc.status === "Rejected")) {
      newStatus = "Rejected";
    } else if (documents.every(doc => doc.status === "Verified")) {
      newStatus = "Verified";
    }
  }

  await Supplier.findByIdAndUpdate(supplierId, {
    documentStatus: newStatus
  });

  return newStatus;
}

// GET all documents
router.get("/", async (req, res) => {
  try {
    const documents = await Document.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: documents.length,
      documents
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// UPLOAD document
router.post(
  "/upload",
  (req, res, next) => {
    upload.single("document")(req, res, error => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      const { supplierId, documentName } = req.body;

      if (!mongoose.isValidObjectId(supplierId)) {
        if (req.file) fs.unlinkSync(req.file.path);

        return res.status(400).json({
          success: false,
          message: "Valid supplier ID is required."
        });
      }

      const supplier = await Supplier.findById(supplierId);

      if (!supplier) {
        if (req.file) fs.unlinkSync(req.file.path);

        return res.status(404).json({
          success: false,
          message: "Supplier not found."
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a document to upload."
        });
      }

      if (!documentName || !documentName.trim()) {
        fs.unlinkSync(req.file.path);

        return res.status(400).json({
          success: false,
          message: "Document name is required."
        });
      }

      const document = await Document.create({
        supplierId: supplier._id,
        supplierName: supplier.supplierName,
        documentName: documentName.trim(),
        originalFileName: req.file.originalname,
        storedFileName: req.file.filename,
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        status: "Pending"
      });

      await updateSupplierDocumentStatus(supplier._id);

      await createDocumentAudit(
        "DOCUMENT_UPLOADED",
        supplier,
        `Document "${document.documentName}" uploaded for supplier.`,
        [
          {
            field: "Document Status",
            oldValue: "",
            newValue: "Pending"
          }
        ]
      );

      res.status(201).json({
        success: true,
        message: "Document uploaded successfully.",
        document
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// UPDATE document status
router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID."
      });
    }

    if (!["Pending", "Verified", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document status."
      });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const oldStatus = document.status;

    if (oldStatus === status) {
      return res.json({
        success: true,
        message: `Document is already ${status}.`,
        document
      });
    }

    const supplier = await Supplier.findById(document.supplierId);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Associated supplier not found."
      });
    }

    document.status = status;
    await document.save();

    const supplierDocumentStatus =
      await updateSupplierDocumentStatus(supplier._id);

    await createDocumentAudit(
      "DOCUMENT_STATUS_UPDATED",
      supplier,
      `Document "${document.documentName}" status changed from ${oldStatus} to ${status}.`,
      [
        {
          field: document.documentName,
          oldValue: oldStatus,
          newValue: status
        },
        {
          field: "Supplier Document Status",
          oldValue: supplier.documentStatus || "Pending",
          newValue: supplierDocumentStatus
        }
      ]
    );

    res.json({
      success: true,
      message: "Document and supplier status updated successfully.",
      oldStatus,
      supplierDocumentStatus,
      document
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// DOWNLOAD document
router.get("/:id/download", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID."
      });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const uploadDirectory = path.resolve(__dirname, "..", "uploads");
    const filePath = path.resolve(document.filePath);

    if (
      !filePath.startsWith(uploadDirectory + path.sep) ||
      !fs.existsSync(filePath)
    ) {
      return res.status(404).json({
        success: false,
        message: "Document file not found."
      });
    }

    res.download(filePath, document.originalFileName);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
