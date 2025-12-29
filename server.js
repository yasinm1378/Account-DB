/**
 * ============================================================================
 * SERVER.JS - Main Entry Point
 * ============================================================================
 *
 * This is the starting point of our backend application.
 * When you run "npm start", Node.js executes this file.
 *
 * This file is responsible for:
 * 1. Creating the Express application
 * 2. Setting up middleware (functions that process every request)
 * 3. Connecting our route handlers
 * 4. Starting the server to listen for incoming requests
 *
 * ============================================================================
 */

// ============================================================================
// IMPORTS - Loading the libraries and modules we need
// ============================================================================

/**
 * Express is a web framework for Node.js
 * It makes it easy to:
 * - Handle HTTP requests (GET, POST, PUT, DELETE)
 * - Define routes (URLs that our server responds to)
 * - Send responses back to the client
 */
const express = require("express");

/**
 * Path is a built-in Node.js module
 * It helps us work with file and directory paths
 * We use it to tell Express where our frontend files are located
 */
const path = require("path");

/**
 * CORS (Cross-Origin Resource Sharing) middleware
 * In development, your frontend might run on a different port than your backend
 * CORS allows the frontend to make requests to the backend
 * Without this, browsers would block the requests for security reasons
 */
const cors = require("cors");

/**
 * Import our route handlers
 * These are separate files that handle specific groups of endpoints
 * - authRoutes: handles /api/signup and /api/login
 * - profileRoutes: handles /api/profile (get and update)
 */
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profile");

/**
 * Import database initialization function
 * This ensures our database and tables exist before we start handling requests
 */
const { initializeDatabase } = require("./database/db");

// ============================================================================
// APPLICATION SETUP - Creating and configuring the Express app
// ============================================================================

/**
 * Create an Express application instance
 * This 'app' object is the heart of our server
 * We'll attach middleware and routes to it
 */
const app = express();

/**
 * Define the port our server will listen on
 * process.env.PORT allows deployment platforms (like Heroku) to set the port
 * If no environment variable is set, we default to 3000
 */
const PORT = process.env.PORT || 3000;

// ============================================================================
// MIDDLEWARE SETUP - Functions that process every incoming request
// ============================================================================

/**
 * Middleware functions run in the order they're defined
 * Each request passes through these functions before reaching the route handlers
 *
 * Think of middleware like a series of checkpoints:
 * Request → CORS check → Parse JSON → Serve static files → Route handler → Response
 */

/**
 * CORS Middleware
 * Allows requests from any origin (any website/port)
 * In production, you'd want to restrict this to specific domains
 */
app.use(cors());

/**
 * JSON Parser Middleware
 * When the frontend sends data as JSON (which is most common),
 * this middleware automatically parses it and makes it available as req.body
 *
 * Without this, req.body would be undefined when receiving JSON data
 *
 * Example: If frontend sends {"email": "test@test.com", "password": "123"}
 * This middleware parses it so we can access req.body.email and req.body.password
 */
app.use(express.json());

/**
 * URL-Encoded Parser Middleware
 * Handles form data sent with Content-Type: application/x-www-form-urlencoded
 * The 'extended: true' option allows for rich objects and arrays to be encoded
 *
 * This is used when forms are submitted traditionally (not via JavaScript fetch)
 */
app.use(express.urlencoded({ extended: true }));

/**
 * Static Files Middleware
 * Serves files from the 'public' directory
 *
 * When a browser requests '/index.html', Express looks for 'public/index.html'
 * When a browser requests '/css/styles.css', Express looks for 'public/css/styles.css'
 *
 * This is how we serve our HTML, CSS, and JavaScript files to the browser
 */
app.use(express.static(path.join(__dirname, "public")));

// ============================================================================
// ROUTE SETUP - Connecting URL paths to their handlers
// ============================================================================

/**
 * Mount the authentication routes at /api
 * This means:
 * - POST /api/signup → handled by authRoutes
 * - POST /api/login → handled by authRoutes
 *
 * The '/api' prefix is a common convention to distinguish API endpoints
 * from regular page routes
 */
app.use("/api", authRoutes);

/**
 * Mount the profile routes at /api
 * This means:
 * - GET /api/profile → handled by profileRoutes
 * - PUT /api/profile → handled by profileRoutes
 */
app.use("/api", profileRoutes);

// ============================================================================
// ROOT ROUTE - Default page when visiting the site
// ============================================================================

/**
 * Handle requests to the root URL (http://localhost:3000/)
 * We send the index.html file, which is our login page
 *
 * app.get() handles HTTP GET requests
 * The first argument '/' is the URL path
 * The second argument is a callback function that handles the request
 *
 * req = the incoming request object (contains info about the request)
 * res = the response object (used to send data back to the client)
 */
app.get("/", (req, res) => {
  // sendFile sends a file as the response
  // path.join creates the correct path regardless of operating system
  // __dirname is a Node.js variable containing the directory of this file
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ============================================================================
// ERROR HANDLING - Catching and responding to errors
// ============================================================================

/**
 * 404 Handler - Route Not Found
 * This middleware runs if no other route matched the request
 * It catches requests to URLs that don't exist
 *
 * The order matters! This must come after all other routes
 */
app.use((req, res, next) => {
  // Set the status code to 404 (Not Found)
  // Send a JSON response with an error message
  res.status(404).json({
    error: "Not Found",
    message: `The requested URL ${req.originalUrl} was not found on this server`,
  });
});

/**
 * Global Error Handler
 * This catches any errors that occur in our route handlers
 *
 * When an error is thrown or passed to next(error), this handler catches it
 * Having a centralized error handler ensures consistent error responses
 *
 * The 4 parameters (err, req, res, next) tell Express this is an error handler
 */
app.use((err, req, res, next) => {
  // Log the error stack trace to the console for debugging
  // In production, you'd want to log this to a file or monitoring service
  console.error("Error:", err.stack);

  // Send a generic error response
  // We don't expose the actual error message to clients for security
  res.status(500).json({
    error: "Internal Server Error",
    message: "Something went wrong on the server",
  });
});

// ============================================================================
// SERVER STARTUP - Initialize database and start listening for requests
// ============================================================================

/**
 * Start the server
 *
 * We first initialize the database to ensure tables exist,
 * then start the Express server to listen for incoming connections
 *
 * app.listen() starts the HTTP server
 * - First argument: port number to listen on
 * - Second argument: callback function that runs once server is ready
 */
async function startServer() {
  try {
    // Initialize the database (creates tables if they don't exist)
    // We await this to ensure the database is ready before accepting requests
    await initializeDatabase();
    console.log("✓ Database initialized successfully");

    // Start listening for HTTP requests
    app.listen(PORT, () => {
      // This callback runs once the server is successfully started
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
    // If anything goes wrong during startup, log the error and exit
    console.error("Failed to start server:", error);
    process.exit(1); // Exit with error code 1
  }
}

// Call the startup function to begin
startServer();
