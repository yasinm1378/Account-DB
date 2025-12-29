/**
 * ============================================================================
 * DATABASE.JS - Database Setup and Operations
 * ============================================================================
 * 
 * This module handles all database operations for our application.
 * We use sql.js, a pure JavaScript implementation of SQLite.
 * 
 * Why sql.js?
 * - No compilation required (works on any OS without build tools)
 * - Same SQL syntax as regular SQLite
 * - Perfect for learning and small projects
 * 
 * Note: sql.js stores the database in memory and we save it to a file.
 * This means we need to save after each write operation.
 * 
 * ============================================================================
 */

// ============================================================================
// IMPORTS
// ============================================================================

/**
 * sql.js is SQLite compiled to JavaScript/WebAssembly
 * It doesn't require any native compilation or build tools
 */
const initSqlJs = require('sql.js');

/**
 * File system module for reading/writing the database file
 */
const fs = require('fs');

/**
 * Path module for handling file paths
 */
const path = require('path');


// ============================================================================
// DATABASE CONFIGURATION
// ============================================================================

/**
 * Path to the database file
 * The database will be stored as a file in the project root
 */
const DB_PATH = path.join(__dirname, '..', 'users.db');

/**
 * Database instance - will be initialized when the server starts
 */
let db = null;


// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

/**
 * Initialize the database and create tables
 * 
 * This function:
 * 1. Loads the sql.js library
 * 2. Opens existing database or creates new one
 * 3. Creates the users table if it doesn't exist
 * 
 * @returns {Promise} Resolves when database is ready
 */
