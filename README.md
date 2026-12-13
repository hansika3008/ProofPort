# ProofPort – Supplier Intelligence & Risk Management Platform

ProofPort is a full-stack supplier management platform designed to help organizations manage supplier information, monitor compliance, evaluate supplier risks, review registrations, and maintain transparent audit records.

## Key Features

- **Supplier Management:** Register, view, update, search, and manage supplier profiles.
- **Supplier Risk Assessment:** Calculate supplier risk scores and classify suppliers into Low, Medium, High, and Critical risk levels.
- **Compliance Monitoring:** Track supplier compliance and document verification status.
- **Document Management:** Upload, verify, reject, and download supplier documents.
- **Approval Workflow:** Review supplier registrations and approve or reject them with reviewer comments.
- **Audit History:** Record supplier activities, document updates, and approval decisions.
- **Dashboard Analytics:** View supplier statistics, compliance information, pending reviews, and risk indicators.
- **Supplier Filters:** Filter suppliers by approval status and risk level.
- **Workspace Settings:** View workspace information and system statistics.

## Technology Stack

**Frontend**
- React.js
- Vite
- JavaScript
- CSS
- Lucide React

**Backend**
- Node.js
- Express.js
- REST APIs

**Database**
- MongoDB Atlas
- Mongoose

**Tools**
- Visual Studio Code
- Git
- GitHub
- Postman / PowerShell for API testing

## Project Architecture

```text
ProofPort/
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
└── backend/
    ├── middleware/
    │   └── upload.js
    ├── models/
    │   ├── Supplier.js
    │   ├── Document.js
    │   └── AuditLog.js
    ├── routes/
    │   ├── supplierRoutes.js
    │   └── documentRoutes.js
    ├── uploads/
    ├── server.js
    └── .env
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd ProofPort
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Install backend dependencies

Open another terminal:

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=YOUR_MONGODB_ATLAS_CONNECTION_STRING
```

Never upload your actual database credentials to GitHub.

### 5. Start the backend

```bash
cd backend
npm run dev
```

### 6. Start the frontend

In another terminal:

```bash
cd frontend
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

## Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/suppliers` | Retrieve suppliers |
| POST | `/api/suppliers` | Register supplier |
| GET | `/api/suppliers/:id` | Retrieve supplier details |
| PUT | `/api/suppliers/:id` | Update supplier |
| DELETE | `/api/suppliers/:id` | Delete supplier |
| GET | `/api/suppliers/approvals/pending` | View pending approvals |
| PATCH | `/api/suppliers/:id/approval` | Approve or reject supplier |
| GET | `/api/documents` | Retrieve documents |
| POST | `/api/documents` | Upload document |

## Risk Assessment

ProofPort evaluates supplier risk using factors such as:

- Compliance status
- Document status
- Delivery performance
- Financial stability
- Security certification

The platform calculates a risk score and assigns a risk category to help administrators identify suppliers requiring attention.

## Future Enhancements

- Secure administrator authentication and role-based access control
- Automated compliance reminders
- Advanced supplier analytics and reporting
- Email notifications for approval decisions
- Exportable supplier reports

## Project Purpose

ProofPort demonstrates full-stack application development, REST API integration, database management, supplier risk assessment, document handling, and workflow automation concepts.

**Developed as a full-stack project using React, Node.js, Express.js, and MongoDB.**

## System Architecture

ProofPort follows a client-server architecture. The React frontend communicates with the Node.js and Express backend through REST APIs. MongoDB Atlas stores application data, while uploaded supplier documents are stored in the backend upload directory.

```mermaid
flowchart TD
    A[Administrator] --> B[React + Vite Frontend]
    B --> C[Express REST API]
    C --> D[Supplier Management]
    C --> E[Approval Workflow]
    C --> F[Document Management]
    C --> G[Audit History]
    D --> H[(MongoDB Atlas)]
    E --> H
    F --> H
    G --> H
    F --> I[Backend Upload Storage]
```

### Main Components

- **Frontend:** Displays the supplier dashboard, forms, analytics and management pages.
- **Backend:** Handles API requests, business logic, supplier risk calculations and approval workflows.
- **MongoDB Atlas:** Stores supplier information, document metadata and audit records.
- **Upload Storage:** Stores uploaded supplier files.
- **Audit Logging:** Maintains records of important supplier and document activities.