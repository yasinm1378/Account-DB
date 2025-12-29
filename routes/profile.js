/**
 * ============================================================================
 * PROFILE ROUTES - User Profile Management
 * ============================================================================
 * 
 * This file defines the API endpoints for managing user profiles:
 * - GET /api/profile - Retrieve the current user's profile
 * - PUT /api/profile - Update the current user's profile
 * 
 * Both routes are PROTECTED - they require a valid JWT token
 * The authenticateToken middleware verifies the token before these routes run
 * 
 * How protected routes work:
 * 1. Frontend sends request with token in Authorization header
 * 2. authenticateToken middleware checks the token
 * 3. If valid, middleware adds user data to req.user
 * 4. Route handler can then access req.user.userId to know who's making the request
 * 
 * ============================================================================
 */

// ============================================================================
// IMPORTS
// ============================================================================

/**
 * Express Router
 * Used to define routes that will be attached to the main app
 */
const express = require('express');
const router = express.Router();

/**
 * Import the authentication middleware
 * This middleware will verify JWT tokens before allowing access to routes
 */
const { authenticateToken } = require('../middleware/verifyToken');

/**
 * Import database functions for profile operations
 */
const { findUserById, updateUserProfile } = require('../database/db');


// ============================================================================
// GET PROFILE ROUTE
// ============================================================================

/**
 * GET /api/profile
 * 
 * Retrieves the authenticated user's profile data
 * 
 * This is a PROTECTED route - requires valid JWT token
 * 
 * How to call this endpoint:
 * fetch('/api/profile', {
 *   headers: {
 *     'Authorization': 'Bearer <your-jwt-token>'
 *   }
 * })
 * 
 * Successful response (200 OK):
 * {
 *   "user": {
 *     "id": "usr-001",
 *     "email": "john@example.com",
 *     "name": "John Doe",
 *     "phone": "123-456-7890",
 *     "bio": "Developer from NYC",
 *     "location": "New York, NY",
 *     "created_at": "2025-01-15T10:30:00.000Z"
 *   }
 * }
 * 
 * Error responses:
 * - 401: No token or invalid token (handled by middleware)
 * - 404: User not found (shouldn't happen if token is valid)
 * - 500: Server error
 */
