
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, ShieldCheck, FileCheck2,
  ClipboardList, Settings, Search, Bell, Plus,
  ArrowUpRight, Clock3, AlertTriangle, CheckCircle2,
  MoreHorizontal, ChevronDown, X, Activity, LogOut,
  Pencil, Trash2, UploadCloud, Download, FileText
} from "lucide-react";
import "./App.css";

const API_URL = "http://localhost:5000/api/suppliers";
const DOCUMENTS_URL = "http://localhost:5000/api/documents";

const emptyForm = {
  supplierName: "",
  email: "",
  phone: "",
  category: "Technology",
  location: "",
  complianceStatus: "Pending",
  documentStatus: "Pending",
  deliveryPerformance: 80,
  financialStability: "Moderate",
  securityCertified: false
};

function App() {
  const [active, setActive] = useState("Overview");
  const [search, setSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("All");
  const [riskFilter, setRiskFilter] = useState("All");
  const [records, setRecords] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentUploading, setDocumentUploading] = useState(false);
  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [documentName, setDocumentName] = useState("");
  const [documentSupplierId, setDocumentSupplierId] = useState("");
  const [documentFile, setDocumentFile] = useState(null);
  const [documentActionId, setDocumentActionId] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [approvalRecords, setApprovalRecords] = useState([]);
  const [approvalLoading, setApprovalLoading] = useState(false);
  const [approvalActionId, setApprovalActionId] = useState(null);
  const [approvalComments, setApprovalComments] = useState({});
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const navigation = [
    { title: "WORKSPACE" },
    { name: "Overview", icon: LayoutDashboard },
    { name: "Suppliers", icon: Building2 },
    { name: "Compliance", icon: ShieldCheck },
    { name: "Documents", icon: FileCheck2 },
    { name: "Approvals", icon: ClipboardList },
    { title: "MANAGEMENT" },
    { name: "Audit History", icon: Activity },
    { name: "Settings", icon: Settings }
  ];

  async function fetchSuppliers() {
    try {
      setLoading(true);
      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load suppliers.");
      }

      setRecords(data.suppliers || []);
      setError("");
    } catch (err) {
      setError(err.message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchAuditLogs() {
    try {
      setAuditLoading(true);
      const response = await fetch(`${API_URL}/audit`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load audit history.");
      }

      setAuditLogs(data.auditLogs || []);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load audit history.");
    } finally {
      setAuditLoading(false);
    }
  }


async function fetchApprovals() {
  try {
    setApprovalLoading(true);

    const response = await fetch(`${API_URL}/approvals/pending`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to load approvals.");
    }

    setApprovalRecords(data.suppliers || []);
  } catch (err) {
    setError(err.message || "Could not load approvals.");
  } finally {
    setApprovalLoading(false);
  }
}

async function reviewSupplier(supplierId, status) {
  try {
    setApprovalActionId(supplierId);
    setError("");

    const response = await fetch(`${API_URL}/${supplierId}/approval`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        status,
        comments: approvalComments[supplierId] || "",
        reviewedBy: "Workspace Admin"
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Approval action failed.");
    }

    await fetchApprovals();
    await fetchSuppliers();

    setNotice(`Supplier ${status.toLowerCase()} successfully.`);
  } catch (err) {
    setError(err.message || "Unable to review supplier.");
  } finally {
    setApprovalActionId(null);
  }
}


  async function fetchDocuments() {
    try {
      setDocumentsLoading(true);
      const response = await fetch(DOCUMENTS_URL);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load documents.");
      }

      setDocuments(data.documents || []);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load documents.");
    } finally {
      setDocumentsLoading(false);
    }
  }

  function openDocumentModal() {
    setDocumentName("");
    setDocumentSupplierId(records[0]?._id || "");
    setDocumentFile(null);
    setError("");
    setDocumentModalOpen(true);
  }

  async function uploadDocument(event) {
    event.preventDefault();

    if (!documentSupplierId || !documentName.trim() || !documentFile) {
      setError("Select a supplier, enter a document name, and choose a file.");
      return;
    }

    const allowedExtensions = [".pdf", ".doc", ".docx"];
    const extension = documentFile.name.slice(documentFile.name.lastIndexOf(".")).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError("Only PDF, DOC, and DOCX files are allowed.");
      return;
    }

    if (documentFile.size > 5 * 1024 * 1024) {
      setError("The file must be 5 MB or smaller.");
      return;
    }

    try {
      setDocumentUploading(true);
      setError("");
      setNotice("");

      const formData = new FormData();
      formData.append("supplierId", documentSupplierId);
      formData.append("documentName", documentName.trim());
      formData.append("document", documentFile);

      const response = await fetch(`${DOCUMENTS_URL}/upload`, {
        method: "POST",
        body: formData
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to upload document.");
      }

      setDocumentModalOpen(false);
      await fetchDocuments();
      setNotice("Document uploaded successfully.");
    } catch (err) {
      setError(err.message || "Document upload failed.");
    } finally {
      setDocumentUploading(false);
    }
  }

  async function updateDocumentStatus(documentId, status) {
    try {
      setDocumentActionId(documentId);
      setError("");
      const response = await fetch(`${DOCUMENTS_URL}/${documentId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update document status.");
      }

      await fetchDocuments();
      setNotice(`Document marked as ${status.toLowerCase()}.`);
    } catch (err) {
      setError(err.message || "Could not update document status.");
    } finally {
      setDocumentActionId(null);
    }
  }

  function downloadDocument(documentId) {
    window.open(`${DOCUMENTS_URL}/${documentId}/download`, "_blank", "noopener,noreferrer");
  }

  useEffect(() => {
    fetchSuppliers();
  }, []);

  useEffect(() => {
    if (active === "Audit History") {
      fetchAuditLogs();
    }
  }, [active]);

  useEffect(() => {
    if (active === "Documents") {
      fetchDocuments();
    }
  }, [active]);

  useEffect(() => {
  if (active === "Approvals") {
    fetchApprovals();
  }
  }, [active]);

  useEffect(() => {
  if (active === "Settings") {
    fetchDocuments();
    fetchAuditLogs();
  }
}, [active]);

  function getRiskLevel(supplier) {
    const score = Number(supplier.riskScore || 0);
    if (score >= 75) return "Critical";
    if (score >= 50) return "High";
    if (score >= 25) return "Medium";
    return "Low";
  }

  function getRiskClass(level) {
    return `risk-${String(level || "Low").toLowerCase()}`;
  }

  function getStatusClass(status) {
    if (status === "Compliant") return "approved";
    if (status === "Pending") return "review";
    return "action";
  }

  function getInitials(name = "") {
    return name.split(" ").filter(Boolean).slice(0, 2)
      .map(word => word[0]).join("").toUpperCase();
  }

  const filtered = records.filter(supplier => {
  const query = search.toLowerCase();

  const matchesSearch =
    supplier.supplierName?.toLowerCase().includes(query) ||
    supplier.category?.toLowerCase().includes(query) ||
    supplier.location?.toLowerCase().includes(query);

  const matchesApproval =
    approvalFilter === "All" ||
    (supplier.approvalStatus || "Pending") === approvalFilter;

  const matchesRisk =
    riskFilter === "All" ||
    getRiskLevel(supplier) === riskFilter;

  return matchesSearch && matchesApproval && matchesRisk;
});

  const totalSuppliers = records.length;
  const compliantSuppliers = records.filter(
    s => s.complianceStatus === "Compliant"
  ).length;
  const pendingSuppliers = records.filter(
    s => s.complianceStatus === "Pending"
  ).length;
  const atRiskSuppliers = records.filter(
    s => ["High", "Critical"].includes(getRiskLevel(s)) ||
      s.complianceStatus === "Non-Compliant"
  ).length;
  
  const approvedCount = records.filter(
  s => s.approvalStatus === "Approved"
  ).length;

  const rejectedCount = records.filter(
  s => s.approvalStatus === "Rejected"
  ).length;

  const pendingApprovalCount = records.filter(
  s => !s.approvalStatus || s.approvalStatus === "Pending"
  ).length;

  const compliancePercentage = totalSuppliers
    ? Math.round(compliantSuppliers / totalSuppliers * 100)
    : 0;

  const riskDistribution = ["Low", "Medium", "High", "Critical"].map(level => ({
    level,
    count: records.filter(s => getRiskLevel(s) === level).length
  }));

  function openAddModal() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setShowModal(true);
  }

  function openEditModal(supplier) {
    setForm({
      supplierName: supplier.supplierName || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      category: supplier.category || "Technology",
      location: supplier.location || "",
      complianceStatus: supplier.complianceStatus || "Pending",
      documentStatus: supplier.documentStatus || "Pending",
      deliveryPerformance: supplier.deliveryPerformance ?? 80,
      financialStability: supplier.financialStability || "Moderate",
      securityCertified: supplier.securityCertified === true
    });
    setEditingId(supplier._id);
    setSelectedSupplier(null);
    setError("");
    setShowModal(true);
  }

  function closeFormModal() {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm(previous => ({
      ...previous,
      [name]: type === "checkbox"
        ? checked
        : name === "deliveryPerformance"
          ? Number(value)
          : value
    }));
  }

  async function saveSupplier(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const isEditing = Boolean(editingId);
      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            supplierName: form.supplierName.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            location: form.location.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save supplier.");
      }

      closeFormModal();
      setActive("Suppliers");
      await fetchSuppliers();
      setNotice(isEditing
        ? "Supplier updated successfully. Risk assessment recalculated."
        : "Supplier registered successfully."
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function openSupplier(supplier) {
    try {
      setProfileLoading(true);
      setSelectedSupplier(null);
      setError("");

      const response = await fetch(`${API_URL}/${supplier._id}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load supplier details.");
      }

      setSelectedSupplier({
        ...data.supplier,
        riskAssessment: data.riskAssessment
      });
    } catch (err) {
      setError(err.message || "Could not load supplier profile.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function deleteSupplier() {
    if (!selectedSupplier) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${selectedSupplier.supplierName}?`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      const response = await fetch(
        `${API_URL}/${selectedSupplier._id}`,
        { method: "DELETE" }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete supplier.");
      }

      setSelectedSupplier(null);
      await fetchSuppliers();
      setNotice("Supplier deleted successfully.");
    } catch (err) {
      setError(err.message || "Could not delete supplier.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="app-shell">
            <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <div>
            <strong>proofport</strong>
            <span>SUPPLIER INTELLIGENCE</span>
          </div>
        </div>

        <div className="workspace">
          <div className="workspace-icon">W</div>
          <div>
            <strong>Workspace One</strong>
            <small>Enterprise plan</small>
          </div>
          <ChevronDown size={15} />
        </div>

        <nav>
          {navigation.map((item, index) =>
            item.title ? (
              <div className="nav-label" key={index}>{item.title}</div>
            ) : (
              <button
                key={item.name}
                className={`nav-item ${active === item.name ? "selected" : ""}`}
                onClick={() => setActive(item.name)}
              >
                <item.icon size={18} />
                <span>{item.name}</span>
                {item.name === "Approvals" && (
                  <span className="nav-count">{pendingSuppliers}</span>
                )}
              </button>
            )
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <strong>Need some help?</strong>
            <p>Visit our help center for guidance.</p>
            <button onClick={() => setNotice("Help center coming soon.")}>
              Visit help center ↗
            </button>
          </div>

          <div className="profile">
            <div className="avatar">HR</div>
            <div className="profile-info">
              <strong>Workspace Admin</strong>
              <small>Administrator</small>
            </div>
            <LogOut size={16} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {active}
          </div>
          <div className="top-actions">
            <div className="live-label">
              <span /> All systems operational
            </div>
            <button
              className="icon-button"
              onClick={() => setNotice("You're all caught up on notifications.")}
            >
              <Bell size={19} />
            </button>
            <div className="top-avatar">HR</div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow">SUPPLIER MANAGEMENT WORKSPACE</div>
              <h1>
                {active === "Overview" ? "Good evening, Hansika" : active}
              </h1>
              <p className="subtitle">
                Here's what's happening across your supplier network.
              </p>
            </div>
            {active === "Documents" ? (
              <button className="primary-button" onClick={openDocumentModal}>
                <UploadCloud size={17} /> Upload document
              </button>
            ) : (
              <button className="primary-button" onClick={openAddModal}>
                <Plus size={17} /> Add supplier
              </button>
            )}
          </div>

          {notice && (
            <div className="notice">
              <CheckCircle2 size={17} />
              {notice}
              <button onClick={() => setNotice("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {error && !showModal && (
            <div className="notice error-notice">
              <AlertTriangle size={17} />
              {error}
              <button onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {/* AUDIT HISTORY PAGE */}
          {active === "Audit History" && (
            <section className="panel suppliers-panel">
              <div className="panel-heading supplier-heading">
                <div>
                  <h3>Audit History</h3>
                  <p>
                    Track supplier activities and changes across ProofPort.
                  </p>
                </div>

                <button
                  className="outline-button"
                  onClick={fetchAuditLogs}
                  disabled={auditLoading}
                >
                  <Activity size={15} />
                  {auditLoading ? "Refreshing..." : "Refresh history"}
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total activities</span>
                    <div className="stat-icon blue-bg">
                      <Activity size={19} />
                    </div>
                  </div>
                  <div className="stat-value">
                    {auditLoading ? "..." : auditLogs.length}
                  </div>
                  <div className="stat-foot">Recorded audit events</div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Supplier created</span>
                    <div className="stat-icon green-bg">
                      <Plus size={19} />
                    </div>
                  </div>
                  <div className="stat-value">
                    {auditLogs.filter(log =>
                      log.action === "SUPPLIER_CREATED"
                    ).length}
                  </div>
                  <div className="stat-foot">New supplier records</div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Supplier updated</span>
                    <div className="stat-icon amber-bg">
                      <Pencil size={19} />
                    </div>
                  </div>
                  <div className="stat-value">
                    {auditLogs.filter(log =>
                      log.action === "SUPPLIER_UPDATED"
                    ).length}
                  </div>
                  <div className="stat-foot">Updated supplier records</div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Supplier deleted</span>
                    <div className="stat-icon red-bg">
                      <Trash2 size={19} />
                    </div>
                  </div>
                  <div className="stat-value">
                    {auditLogs.filter(log =>
                      log.action === "SUPPLIER_DELETED"
                    ).length}
                  </div>
                  <div className="stat-foot">Deleted supplier records</div>
                </div>
              </div>

              <div className="table-toolbar">
                <div>
                  <strong>Activity timeline</strong>
                  <p className="subtitle">
                    Latest supplier activities and audit records.
                  </p>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ACTION</th>
                      <th>SUPPLIER</th>
                      <th>DESCRIPTION</th>
                      <th>DATE & TIME</th>
                    </tr>
                  </thead>

                  <tbody>
                    {auditLoading ? (
                      <tr>
                        <td colSpan="4" className="empty">
                          Loading audit history...
                        </td>
                      </tr>
                    ) : auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="empty">
                          No audit activities found.
                        </td>
                      </tr>
                    ) : (
                      auditLogs.map(log => (
                        <tr key={log._id}>
                          <td>
                            <span className={`status ${
                              log.action === "SUPPLIER_CREATED"
                                ? "approved"
                                : log.action === "SUPPLIER_UPDATED"
                                  ? "review"
                                  : "action"
                            }`}>
                              {log.action.replaceAll("_", " ")}
                            </span>
                          </td>

                          <td>
                            <strong>{log.supplierName}</strong>
                          </td>

                          <td>{log.description}</td>

                          <td>
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                Showing {auditLogs.length} audit activities
                <span>Connected to ProofPort database</span>
              </div>
            </section>
          )}
          
{/* COMPLIANCE MANAGEMENT PAGE */}
{active === "Compliance" && (
  <section className="panel suppliers-panel">
    <div className="panel-heading supplier-heading">
      <div>
        <h3>Compliance Management</h3>
        <p>Monitor supplier compliance and identify outstanding reviews.</p>
      </div>
      <button
        className="outline-button"
        onClick={fetchSuppliers}
        disabled={loading}
      >
        <Activity size={15} />
        {loading ? "Refreshing..." : "Refresh"}
      </button>
    </div>

    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-top">
          <span>Compliant</span>
          <div className="stat-icon green-bg">
            <CheckCircle2 size={19} />
          </div>
        </div>
        <div className="stat-value">{compliantSuppliers}</div>
        <div className="stat-foot">Verified suppliers</div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span>Pending review</span>
          <div className="stat-icon amber-bg">
            <Clock3 size={19} />
          </div>
        </div>
        <div className="stat-value">{pendingSuppliers}</div>
        <div className="stat-foot">Awaiting verification</div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span>Non-compliant</span>
          <div className="stat-icon red-bg">
            <AlertTriangle size={19} />
          </div>
        </div>
        <div className="stat-value">
          {records.filter(s => s.complianceStatus === "Non-Compliant").length}
        </div>
        <div className="stat-foot">Require corrective action</div>
      </div>

      <div className="stat-card">
        <div className="stat-top">
          <span>Compliance rate</span>
          <div className="stat-icon blue-bg">
            <ShieldCheck size={19} />
          </div>
        </div>
        <div className="stat-value">{compliancePercentage}%</div>
        <div className="stat-foot">Of all registered suppliers</div>
      </div>
    </div>

    <div className="table-toolbar">
      <div>
        <strong>Supplier compliance register</strong>
        <p className="subtitle">
          Review compliance and documentation status.
        </p>
      </div>
    </div>

    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>SUPPLIER</th>
            <th>COMPLIANCE STATUS</th>
            <th>DOCUMENT STATUS</th>
            <th>RISK LEVEL</th>
            <th>ACTION</th>
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan="5" className="empty">
                Loading supplier compliance...
              </td>
            </tr>
          ) : records.length === 0 ? (
            <tr>
              <td colSpan="5" className="empty">
                No suppliers registered yet.
              </td>
            </tr>
          ) : (
            records.map(supplier => (
              <tr key={supplier._id}>
                <td>
                  <strong>{supplier.supplierName}</strong>
                </td>

                <td>
                  <span className={`status ${getStatusClass(supplier.complianceStatus)}`}>
                    {supplier.complianceStatus}
                  </span>
                </td>

                <td>
                  <span className={`status ${
                    supplier.documentStatus === "Verified"
                      ? "approved"
                      : supplier.documentStatus === "Rejected"
                        ? "action"
                        : "review"
                  }`}>
                    {supplier.documentStatus}
                  </span>
                </td>

                <td>
                  <span className={`risk-badge ${getRiskClass(getRiskLevel(supplier))}`}>
                    {getRiskLevel(supplier)}
                  </span>
                </td>

                <td>
                  <button
                    className="outline-button"
                    onClick={() => openSupplier(supplier)}
                  >
                    Review supplier
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

    <div className="table-footer">
      Showing {records.length} registered suppliers
      <span>Compliance data from ProofPort database</span>
    </div>
  </section>
          )}

          {/* DOCUMENT MANAGEMENT PAGE */}
          {active === "Documents" && (
            <section className="panel suppliers-panel">
              <div className="panel-heading supplier-heading">
                <div>
                  <h3>Document Management</h3>
                  <p>Upload, review, and manage supplier documents.</p>
                </div>
                <button
                  className="outline-button"
                  onClick={fetchDocuments}
                  disabled={documentsLoading}
                >
                  <Activity size={15} />
                  {documentsLoading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              <div className="stats-grid">
                {[
                  ["Total documents", documents.length, FileText, "blue-bg"],
                  ["Pending", documents.filter(doc => doc.status === "Pending").length, Clock3, "amber-bg"],
                  ["Verified", documents.filter(doc => doc.status === "Verified").length, CheckCircle2, "green-bg"],
                  ["Rejected", documents.filter(doc => doc.status === "Rejected").length, AlertTriangle, "red-bg"]
                ].map(([label, value, Icon, color]) => (
                  <div className="stat-card" key={label}>
                    <div className="stat-top">
                      <span>{label}</span>
                      <div className={`stat-icon ${color}`}><Icon size={19} /></div>
                    </div>
                    <div className="stat-value">{documentsLoading ? "..." : value}</div>
                    <div className="stat-foot">Supplier document records</div>
                  </div>
                ))}
              </div>

              <div className="table-toolbar">
                <div>
                  <strong>Supplier documents</strong>
                  <p className="subtitle">PDF, DOC, and DOCX files up to 5 MB.</p>
                </div>
                <button className="primary-button" onClick={openDocumentModal}>
                  <UploadCloud size={16} /> Upload document
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>DOCUMENT</th>
                      <th>SUPPLIER</th>
                      <th>FILE NAME</th>
                      <th>STATUS</th>
                      <th>UPLOADED</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentsLoading ? (
                      <tr><td colSpan="6" className="empty">Loading documents...</td></tr>
                    ) : documents.length === 0 ? (
                      <tr><td colSpan="6" className="empty">No documents uploaded yet. Upload your first supplier document.</td></tr>
                    ) : (
                      documents.map(doc => (
                        <tr key={doc._id}>
                          <td><strong>{doc.documentName}</strong></td>
                          <td>{doc.supplierName}</td>
                          <td>{doc.originalFileName}</td>
                          <td>
                            <span className={`status ${
                              doc.status === "Verified" ? "approved" :
                              doc.status === "Rejected" ? "action" : "review"
                            }`}>{doc.status}</span>
                          </td>
                          <td>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : "—"}</td>
                          <td>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <button
                                className="outline-button"
                                onClick={() => downloadDocument(doc._id)}
                                title="Download document"
                              >
                                <Download size={14} /> Download
                              </button>
                              {doc.status !== "Verified" && (
                                <button
                                  className="outline-button"
                                  onClick={() => updateDocumentStatus(doc._id, "Verified")}
                                  disabled={documentActionId === doc._id}
                                >
                                  Verify
                                </button>
                              )}
                              {doc.status !== "Rejected" && (
                                <button
                                  className="outline-button"
                                  onClick={() => updateDocumentStatus(doc._id, "Rejected")}
                                  disabled={documentActionId === doc._id}
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="table-footer">
                Showing {documents.length} documents
                <span>Connected to ProofPort documents API</span>
              </div>
            </section>
          )}
          

{/* SUPPLIER APPROVALS PAGE */}
{active === "Approvals" && (
  <section className="panel suppliers-panel">
    <div className="panel-heading supplier-heading">
      <div>
        <h3>Supplier Approvals</h3>
        <p>Review and approve new supplier registrations.</p>
      </div>

      <button
        className="outline-button"
        onClick={fetchApprovals}
        disabled={approvalLoading}
      >
        <Activity size={15} />
        {approvalLoading ? "Refreshing..." : "Refresh"}
      </button>
    </div>

    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-top">
          <span>Pending approvals</span>
          <div className="stat-icon amber-bg">
            <Clock3 size={19} />
          </div>
        </div>
        <div className="stat-value">
          {approvalLoading ? "..." : approvalRecords.length}
        </div>
        <div className="stat-foot">Awaiting administrator review</div>
      </div>
    </div>

    <div className="table-toolbar">
      <div>
        <strong>Approval queue</strong>
        <p className="subtitle">
          Review supplier details before making a decision.
        </p>
      </div>
    </div>

    {approvalLoading ? (
      <div className="empty">Loading pending approvals...</div>
    ) : approvalRecords.length === 0 ? (
      <div className="empty">
        No pending supplier approvals.
      </div>
    ) : (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>SUPPLIER</th>
              <th>CATEGORY</th>
              <th>EMAIL</th>
              <th>RISK</th>
              <th>COMMENTS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {approvalRecords.map(supplier => (
              <tr key={supplier._id}>
                <td>
                  <strong>{supplier.supplierName}</strong>
                  <div className="subtitle">{supplier.location}</div>
                </td>

                <td>{supplier.category}</td>

                <td>{supplier.email}</td>

                <td>
                  <span className={`risk-badge ${getRiskClass(getRiskLevel(supplier))}`}>
                    {getRiskLevel(supplier)}
                  </span>
                </td>

                <td>
                  <input
                    type="text"
                    placeholder="Reviewer comments"
                    value={approvalComments[supplier._id] || ""}
                    onChange={event =>
                      setApprovalComments(previous => ({
                        ...previous,
                        [supplier._id]: event.target.value
                      }))
                    }
                  />
                </td>

                <td>
                  <div style={{
                    display: "flex",
                    gap: 6,
                    flexWrap: "wrap"
                  }}>
                    <button
                      className="outline-button"
                      disabled={approvalActionId === supplier._id}
                      onClick={() => reviewSupplier(supplier._id, "Approved")}
                    >
                      Approve
                    </button>

                    <button
                      className="outline-button"
                      disabled={approvalActionId === supplier._id}
                      onClick={() => reviewSupplier(supplier._id, "Rejected")}
                    >
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    <div className="table-footer">
      {approvalRecords.length} suppliers awaiting approval
      <span>Connected to ProofPort approval API</span>
    </div>
  </section>
)}
          {/* SETTINGS PAGE */}
{active === "Settings" && (
  <section className="panel suppliers-panel">
    <div className="panel-heading">
      <div>
        <h3>Workspace Settings</h3>
        <p>Manage your ProofPort workspace information.</p>
      </div>
    </div>

    <div className="settings-section">
      <h3>Workspace information</h3>

      <div className="profile-details-grid">
        <div>
          <small>Workspace name</small>
          <strong>Workspace One</strong>
        </div>
        <div>
          <small>Platform</small>
          <strong>ProofPort Supplier Intelligence</strong>
        </div>
        <div>
          <small>Account role</small>
          <strong>Workspace Administrator</strong>
        </div>
        <div>
          <small>Subscription</small>
          <strong>Enterprise Plan</strong>
        </div>
      </div>
    </div>

    <div className="settings-section">
      <h3>Supplier management</h3>
      <div className="profile-details-grid">
        <div>
          <small>Total suppliers</small>
          <strong>{records.length}</strong>
        </div>
        <div>
          <small>Pending approvals</small>
          <strong>{pendingApprovalCount}</strong>
        </div>
        <div>
          <small>Documents uploaded</small>
          <strong>{documents.length}</strong>
        </div>
        <div>
          <small>Audit activities</small>
          <strong>{auditLogs.length}</strong>
        </div>
      </div>
    </div>

    <div className="settings-section">
      <h3>System information</h3>
      <div className="profile-details-grid">
        <div>
          <small>Frontend</small>
          <strong>React + Vite</strong>
        </div>
        <div>
          <small>Backend</small>
          <strong>Node.js + Express</strong>
        </div>
        <div>
          <small>Database</small>
          <strong>MongoDB</strong>
        </div>
        <div>
          <small>System status</small>
          <strong style={{color:"#159568"}}>Operational</strong>
        </div>
      </div>
    </div>
  </section>
)}
          {/* DASHBOARD AND SUPPLIER DIRECTORY */}
          {active !== "Audit History" &&
           active !== "Compliance" &&
           active !== "Documents" &&
           active !== "Approvals" &&
           active !== "Settings" && ( <>
              <section className="stats-grid">
                {[
                  ["Total suppliers", totalSuppliers, "Registered suppliers", Building2, "blue-bg"],
                  ["Compliant suppliers", compliantSuppliers, "Compliance verified", ShieldCheck, "green-bg"],
                  ["Pending reviews", pendingSuppliers, "Awaiting review", Clock3, "amber-bg"],
                  ["At-risk suppliers", atRiskSuppliers, "Need attention", AlertTriangle, "red-bg"]
                ].map(([label, value, foot, Icon, color]) => (
                  <div className="stat-card" key={label}>
                    <div className="stat-top">
                      <span>{label}</span>
                      <div className={`stat-icon ${color}`}>
                        <Icon size={19} />
                      </div>
                    </div>
                    <div className="stat-value">
                      {loading ? "..." : value}
                    </div>
                    <div className="stat-foot">{foot}</div>
                  </div>
                ))}
              </section>
              
              <section className="stats-grid">
  {[
    ["Approved suppliers", approvedCount, "Successfully approved", CheckCircle2, "green-bg"],
    ["Rejected suppliers", rejectedCount, "Rejected registrations", AlertTriangle, "red-bg"],
    ["Pending approvals", pendingApprovalCount, "Awaiting decision", Clock3, "amber-bg"]
  ].map(([label, value, foot, Icon, color]) => (
    <div className="stat-card" key={label}>
      <div className="stat-top">
        <span>{label}</span>
        <div className={`stat-icon ${color}`}>
          <Icon size={19} />
        </div>
      </div>
      <div className="stat-value">{loading ? "..." : value}</div>
      <div className="stat-foot">{foot}</div>
    </div>
  ))}
</section>

              <section className="middle-grid">
                <div className="panel compliance-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Compliance overview</h3>
                      <p>Supplier readiness across your network</p>
                    </div>
                    <button className="more-button">
                      <MoreHorizontal size={20} />
                    </button>
                  </div>

                  <div className="compliance-body">
                    <div
                      className="donut"
                      style={{
                        background: `conic-gradient(#34579d 0 ${compliancePercentage}%, #e9edf5 ${compliancePercentage}% 100%)`
                      }}
                    >
                      <div>
                        <strong>{compliancePercentage}%</strong>
                        <small>Overall score</small>
                      </div>
                    </div>

                    <div className="legend">
                      <div>
                        <i className="dot green-dot" />
                        <span>Compliant</span>
                        <strong>{compliantSuppliers}</strong>
                      </div>
                      <div>
                        <i className="dot amber-dot" />
                        <span>Pending</span>
                        <strong>{pendingSuppliers}</strong>
                      </div>
                      <div>
                        <i className="dot red-dot" />
                        <span>At risk</span>
                        <strong>{atRiskSuppliers}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="panel-note">
                    <CheckCircle2 size={15} />
                    Statistics are based on registered supplier records.
                  </div>
                </div>

                <div className="panel activity-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Needs your attention</h3>
                      <p>Suppliers requiring review</p>
                    </div>
                    <span className="attention-count">
                      {pendingSuppliers + atRiskSuppliers}
                    </span>
                  </div>

                  {records.filter(s =>
                    s.complianceStatus === "Pending" ||
                    s.complianceStatus === "Non-Compliant" ||
                    Number(s.riskScore || 0) >= 70
                  ).slice(0, 3).map(supplier => (
                    <div className="attention-item" key={supplier._id}>
                      <div className="attention-icon amber-bg">
                        <AlertTriangle size={17} />
                      </div>
                      <div>
                        <strong>{supplier.supplierName}</strong>
                        <p>
                          {supplier.category} · {supplier.complianceStatus}
                        </p>
                      </div>
                      <span className={`risk-badge ${getRiskClass(getRiskLevel(supplier))}`}>
                        {getRiskLevel(supplier)} · {supplier.riskScore ?? 0}/100
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel risk-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Supplier risk distribution</h3>
                    <p>Risk levels calculated from supplier assessments</p>
                  </div>
                  <ShieldCheck size={19} color="#71809a" />
                </div>

                <div className="risk-distribution">
                  {riskDistribution.map(item => {
                    const percentage = totalSuppliers
                      ? Math.round(item.count / totalSuppliers * 100)
                      : 0;

                    return (
                      <div className="risk-row" key={item.level}>
                        <div className="risk-row-label">
                          <span className={`risk-badge ${getRiskClass(item.level)}`}>
                            {item.level}
                          </span>
                          <strong>{item.count}</strong>
                        </div>
                        <div className="risk-bar">
                          <i
                            className={getRiskClass(item.level)}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <small>{percentage}%</small>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="panel suppliers-panel">
                <div className="panel-heading supplier-heading">
                  <div>
                    <h3>Supplier directory</h3>
                    <p>Monitor and manage your supplier relationships</p>
                  </div>
                  <button
                    className="outline-button"
                    onClick={() => setActive("Suppliers")}
                  >
                    View all suppliers <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="table-toolbar">
  <div className="search-box">
    <Search size={17} />
    <input
      value={search}
      onChange={e => setSearch(e.target.value)}
      placeholder="Search suppliers..."
    />
  </div>

  <select
    value={approvalFilter}
    onChange={e => setApprovalFilter(e.target.value)}
  >
    <option value="All">All approval statuses</option>
    <option value="Pending">Pending</option>
    <option value="Approved">Approved</option>
    <option value="Rejected">Rejected</option>
  </select>

  <select
    value={riskFilter}
    onChange={e => setRiskFilter(e.target.value)}
  >
    <option value="All">All risk levels</option>
    <option value="Low">Low</option>
    <option value="Medium">Medium</option>
    <option value="High">High</option>
    <option value="Critical">Critical</option>
  </select>

  <button
    className="filter-button"
    onClick={() => {
      setSearch("");
      setApprovalFilter("All");
      setRiskFilter("All");
    }}
  >
    <ClipboardList size={15} /> Clear filters
  </button>
</div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>SUPPLIER</th>
                        <th>CATEGORY</th>
                        <th>RISK SCORE</th>
                        <th>RISK LEVEL</th>
                        <th>COMPLIANCE</th>
                        <th>APPROVAL STATUS</th>
                        <th>LOCATION</th>
                        <th></th>
                      </tr>
                    </thead>

                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan="7" className="empty">
                            Loading suppliers...
                          </td>
                        </tr>
                      ) : filtered.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="empty">
                            No suppliers found. Add your first supplier.
                          </td>
                        </tr>
                      ) : (
                        filtered.map(supplier => (
                          <tr key={supplier._id}>
                            <td>
                              <div className="supplier-name">
                                <div className="supplier-avatar blue">
                                  {getInitials(supplier.supplierName)}
                                </div>
                                <strong>{supplier.supplierName}</strong>
                              </div>
                            </td>

                            <td>{supplier.category}</td>

                            <td>
                              <div className="score">
                                <strong>{supplier.riskScore ?? 0}</strong>
                                <div className="score-track">
                                  <i
                                    className={getRiskClass(getRiskLevel(supplier))}
                                    style={{
                                      width: `${Math.min(Number(supplier.riskScore || 0), 100)}%`
                                    }}
                                  />
                                </div>
                              </div>
                            </td>

                            <td>
                              <span className={`risk-badge ${getRiskClass(getRiskLevel(supplier))}`}>
                                {getRiskLevel(supplier)}
                              </span>
                            </td>

                            <td>
                              <span className={`status ${getStatusClass(supplier.complianceStatus)}`}>
                                {supplier.complianceStatus}
                              </span>
                            </td>
                            
                            <td>
                              <span className={`status ${
                                supplier.approvalStatus === "Approved"
                                  ? "approved"
                                  : supplier.approvalStatus === "Rejected"
                                    ? "action"
                                    : "review"
                              }`}>
                                {supplier.approvalStatus || "Pending"}
                              </span>
                            </td>

                            <td>{supplier.location}</td>

                            <td>
                              <button
                                className="more-button"
                                title="View supplier details"
                                onClick={() => openSupplier(supplier)}
                              >
                                <MoreHorizontal size={18} />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="table-footer">
                  Showing {filtered.length} of {records.length} suppliers
                  <span>Connected to ProofPort database</span>
                </div>
              </section>
            </>
          )}

          <footer>
            © 2026 ProofPort Technologies
            <span>Built for better supplier relationships.</span>
          </footer>
        </div>
      </main>

      {/* UPLOAD SUPPLIER DOCUMENT */}
      {documentModalOpen && (
        <div className="modal-backdrop" onClick={() => setDocumentModalOpen(false)}>
          <form
            className="modal"
            onSubmit={uploadDocument}
            onClick={event => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>Upload supplier document</h2>
                <p>Add a PDF, DOC, or DOCX file to a supplier profile.</p>
              </div>
              <button type="button" onClick={() => setDocumentModalOpen(false)} aria-label="Close">
                <X />
              </button>
            </div>

            {error && (
              <div className="notice error-notice">
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            <label>Supplier</label>
            <select
              required
              value={documentSupplierId}
              onChange={event => setDocumentSupplierId(event.target.value)}
            >
              <option value="">Select a supplier</option>
              {records.map(supplier => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.supplierName}
                </option>
              ))}
            </select>

            <label>Document name</label>
            <input
              required
              value={documentName}
              onChange={event => setDocumentName(event.target.value)}
              placeholder="e.g. GST Certificate"
            />

            <label>Select file</label>
            <input
              required
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={event => setDocumentFile(event.target.files?.[0] || null)}
            />
            <small style={{ color: "#71809a", marginTop: 6 }}>
              Maximum file size: 5 MB. Allowed formats: PDF, DOC, DOCX.
            </small>

            <div className="modal-actions">
              <button
                type="button"
                className="outline-button"
                onClick={() => setDocumentModalOpen(false)}
                disabled={documentUploading}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit" disabled={documentUploading}>
                <UploadCloud size={16} />
                {documentUploading ? "Uploading..." : "Upload document"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD / EDIT SUPPLIER FORM */}
      {showModal && (
        <div className="modal-backdrop" onClick={closeFormModal}>
          <form
            className="modal"
            onSubmit={saveSupplier}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit supplier" : "Add a supplier"}</h2>
                <p>
                  {editingId
                    ? "Update company and compliance information."
                    : "Create a new supplier profile."}
                </p>
              </div>
              <button type="button" onClick={closeFormModal} aria-label="Close">
                <X />
              </button>
            </div>

            {error && (
              <div className="notice error-notice">
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            <label>Supplier / Company name</label>
            <input
              required
              name="supplierName"
              value={form.supplierName}
              onChange={updateField}
            />

            <label>Business email</label>
            <input
              required
              type="email"
              name="email"
              value={form.email}
              onChange={updateField}
            />

            <label>Phone number</label>
            <input
              required
              type="tel"
              name="phone"
              value={form.phone}
              onChange={updateField}
            />

            <label>Business category</label>
            <select name="category" value={form.category} onChange={updateField}>
              <option>Technology</option>
              <option>Manufacturing</option>
              <option>Logistics</option>
              <option>Packaging</option>
              <option>Professional Services</option>
              <option>Office Supplies</option>
            </select>

            <label>Business location</label>
            <input
              required
              name="location"
              value={form.location}
              onChange={updateField}
            />

            <label>Compliance status</label>
            <select
              name="complianceStatus"
              value={form.complianceStatus}
              onChange={updateField}
            >
              <option>Pending</option>
              <option>Compliant</option>
              <option>Non-Compliant</option>
            </select>

            <label>Document status</label>
            <select
              name="documentStatus"
              value={form.documentStatus}
              onChange={updateField}
            >
              <option>Pending</option>
              <option>Verified</option>
              <option>Rejected</option>
            </select>

            <label>Delivery performance (0–100)</label>
            <input
              type="number"
              min="0"
              max="100"
              required
              name="deliveryPerformance"
              value={form.deliveryPerformance}
              onChange={updateField}
            />

            <label>Financial stability</label>
            <select
              name="financialStability"
              value={form.financialStability}
              onChange={updateField}
            >
              <option>Strong</option>
              <option>Moderate</option>
              <option>Weak</option>
            </select>

            <label style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              marginTop: 12
            }}>
              <input
                type="checkbox"
                name="securityCertified"
                checked={form.securityCertified}
                onChange={updateField}
              />
              Security certified
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="outline-button"
                onClick={closeFormModal}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create supplier"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUPPLIER PROFILE */}
      {(selectedSupplier || profileLoading) && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedSupplier(null)}
        >
          <div
            className="modal supplier-profile-modal"
            onClick={e => e.stopPropagation()}
          >
            {profileLoading ? (
              <p>Loading supplier profile...</p>
            ) : selectedSupplier && (
              <>
                <div className="modal-heading">
                  <div>
                    <h2>{selectedSupplier.supplierName}</h2>
                    <p>Supplier intelligence profile</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedSupplier(null)}
                  >
                    <X />
                  </button>
                </div>

                <div className="profile-risk-summary">
                  <span>Risk score</span>
                  <strong>{selectedSupplier.riskScore ?? 0}/100</strong>
                  <span className={`risk-badge ${
                    getRiskClass(getRiskLevel(selectedSupplier))
                  }`}>
                    {getRiskLevel(selectedSupplier)}
                  </span>
                </div>

                <h3>Company information</h3>

                <div className="profile-details-grid">
                  <div>
                    <small>Email</small>
                    <strong>{selectedSupplier.email || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>Phone</small>
                    <strong>{selectedSupplier.phone || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>Category</small>
                    <strong>{selectedSupplier.category || "Not provided"}</strong>
                  </div>
                  <div>
                    <small>Location</small>
                    <strong>{selectedSupplier.location || "Not provided"}</strong>
                  </div>
                </div>

                <h3>Compliance assessment</h3>

                <div className="profile-details-grid">
                  <div>
                    <small>Compliance status</small>
                    <strong>{selectedSupplier.complianceStatus || "Pending"}</strong>
                  </div>
                  <div>
                    <small>Document status</small>
                    <strong>{selectedSupplier.documentStatus || "Not assessed"}</strong>
                  </div>
                  <div>
                    <small>Delivery performance</small>
                    <strong>
                      {selectedSupplier.deliveryPerformance ?? "Not assessed"}
                      {selectedSupplier.deliveryPerformance != null ? "%" : ""}
                    </strong>
                  </div>
                  <div>
                    <small>Financial stability</small>
                    <strong>{selectedSupplier.financialStability || "Not assessed"}</strong>
                  </div>
                  <div>
                    <small>Security certified</small>
                    <strong>{selectedSupplier.securityCertified ? "Yes" : "No"}</strong>
                  </div>
                </div>
                
                <h3>Approval review</h3>

<div className="profile-details-grid">
  <div>
    <small>Approval status</small>
    <strong>{selectedSupplier.approvalStatus || "Pending"}</strong>
  </div>

  <div>
    <small>Reviewed by</small>
    <strong>{selectedSupplier.reviewedBy || "Not reviewed"}</strong>
  </div>

  <div>
    <small>Review date</small>
    <strong>
      {selectedSupplier.reviewedAt
        ? new Date(selectedSupplier.reviewedAt).toLocaleString()
        : "Not reviewed"}
    </strong>
  </div>

  <div>
    <small>Reviewer comments</small>
    <strong>
      {selectedSupplier.approvalComments || "No comments"}
    </strong>
  </div>
</div>
                <h3>Risk factors</h3>

                <ul className="risk-factor-list">
                  {(selectedSupplier.riskAssessment?.riskFactors || []).length
                    ? selectedSupplier.riskAssessment.riskFactors.map(
                        (factor, index) => (
                          <li key={index}>
                            <AlertTriangle size={15} />
                            {factor}
                          </li>
                        )
                      )
                    : <li>No risk factors reported.</li>
                  }
                </ul>

                <div className="modal-actions" style={{ flexWrap: "wrap" }}>
                  <button
                    className="primary-button"
                    onClick={() => openEditModal(selectedSupplier)}
                  >
                    <Pencil size={16} /> Edit supplier
                  </button>

                  <button
                    className="outline-button"
                    style={{
                      color: "#c0392b",
                      borderColor: "#e7b5b0"
                    }}
                    onClick={deleteSupplier}
                    disabled={deleting}
                  >
                    <Trash2 size={16} />
                    {deleting ? "Deleting..." : "Delete supplier"}
                  </button>

                  <button
                    className="outline-button"
                    onClick={() => setSelectedSupplier(null)}
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
