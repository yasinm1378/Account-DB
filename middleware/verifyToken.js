/**
 * ============================================================================
 * AUTH MIDDLEWARE - Token Verification
 * ============================================================================
 * 
 * This middleware protects routes that require authentication.
 * It checks if the incoming request has a valid JWT token.
 * 
 * What is Middleware?
 * -------------------
 * Middleware is a function that sits between the request and the response.
 * It can:
 * - Modify the request object
 * - Modify the response object
 * - End the request-response cycle
 * - Call the next middleware in the stack
 * 
 * How This Middleware Works:
 * --------------------------
 * 1. Extract the token from the Authorization header
 * 2. Verify the token using the secret key
 * 3. If valid, attach the user data to the request and continue
 * 4. If invalid, send a 401 Unauthorized response
 * 
 * Request Flow:
 * Browser → Server → [Auth Middleware] → Route Handler → Response
 *                          ↓
 *                    If token invalid
 *                          ↓
 *                    401 Unauthorized
 * 
 * ============================================================================
 */

// ============================================================================
// IMPORTS
// ============================================================================

/**
 * jsonwebtoken library for creating and verifying JWT tokens
 * 
 * JWT (JSON Web Token) is an industry standard for securely transmitting
 * information between parties as a JSON object
 * 
 * Structure of a JWT: header.payload.signature
 * - Header: Contains the type (JWT) and the signing algorithm
 * - Payload: Contains the claims (user data, expiration, etc.)
 * - Signature: Ensures the token hasn't been tampered with
 */
const jwt = require('jsonwebtoken');


// ============================================================================
// SECRET KEY CONFIGURATION
// ============================================================================

/**
 * JWT Secret Key
 * 
 * This is the secret key used to sign and verify JWT tokens.
 * The same key must be used for both creating and verifying tokens.
 * 
 * IMPORTANT SECURITY NOTES:
 * 1. In production, this should be a long, random string
 * 2. It should be stored in environment variables, not in code
 * 3. If this key is compromised, attackers can forge tokens
 * 4. Changing this key invalidates ALL existing tokens
 * 
 * For this learning project, we use a simple string.
 * In production, you would use: process.env.JWT_SECRET
 */
const JWT_SECRET = 'your-super-secret-key-change-in-production';


// ============================================================================
// AUTHENTICATE TOKEN MIDDLEWARE
// ============================================================================

/**
 * Middleware function to authenticate JWT tokens
 * 
 * This function is applied to routes that require the user to be logged in.
 * It extracts and verifies the JWT token from the request headers.
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Function to call the next middleware
 * 
 * How to use this middleware:
 * router.get('/protected-route', authenticateToken, (req, res) => { ... });
 */
function authenticateToken(req, res, next) {
    /**
     * Step 1: Get the Authorization header
     * 
     * The frontend should send the token in the Authorization header
     * Format: "Authorization: Bearer <token>"
     * 
     * Example: "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI..."
     */
    const authHeader = req.headers['authorization'];
    
    /**
     * Step 2: Extract the token from the header
     * 
     * The header format is "Bearer <token>"
     * We split by space and take the second part (index 1)
     * 
     * If authHeader is "Bearer abc123", then:
     * authHeader.split(' ') = ['Bearer', 'abc123']
     * authHeader.split(' ')[1] = 'abc123'
     * 
     * The && ensures we only split if authHeader exists
     */
    const token = authHeader && authHeader.split(' ')[1];
    
    /**
     * Step 3: Check if token exists
     * 
     * If no token was provided, the user is not authenticated
     * We return 401 Unauthorized status
     * 
     * 401 = "You need to authenticate to access this resource"
     */
    if (!token) {
        return res.status(401).json({ 
            error: 'Access denied',
            message: 'No token provided. Please log in.'
        });
    }
    
    /**
     * Step 4: Verify the token
     * 
     * jwt.verify() checks:
     * 1. The token was signed with our secret key
     * 2. The token hasn't been tampered with
     * 3. The token hasn't expired
     * 
     * If verification succeeds, it returns the decoded payload
     * If it fails, it throws an error
     */
    try {
        // Verify the token and decode its payload
        const decoded = jwt.verify(token, JWT_SECRET);
        
        /**
         * Step 5: Attach user data to the request
         * 
         * The decoded payload contains the data we stored when creating the token
         * (user ID, email, etc.)
         * 
         * By attaching it to req.user, the route handler can access it
         * This is a common pattern in Express middleware
         */
        req.user = decoded;
        
        /**
         * Step 6: Call next() to continue to the route handler
         * 
         * next() passes control to the next middleware or route handler
         * Without calling next(), the request would hang
         */
        next();
        
    } catch (error) {
        /**
         * Handle token verification errors
         * 
         * Common errors:
         * - TokenExpiredError: Token has passed its expiration time
         * - JsonWebTokenError: Token is malformed or invalid signature
         * - NotBeforeError: Token not active yet (rarely used)
         */
        
        // Check if the token has expired
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                error: 'Token expired',
                message: 'Your session has expired. Please log in again.'
            });
        }
        
        // For all other errors, return a generic invalid token message
        // We don't expose specific error details for security
        return res.status(403).json({ 
            error: 'Invalid token',
            message: 'Your token is invalid. Please log in again.'
        });
    }
}


// ============================================================================
// EXPORTS
// ============================================================================

/**
 * Export the middleware function and JWT_SECRET
 * 
 * JWT_SECRET is also exported because the auth routes need it
 * to create new tokens with the same secret
 */
module.exports = {
    authenticateToken,
    JWT_SECRET
};
