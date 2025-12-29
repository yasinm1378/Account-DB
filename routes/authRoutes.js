/**
 * ============================================================================
 * AUTH ROUTES - Signup and Login Endpoints
 * ============================================================================
 * 
 * This file defines the API endpoints for user authentication:
 * - POST /api/signup - Create a new user account
 * - POST /api/login  - Authenticate and get access token
 * 
 * These routes handle:
 * 1. Receiving user credentials from the frontend
 * 2. Validating the input data
 * 3. Hashing passwords (signup) or verifying passwords (login)
 * 4. Creating JWT tokens for authenticated sessions
 * 5. Returning appropriate responses to the frontend
 * 
 * ============================================================================
 */

// ============================================================================
// IMPORTS
// ============================================================================

/**
 * Express Router
 * 
 * A Router is like a mini Express application
 * It can have its own routes and middleware
 * We define routes here, then attach this router to the main app in server.js
 */
const express = require('express');
const router = express.Router();

/**
 * bcryptjs - Password Hashing Library (Pure JavaScript)
 * 
 * bcryptjs is a pure JavaScript implementation of bcrypt
 * It works exactly like bcrypt but doesn't require compilation
 * This makes it perfect for Windows users without build tools
 * 
 * How bcrypt works:
 * 1. Takes a plain text password
 * 2. Generates a random "salt" (random data added to the password)
 * 3. Hashes the password + salt multiple times
 * 4. Returns a string containing the salt and hash together
 * 
 * Why we hash passwords:
 * - If the database is compromised, attackers can't see real passwords
 * - Users often reuse passwords, so a breach here could affect other sites
 * - It's an industry standard and often a legal requirement
 */
const bcrypt = require('bcryptjs');

/**
 * jsonwebtoken - JWT Token Library
 * 
 * Used to create and sign JWT tokens after successful authentication
 */
const jwt = require('jsonwebtoken');

/**
 * Import database functions
 * These handle the actual database operations
 */
const { createUser, findUserByEmail, emailExists } = require('../database/db');

/**
 * Import the JWT secret key
 * This must be the same key used in the verifyToken middleware
 */
const { JWT_SECRET } = require('../middleware/verifyToken');


// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * bcrypt salt rounds
 * 
 * Salt rounds determine how many times the hashing algorithm runs
 * Higher number = more secure but slower
 * 
 * 10 is a good balance for most applications:
 * - 10 rounds ≈ 100ms per hash on a modern CPU
 * - 12 rounds ≈ 300ms per hash
 * 
 * This makes brute-force attacks impractical
 */
const SALT_ROUNDS = 10;

/**
 * JWT token expiration time
 * 
 * After this time, the token becomes invalid and the user must log in again
 * Format: '24h' = 24 hours, '7d' = 7 days, '1m' = 1 minute
 */
const TOKEN_EXPIRATION = '24h';


// ============================================================================
// SIGNUP ROUTE
// ============================================================================

/**
 * POST /api/signup
 * 
 * Creates a new user account
 * 
 * Expected request body:
 * {
 *   "name": "John Doe",
 *   "email": "john@example.com",
 *   "password": "secretpassword"
 * }
 * 
 * Successful response (201 Created):
 * {
 *   "message": "User created successfully",
 *   "user": { "id": "usr-001", "email": "...", "name": "..." },
 *   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 * }
 * 
 * Error responses:
 * - 400: Missing required fields or email already exists
 * - 500: Server error
 */
