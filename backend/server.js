
// ==========================================
// PROOFPORT - BACKEND SERVER
// ==========================================

// DNS configuration for MongoDB Atlas
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Import dependencies
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// Import supplier routes
const supplierRoutes = require("./routes/supplierRoutes");
const documentRoutes = require("./routes/documentRoutes");

// Initialize Express
const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json());

// ==========================================
// API ROUTES
// ==========================================

// Welcome route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to ProofPort API",
    status: "Server is running"
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    database:
      mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected"
  });
});

// Supplier routes
app.use("/api/suppliers", supplierRoutes);
app.use("/api/documents", documentRoutes);

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5000;

// ==========================================
// DATABASE CONNECTION AND SERVER START
// ==========================================

async function startServer() {
  try {
    // Check MongoDB configuration
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from the .env file.");
    }

    console.log("Connecting to MongoDB...");

    // Connect to MongoDB Atlas
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");

    // Start Express server
    app.listen(PORT, () => {
      console.log("----------------------------------");
      console.log("       PROOFPORT API SERVER");
      console.log("----------------------------------");
      console.log(`Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log(`Suppliers: http://localhost:${PORT}/api/suppliers`);
      console.log("----------------------------------");
    });

  } catch (error) {
    console.error("SERVER STARTUP FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  }
}

// Start application
startServer();
