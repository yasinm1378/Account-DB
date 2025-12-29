// Import requires
const express = require("express");
const path = require("path");
const cors = require("cors");

// route handlers
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profile");

// Database
const { initializeDatabase } = require("./database/db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", authRoutes);
app.use("/api", profileRoutes);
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.use((req, res, next) => {
  res.status(404).json({
    error: "Not Found",
    message: `The requested URL ${req.originalUrl} was not found on this server`,
  });
});
app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(500).json({
    error: "Inrernal Server Error",
    message: "Something went wrong on the server",
  });
});

async function startServer() {
  try {
    await initializeDatabase();
    console.log("✓ Database initialized successfully");
    app.listen(PORT, () => {
      console.log("============================================");
      console.log("🚀 Server is running!");
      console.log(`📍 Local: http://localhost:${PORT}`);
      console.log("============================================");
      console.log("Available routes:");
      console.log(`  GET  http://localhost:${PORT}/          → Login page`);
      console.log(`  GET  http://localhost:${PORT}/signup.html → Signup page`);
      console.log(`  GET  http://localhost:${PORT}/dashboard.html → Dashboard`);
      console.log("  POST /api/signup   → Create new account");
      console.log("  POST /api/login    → Login to account");
      console.log("  GET  /api/profile  → Get user profile (protected)");
      console.log("  PUT  /api/profile  → Update profile (protected)");
      console.log("============================================");
    });
  } catch (error) {
    console.log("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