router.post('/signup', async (req, res) => {
    /**
     * async/await explanation:
     * 
     * bcrypt operations are asynchronous (they take time)
     * Using async/await makes the code cleaner than callbacks
     * 
     * The 'await' keyword pauses execution until the promise resolves
     */
    
    try {
        // ----------------------------------------------------------------
        // Step 1: Extract data from request body
        // ----------------------------------------------------------------
        
        /**
         * Destructuring assignment
         * 
         * This extracts name, email, and password from req.body
         * Equivalent to:
         *   const name = req.body.name;
         *   const email = req.body.email;
         *   const password = req.body.password;
         */
        const { name, email, password } = req.body;
        
        // ----------------------------------------------------------------
        // Step 2: Validate required fields
        // ----------------------------------------------------------------
        
        /**
         * Input validation is crucial for:
         * 1. Data integrity - ensure we have all required data
         * 2. Security - prevent malformed requests
         * 3. User experience - provide helpful error messages
         */
        
        // Check if all required fields are provided
        if (!name || !email || !password) {
            // Return 400 Bad Request with details about what's missing
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Please provide name, email, and password'
            });
        }
        
        // Validate email format using a regular expression
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                error: 'Invalid email',
                message: 'Please provide a valid email address'
            });
        }
        
        // Validate password length (minimum 6 characters)
        if (password.length < 6) {
            return res.status(400).json({ 
                error: 'Password too short',
                message: 'Password must be at least 6 characters long'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 3: Check if email already exists
        // ----------------------------------------------------------------
        
        /**
         * We check this before hashing the password to save time
         * Hashing is computationally expensive, so we avoid it if possible
         */
        if (emailExists(email)) {
            return res.status(400).json({ 
                error: 'Email already registered',
                message: 'An account with this email already exists. Please log in instead.'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 4: Hash the password
        // ----------------------------------------------------------------
        
        /**
         * bcrypt.hash(password, saltRounds)
         * 
         * This:
         * 1. Generates a random salt
         * 2. Combines password + salt
         * 3. Runs the hashing algorithm SALT_ROUNDS times
         * 4. Returns a string like: "$2b$10$N9qo8uLOickgx2ZMRZoMy..."
         * 
         * The returned string contains both the salt and the hash,
         * so we can verify passwords later without storing the salt separately
         * 
         * NEVER store the plain password in the database!
         */
        console.log('Hashing password for new user...');
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        
        // ----------------------------------------------------------------
        // Step 5: Create user in database
        // ----------------------------------------------------------------
        
        /**
         * Call our database function to insert the new user
         * This generates the user ID (usr-XXX) and stores all the data
         */
        const newUser = createUser({
            name: name,
            email: email,
            password: hashedPassword  // Store the HASHED password, not plain text
        });
        
        console.log(`New user created with ID: ${newUser.id}`);
        
        // ----------------------------------------------------------------
        // Step 6: Create JWT token
        // ----------------------------------------------------------------
        
        /**
         * jwt.sign(payload, secretKey, options)
         * 
         * Creates a signed JWT token containing the payload data
         * 
         * The payload typically includes:
         * - User ID (to identify who the token belongs to)
         * - Any other non-sensitive data needed for authentication
         * 
         * NEVER include sensitive data like passwords in the token!
         * The payload is encoded (Base64) but NOT encrypted
         * Anyone can decode and read the payload
         */
        const token = jwt.sign(
            { 
                userId: newUser.id,    // Primary identifier
                email: newUser.email   // Useful for display purposes
            },
            JWT_SECRET,                // The secret key for signing
            { expiresIn: TOKEN_EXPIRATION }  // Token validity period
        );
        
        // ----------------------------------------------------------------
        // Step 7: Send success response
        // ----------------------------------------------------------------
        
        /**
         * Return 201 Created status with the user data and token
         * 
         * 201 is the appropriate status code for "resource created"
         * We include the token so the frontend can immediately log the user in
         */
        res.status(201).json({
            message: 'User created successfully',
            user: {
                id: newUser.id,
                email: newUser.email,
                name: newUser.name
            },
            token: token  // Frontend will store this for future requests
        });
        
    } catch (error) {
        // ----------------------------------------------------------------
        // Error Handling
        // ----------------------------------------------------------------
        
        /**
         * Catch any unexpected errors
         * Log the full error for debugging but send a generic message to client
         * 
         * Why generic message?
         * - Security: Don't expose internal details to potential attackers
         * - Consistency: Provide uniform error responses
         */
        console.error('Signup error:', error);
        res.status(500).json({ 
            error: 'Server error',
            message: 'An error occurred during signup. Please try again.'
        });
    }
});


// ============================================================================
// LOGIN ROUTE
// ============================================================================

/**
 * POST /api/login
 * 
 * Authenticates a user and returns a JWT token
 * 
 * Expected request body:
 * {
 *   "email": "john@example.com",
 *   "password": "secretpassword"
 * }
 * 
 * Successful response (200 OK):
 * {
 *   "message": "Login successful",
 *   "user": { "id": "usr-001", "email": "...", "name": "..." },
 *   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 * }
 * 
 * Error responses:
 * - 400: Missing required fields
 * - 401: Invalid credentials
 * - 500: Server error
 */
router.post('/login', async (req, res) => {
    try {
        // ----------------------------------------------------------------
        // Step 1: Extract credentials from request body
        // ----------------------------------------------------------------
        const { email, password } = req.body;
        
        // ----------------------------------------------------------------
        // Step 2: Validate required fields
        // ----------------------------------------------------------------
        if (!email || !password) {
            return res.status(400).json({ 
                error: 'Missing credentials',
                message: 'Please provide email and password'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 3: Find user by email
        // ----------------------------------------------------------------
        
        /**
         * Look up the user in the database by their email
         * If no user is found, findUserByEmail returns undefined
         */
        const user = findUserByEmail(email);
        
        /**
         * Security note: Use the same error message for "user not found"
         * and "wrong password" cases
         * 
         * This prevents attackers from discovering which emails are registered
         * (a technique called "user enumeration")
         */
        if (!user) {
            return res.status(401).json({ 
                error: 'Invalid credentials',
                message: 'Invalid email or password'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 4: Verify password
        // ----------------------------------------------------------------
        
        /**
         * bcrypt.compare(plainPassword, hashedPassword)
         * 
         * This:
         * 1. Extracts the salt from the stored hash
         * 2. Hashes the provided password with that salt
         * 3. Compares the result with the stored hash
         * 4. Returns true if they match, false otherwise
         * 
         * We compare hashes, never plain text passwords
         */
        console.log('Verifying password...');
        const passwordMatch = await bcrypt.compare(password, user.password);
        
        // If passwords don't match, return error
        if (!passwordMatch) {
            return res.status(401).json({ 
                error: 'Invalid credentials',
                message: 'Invalid email or password'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 5: Create JWT token
        // ----------------------------------------------------------------
        
        /**
         * User is authenticated! Create a token for their session
         * This token will be sent with future requests to prove identity
         */
        const token = jwt.sign(
            { 
                userId: user.id,
                email: user.email 
            },
            JWT_SECRET,
            { expiresIn: TOKEN_EXPIRATION }
        );
        
        console.log(`User ${user.id} logged in successfully`);
        
        // ----------------------------------------------------------------
        // Step 6: Send success response
        // ----------------------------------------------------------------
        
        /**
         * Return user data (excluding sensitive info) and the token
         * The frontend stores the token and uses it for future requests
         */
        res.status(200).json({
            message: 'Login successful',
            user: {
                id: user.id,
                email: user.email,
                name: user.name
            },
            token: token
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            error: 'Server error',
            message: 'An error occurred during login. Please try again.'
        });
    }
});


// ============================================================================
// EXPORT ROUTER
// ============================================================================

/**
 * Export the router so it can be used in server.js
 * 
 * In server.js: app.use('/api', authRoutes)
 * This makes our routes available at:
 * - POST /api/signup
 * - POST /api/login
 */
module.exports = router;