router.get('/profile', authenticateToken, (req, res) => {
    /**
     * Notice the middleware chain: authenticateToken runs BEFORE this handler
     * 
     * router.get('/profile', authenticateToken, handlerFunction)
     *                         ↑                  ↑
     *                    Middleware          Route Handler
     *                    (runs first)        (runs if middleware calls next())
     * 
     * The authenticateToken middleware:
     * 1. Checks for valid token
     * 2. If valid, adds user data to req.user
     * 3. Calls next() to continue to this handler
     * 4. If invalid, sends 401 response and doesn't call next()
     */
    
    try {
        // ----------------------------------------------------------------
        // Step 1: Get user ID from the verified token
        // ----------------------------------------------------------------
        
        /**
         * req.user was set by the authenticateToken middleware
         * It contains the decoded JWT payload: { userId, email }
         * 
         * We use userId to look up the full profile from the database
         * The token only contains minimal data (ID, email)
         * The database has the complete profile
         */
        const userId = req.user.userId;
        
        console.log(`Fetching profile for user: ${userId}`);
        
        // ----------------------------------------------------------------
        // Step 2: Fetch user data from database
        // ----------------------------------------------------------------
        
        /**
         * findUserById returns the user object or undefined if not found
         * The database function already excludes the password field
         */
        const user = findUserById(userId);
        
        // ----------------------------------------------------------------
        // Step 3: Handle user not found
        // ----------------------------------------------------------------
        
        /**
         * This shouldn't normally happen if the token is valid
         * But it could occur if:
         * - The user was deleted after the token was issued
         * - There's a database error
         * - The token was somehow created with an invalid user ID
         */
        if (!user) {
            return res.status(404).json({ 
                error: 'User not found',
                message: 'Could not find your profile. Please log in again.'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 4: Send the profile data
        // ----------------------------------------------------------------
        
        /**
         * Return the complete user profile
         * The frontend will use this to display:
         * - User's name and email in the header
         * - Current profile values in the form (phone, bio, location)
         * - Account creation date
         */
        res.status(200).json({
            user: user
        });
        
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ 
            error: 'Server error',
            message: 'Could not retrieve profile. Please try again.'
        });
    }
});


// ============================================================================
// UPDATE PROFILE ROUTE
// ============================================================================

/**
 * PUT /api/profile
 * 
 * Updates the authenticated user's profile with additional information
 * 
 * This is a PROTECTED route - requires valid JWT token
 * 
 * HTTP Method explanation:
 * - POST: Create a new resource
 * - GET: Retrieve a resource
 * - PUT: Update/replace a resource (what we use here)
 * - PATCH: Partially update a resource
 * - DELETE: Remove a resource
 * 
 * Expected request body:
 * {
 *   "phone": "123-456-7890",
 *   "bio": "A short description about myself",
 *   "location": "New York, NY"
 * }
 * 
 * How to call this endpoint:
 * fetch('/api/profile', {
 *   method: 'PUT',
 *   headers: {
 *     'Content-Type': 'application/json',
 *     'Authorization': 'Bearer <your-jwt-token>'
 *   },
 *   body: JSON.stringify({ phone, bio, location })
 * })
 * 
 * Successful response (200 OK):
 * {
 *   "message": "Profile updated successfully",
 *   "user": { ... updated user data ... }
 * }
 * 
 * Error responses:
 * - 400: Missing required fields
 * - 401: No token or invalid token (handled by middleware)
 * - 404: User not found
 * - 500: Server error
 */
router.put('/profile', authenticateToken, (req, res) => {
    try {
        // ----------------------------------------------------------------
        // Step 1: Get user ID from verified token
        // ----------------------------------------------------------------
        const userId = req.user.userId;
        
        // ----------------------------------------------------------------
        // Step 2: Extract profile data from request body
        // ----------------------------------------------------------------
        
        /**
         * Destructure the expected fields from the request body
         * These are the additional profile fields users can fill in
         */
        const { phone, bio, location } = req.body;
        
        // ----------------------------------------------------------------
        // Step 3: Validate input (optional but recommended)
        // ----------------------------------------------------------------
        
        /**
         * Input validation for profile fields
         * We're more lenient here than with signup since these are optional
         * But we still want to prevent obviously bad data
         */
        
        // If phone is provided, do a basic format check
        // This regex allows various phone formats: 123-456-7890, (123) 456-7890, etc.
        if (phone && phone.length > 0) {
            // Remove all non-digit characters to count actual numbers
            const digitsOnly = phone.replace(/\D/g, '');
            if (digitsOnly.length < 7 || digitsOnly.length > 15) {
                return res.status(400).json({
                    error: 'Invalid phone number',
                    message: 'Please enter a valid phone number'
                });
            }
        }
        
        // Limit bio length to prevent abuse
        if (bio && bio.length > 500) {
            return res.status(400).json({
                error: 'Bio too long',
                message: 'Bio must be 500 characters or less'
            });
        }
        
        // Limit location length
        if (location && location.length > 100) {
            return res.status(400).json({
                error: 'Location too long',
                message: 'Location must be 100 characters or less'
            });
        }
        
        // ----------------------------------------------------------------
        // Step 4: Update user profile in database
        // ----------------------------------------------------------------
        
        console.log(`Updating profile for user: ${userId}`);
        
        /**
         * Call the database function to update the user's profile
         * This function:
         * 1. Updates the specified fields in the database
         * 2. Returns the updated user object
         * 3. Throws an error if the user isn't found
         */
        const updatedUser = updateUserProfile(userId, {
            phone: phone || null,      // Convert empty string to null
            bio: bio || null,
            location: location || null
        });
        
        // ----------------------------------------------------------------
        // Step 5: Send success response
        // ----------------------------------------------------------------
        
        /**
         * Return the updated user data
         * The frontend can use this to update the displayed information
         * without making another GET request
         */
        res.status(200).json({
            message: 'Profile updated successfully',
            user: updatedUser
        });
        
    } catch (error) {
        // Handle specific error: user not found
        if (error.message === 'User not found') {
            return res.status(404).json({
                error: 'User not found',
                message: 'Could not find your profile. Please log in again.'
            });
        }
        
        // Handle all other errors
        console.error('Update profile error:', error);
        res.status(500).json({ 
            error: 'Server error',
            message: 'Could not update profile. Please try again.'
        });
    }
});


// ============================================================================
// EXPORT ROUTER
// ============================================================================

/**
 * Export the router to be used in server.js
 * 
 * In server.js: app.use('/api', profileRoutes)
 * This makes our routes available at:
 * - GET /api/profile
 * - PUT /api/profile
 */
module.exports = router;
