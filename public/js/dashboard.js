/**
 * ============================================================================
 * DASHBOARD.JS - Dashboard Page JavaScript
 * ============================================================================
 * 
 * This script handles the protected dashboard functionality:
 * 1. Check authentication (redirect if not logged in)
 * 2. Fetch and display user profile
 * 3. Handle profile update form
 * 4. Handle logout
 * 
 * This is a PROTECTED page - all functionality requires a valid token
 * 
 * ============================================================================
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * API base URL
 */
const API_BASE_URL = '';

/**
 * localStorage key for the JWT token
 */
const TOKEN_KEY = 'authToken';


// ============================================================================
// DOM ELEMENTS
// ============================================================================

/**
 * Get references to DOM elements
 */

// Loading overlay - shown while checking auth and loading data
const loadingOverlay = document.getElementById('loadingOverlay');

// Header elements
const userAvatar = document.getElementById('userAvatar');
const userGreeting = document.getElementById('userGreeting');
const logoutBtn = document.getElementById('logoutBtn');

// Welcome section elements
const welcomeName = document.getElementById('welcomeName');
const userIdElement = document.getElementById('userId');
const memberSince = document.getElementById('memberSince');

// Profile display elements
const profileEmail = document.getElementById('profileEmail');
const profileName = document.getElementById('profileName');
const profilePhone = document.getElementById('profilePhone');
const profileBio = document.getElementById('profileBio');
const profileLocation = document.getElementById('profileLocation');

// Profile form elements
const profileForm = document.getElementById('profileForm');
const phoneInput = document.getElementById('phone');
const bioInput = document.getElementById('bio');
const locationInput = document.getElementById('location');

// Message container
const messageDiv = document.getElementById('message');


// ============================================================================
// AUTHENTICATION CHECK
// ============================================================================

/**
 * Get the stored authentication token
 * 
 * @returns {string|null} The token if it exists, null otherwise
 */
function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

/**
 * Check if user is authenticated
 * 
 * This runs immediately when the page loads
 * If no token is found, redirect to login page
 */
function checkAuth() {
    const token = getToken();
    
    if (!token) {
        /**
         * No token found - user is not logged in
         * Redirect to login page
         */
        console.log('❌ No token found, redirecting to login...');
        window.location.href = '/index.html';
        return false;
    }
    
    return true;
}

// Check authentication immediately
if (!checkAuth()) {
    // Stop script execution if not authenticated
    // The redirect will happen, no need to continue
    throw new Error('Not authenticated');
}


// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Fetch the user's profile from the server
 * 
 * This demonstrates an AUTHENTICATED request:
 * - The token is included in the Authorization header
 * - The server verifies the token before returning data
 * 
 * @returns {Object|null} User profile data or null if failed
 */
async function fetchProfile() {
    try {
        /**
         * Make authenticated GET request to /api/profile
         * 
         * Key concept: The Authorization header
         * Format: "Bearer <token>"
         * 
         * The server's auth middleware:
         * 1. Extracts the token from this header
         * 2. Verifies it's valid and not expired
         * 3. Extracts the user ID from the token
         * 4. Returns data for that specific user
         */
        const response = await fetch(`${API_BASE_URL}/api/profile`, {
            method: 'GET',
            headers: {
                /**
                 * Authorization header with Bearer token
                 * This is the standard format for JWT authentication
                 * 
                 * Bearer scheme indicates the type of authentication
                 * The token follows after a space
                 */
                'Authorization': `Bearer ${getToken()}`
            }
        });
        
        // Parse the JSON response
        const data = await response.json();
        
        // Check if request was successful
        if (response.ok) {
            console.log('✅ Profile loaded successfully');
            console.log('📋 User data:', data.user);
            return data.user;
        } else {
            /**
             * Handle authentication errors
             * 
             * If token is invalid or expired, we get 401 or 403
             * In this case, clear the token and redirect to login
             */
            if (response.status === 401 || response.status === 403) {
                console.log('🔐 Token invalid or expired, redirecting to login...');
                handleLogout();
            }
            return null;
        }
        
    } catch (error) {
        console.error('Failed to fetch profile:', error);
        return null;
    }
}

