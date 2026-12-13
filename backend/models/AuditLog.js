
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: [
        "SUPPLIER_CREATED",
        "SUPPLIER_UPDATED",
        "SUPPLIER_DELETED",
        "DOCUMENT_UPLOADED",
        "DOCUMENT_STATUS_UPDATED",
        "SUPPLIER_APPROVED",
        "SUPPLIER_REJECTED"
      ],
      required: true
    },
    supplierId: {
      type: String,
      required: true
    },
    supplierName: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: true
    },
    changes: [
      {
        field: String,
        oldValue: String,
        newValue: String
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