async function initializeDatabase() {
    try {
        // Initialize sql.js - this loads the SQLite WebAssembly module
        const SQL = await initSqlJs();
        
        // Check if database file already exists
        if (fs.existsSync(DB_PATH)) {
            // Load existing database from file
            const fileBuffer = fs.readFileSync(DB_PATH);
            db = new SQL.Database(fileBuffer);
            console.log('Loaded existing database from file');
        } else {
            // Create new empty database
            db = new SQL.Database();
            console.log('Created new database');
        }
        
        /**
         * Create the users table if it doesn't exist
         * 
         * SQL Table Schema:
         * - id: Our custom user ID (e.g., "usr-123") - PRIMARY KEY
         * - email: User's email address - Must be UNIQUE
         * - password: The HASHED password (never store plain text!)
         * - name: User's display name
         * - phone: Optional phone number (NULL until user adds it)
         * - bio: Optional biography text (NULL until user adds it)
         * - location: Optional location (NULL until user adds it)
         * - created_at: Timestamp when account was created
         */
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                name TEXT NOT NULL,
                phone TEXT DEFAULT NULL,
                bio TEXT DEFAULT NULL,
                location TEXT DEFAULT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `;
        
        // Execute the SQL to create the table
        db.run(createTableSQL);
        
        // Save the database to file
        saveDatabase();
        
        console.log('Database table "users" is ready');
        
    } catch (error) {
        console.error('Database initialization error:', error);
        throw error;
    }
}


// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Save the database to file
 * 
 * sql.js keeps the database in memory, so we need to explicitly
 * save it to disk after making changes
 */
function saveDatabase() {
    try {
        // Export database to a Uint8Array
        const data = db.export();
        // Convert to Buffer and write to file
        const buffer = Buffer.from(data);
        fs.writeFileSync(DB_PATH, buffer);
    } catch (error) {
        console.error('Error saving database:', error);
    }
}


// ============================================================================
// USER ID GENERATION
// ============================================================================

/**
 * Generate a unique user ID in the format "usr-XXX"
 * 
 * @returns {string} A unique user ID like "usr-001"
 */
function generateUserId() {
    // Count existing users
    const result = db.exec('SELECT COUNT(*) as count FROM users');
    
    // Get the count (result is an array of tables, each with columns and values)
    const count = result.length > 0 ? result[0].values[0][0] : 0;
    
    // Calculate next number
    const nextNumber = count + 1;
    
    // Format with leading zeros
    const paddedNumber = String(nextNumber).padStart(3, '0');
    
    return `usr-${paddedNumber}`;
}


// ============================================================================
// CREATE USER - Sign Up Operation
// ============================================================================

/**
 * Create a new user in the database
 * 
 * @param {Object} userData - The user data to store
 * @param {string} userData.email - User's email address
 * @param {string} userData.password - ALREADY HASHED password
 * @param {string} userData.name - User's display name
 * 
 * @returns {Object} The created user object with their new ID
 */
function createUser({ email, password, name }) {
    // Generate unique user ID
    const userId = generateUserId();
    
    // Prepare the INSERT statement
    // Using parameterized query to prevent SQL injection
    const insertSQL = `
        INSERT INTO users (id, email, password, name)
        VALUES (?, ?, ?, ?)
    `;
    
    // Execute the insert
    db.run(insertSQL, [userId, email, password, name]);
    
    // Save changes to file
    saveDatabase();
    
    // Return the new user data (excluding password)
    return {
        id: userId,
        email: email,
        name: name,
        phone: null,
        bio: null,
        location: null
    };
}


// ============================================================================
// FIND USER BY EMAIL - Used for Login
// ============================================================================

/**
 * Find a user by their email address
 * 
 * @param {string} email - The email address to search for
 * @returns {Object|undefined} The user object if found, undefined if not
 */
function findUserByEmail(email) {
    // Prepare SELECT statement
    const stmt = db.prepare(`SELECT * FROM users WHERE email = ?`);
    stmt.bind([email]);
    
    // Check if there's a result
    if (stmt.step()) {
        // Get the row as an object
        const user = stmt.getAsObject();
        stmt.free();
        return user;
    }
    
    stmt.free();
    return undefined;
}


// ============================================================================
// FIND USER BY ID - Used to Get Profile
// ============================================================================

/**
 * Find a user by their user ID
 * 
 * @param {string} userId - The user ID to search for (e.g., "usr-001")
 * @returns {Object|undefined} The user object if found, undefined if not
 */
function findUserById(userId) {
    // Select all columns except password
    const stmt = db.prepare(`
        SELECT id, email, name, phone, bio, location, created_at 
        FROM users 
        WHERE id = ?
    `);
    stmt.bind([userId]);
    
    if (stmt.step()) {
        const user = stmt.getAsObject();
        stmt.free();
        return user;
    }
    
    stmt.free();
    return undefined;
}


// ============================================================================
// UPDATE USER PROFILE - Profile Completion
// ============================================================================

/**
 * Update a user's profile information
 * 
 * @param {string} userId - The user ID to update
 * @param {Object} profileData - The profile fields to update
 * @returns {Object} The updated user object
 */
function updateUserProfile(userId, { phone, bio, location }) {
    // First check if user exists
    const existingUser = findUserById(userId);
    if (!existingUser) {
        throw new Error('User not found');
    }
    
    // Prepare UPDATE statement
    const updateSQL = `
        UPDATE users 
        SET phone = ?, bio = ?, location = ?
        WHERE id = ?
    `;
    
    // Execute update
    db.run(updateSQL, [phone, bio, location, userId]);
    
    // Save changes to file
    saveDatabase();
    
    // Return updated user data
    return findUserById(userId);
}


// ============================================================================
// CHECK IF EMAIL EXISTS
// ============================================================================

/**
 * Check if an email address is already registered
 * 
 * @param {string} email - The email to check
 * @returns {boolean} True if email exists, false if available
 */
function emailExists(email) {
    const stmt = db.prepare(`SELECT COUNT(*) as count FROM users WHERE email = ?`);
    stmt.bind([email]);
    
    if (stmt.step()) {
        const result = stmt.getAsObject();
        stmt.free();
        return result.count > 0;
    }
    
    stmt.free();
    return false;
}


// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
    initializeDatabase,
    createUser,
    findUserByEmail,
    findUserById,
    updateUserProfile,
    emailExists
};