/**
 * Update the user's profile
 * 
 * Sends a PUT request with the new profile data
 * 
 * @param {Object} profileData - The profile fields to update
 * @returns {Object|null} Updated user data or null if failed
 */
async function updateProfile(profileData) {
    try {
        /**
         * Make authenticated PUT request to /api/profile
         * 
         * PUT is used for updating existing resources
         * The body contains the new data
         */
        const response = await fetch(`${API_BASE_URL}/api/profile`, {
            method: 'PUT',  // Using PUT for update
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`
            },
            /**
             * Request body
             * Contains the profile fields to update
             */
            body: JSON.stringify(profileData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ Profile updated successfully');
            return data.user;
        } else {
            // Handle authentication errors
            if (response.status === 401 || response.status === 403) {
                handleLogout();
                return null;
            }
            
            // Return the error message for display
            throw new Error(data.message || 'Failed to update profile');
        }
        
    } catch (error) {
        console.error('Failed to update profile:', error);
        throw error;
    }
}


// ============================================================================
// UI UPDATE FUNCTIONS
// ============================================================================

/**
 * Update the UI with user data
 * 
 * Populates all the display elements with the user's information
 * 
 * @param {Object} user - The user data object
 */
function updateUI(user) {
    /**
     * Update header section
     */
    
    // Show user's initial in avatar
    // charAt(0) gets the first character
    // toUpperCase() converts to uppercase
    const initial = user.name ? user.name.charAt(0).toUpperCase() : '?';
    userAvatar.textContent = initial;
    
    // Show greeting with user's name
    userGreeting.textContent = `Hi, ${user.name}`;
    
    /**
     * Update welcome section
     */
    
    // User's name
    welcomeName.textContent = user.name;
    
    // User ID (the usr-XXX format we generate)
    userIdElement.textContent = user.id;
    
    // Format and display the join date
    // created_at is an ISO date string from the database
    if (user.created_at) {
        const date = new Date(user.created_at);
        /**
         * toLocaleDateString() formats the date according to locale
         * Options customize the format
         */
        memberSince.textContent = date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
    
    /**
     * Update profile display section
     * 
     * For each field, show the value if it exists, or "Not set" if null/empty
     */
    
    // Email (always exists)
    profileEmail.textContent = user.email;
    
    // Name (always exists)
    profileName.textContent = user.name;
    
    // Phone (may be null)
    if (user.phone) {
        profilePhone.textContent = user.phone;
        profilePhone.classList.remove('empty');
    } else {
        profilePhone.textContent = 'Not set';
        profilePhone.classList.add('empty');
    }
    
    // Bio (may be null)
    if (user.bio) {
        profileBio.textContent = user.bio;
        profileBio.classList.remove('empty');
    } else {
        profileBio.textContent = 'Not set';
        profileBio.classList.add('empty');
    }
    
    // Location (may be null)
    if (user.location) {
        profileLocation.textContent = user.location;
        profileLocation.classList.remove('empty');
    } else {
        profileLocation.textContent = 'Not set';
        profileLocation.classList.add('empty');
    }
    
    /**
     * Pre-fill the profile form with existing values
     * This allows users to see and edit their current info
     */
    phoneInput.value = user.phone || '';
    bioInput.value = user.bio || '';
    locationInput.value = user.location || '';
}

/**
 * Show a message to the user
 * 
 * @param {string} text - Message to display
 * @param {string} type - 'error' or 'success'
 */
function showMessage(text, type = 'error') {
    messageDiv.textContent = text;
    messageDiv.classList.remove('message-error', 'message-success', 'hidden');
    messageDiv.classList.add(type === 'error' ? 'message-error' : 'message-success');
    
    /**
     * Scroll the message into view
     * This ensures the user sees the feedback, especially on mobile
     */
    messageDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/**
 * Hide the message
 */
function hideMessage() {
    messageDiv.classList.add('hidden');
}

/**
 * Hide the loading overlay
 * Called after data is loaded
 */
function hideLoading() {
    loadingOverlay.classList.add('hidden');
}


// ============================================================================
// EVENT HANDLERS
// ============================================================================

/**
 * Handle profile form submission
 * 
 * @param {Event} event - Form submission event
 */
async function handleProfileUpdate(event) {
    // Prevent default form submission
    event.preventDefault();
    
    // Hide any existing messages
    hideMessage();
    
    // Get form values
    const phone = phoneInput.value.trim();
    const bio = bioInput.value.trim();
    const location = locationInput.value.trim();
    
    // Get submit button for loading state
    const submitButton = profileForm.querySelector('button[type="submit"]');
    
    // Show loading state
    submitButton.disabled = true;
    submitButton.textContent = 'Saving...';
    
    try {
        /**
         * Send update request
         * 
         * This calls our API function which:
         * 1. Sends PUT /api/profile with the token
         * 2. Server verifies token and updates database
         * 3. Returns updated user data
         */
        const updatedUser = await updateProfile({
            phone: phone,
            bio: bio,
            location: location
        });
        
        if (updatedUser) {
            // Update the UI with new data
            updateUI(updatedUser);
            
            // Update localStorage cache
            localStorage.setItem('user', JSON.stringify(updatedUser));
            
            // Show success message
            showMessage('Profile updated successfully!', 'success');
            
            /**
             * Log for learning purposes
             * Check the database to see the changes persisted
             */
            console.log('📝 Profile updated in database');
            console.log('📋 New data:', updatedUser);
        }
        
    } catch (error) {
        // Show error message
        showMessage(error.message || 'Failed to update profile. Please try again.');
    } finally {
        // Re-enable button regardless of success/failure
        submitButton.disabled = false;
        submitButton.textContent = 'Save Changes';
    }
}

/**
 * Handle logout
 * 
 * Clears all stored authentication data and redirects to login
 */
function handleLogout() {
    /**
     * Clear all stored data
     * 
     * This ensures the user is fully logged out:
     * - Remove the token so future requests aren't authenticated
     * - Remove cached user data
     */
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('user');
    
    console.log('👋 Logged out, redirecting to login...');
    
    // Redirect to login page
    window.location.href = '/index.html';
}


// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the dashboard
 * 
 * This function runs when the page loads and:
 * 1. Fetches the user's profile
 * 2. Updates the UI with the data
 * 3. Hides the loading overlay
 */
async function initializeDashboard() {
    console.log('🚀 Initializing dashboard...');
    
    try {
        // Fetch user profile from API
        const user = await fetchProfile();
        
        if (user) {
            // Update the UI with user data
            updateUI(user);
            
            // Cache the user data for future reference
            localStorage.setItem('user', JSON.stringify(user));
        } else {
            /**
             * Failed to load profile
             * This could mean the token is invalid
             * fetchProfile() handles the redirect for auth errors
             */
            console.error('Failed to load user profile');
        }
        
    } catch (error) {
        console.error('Dashboard initialization error:', error);
    } finally {
        // Hide loading overlay regardless of success/failure
        hideLoading();
    }
}


// ============================================================================
// EVENT LISTENERS
// ============================================================================

/**
 * Profile form submission
 */
profileForm.addEventListener('submit', handleProfileUpdate);

/**
 * Logout button click
 */
logoutBtn.addEventListener('click', handleLogout);

/**
 * Clear message when user starts typing
 */
phoneInput.addEventListener('input', hideMessage);
bioInput.addEventListener('input', hideMessage);
locationInput.addEventListener('input', hideMessage);


// ============================================================================
// START INITIALIZATION
// ============================================================================

/**
 * Run initialization when DOM is ready
 * 
 * DOMContentLoaded fires when HTML is fully parsed
 * This is safer than running code immediately
 */
document.addEventListener('DOMContentLoaded', initializeDashboard);

// Also log helpful info for learners
console.log('📊 Dashboard page loaded');
console.log('💡 Your token is used to authenticate API requests');
console.log('💡 Check Network tab to see authenticated requests');
console.log('💡 Look for the Authorization header in requests');
