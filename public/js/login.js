/**
 * ============================================================================
 * LOGIN.JS - Login Page JavaScript
 * ============================================================================
 * 
 * This script handles the login form functionality:
 * 1. Check if user is already logged in (redirect to dashboard)
 * 2. Handle form submission
 * 3. Send login request to the server
 * 4. Store the received token
 * 5. Redirect to dashboard on success
 * 6. Show error messages on failure
 * 
 * ============================================================================
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * API base URL
 * In production, this might be a full URL like 'https://api.yoursite.com'
 * For local development, we use relative paths (same origin)
 */
const API_BASE_URL = '';

/**
 * Token storage key
 * This is the key name used in localStorage to store the JWT token
 * Using a constant ensures consistency across files
 */
const TOKEN_KEY = 'authToken';


// ============================================================================
// DOM ELEMENTS
// ============================================================================

/**
 * Get references to DOM elements we'll interact with
 * 
 * document.getElementById() finds an element by its 'id' attribute
 * We store these in variables so we don't have to query the DOM repeatedly
 */

// The login form element
const loginForm = document.getElementById('loginForm');

// Input fields
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

// Message display area (for errors/success)
const messageDiv = document.getElementById('message');


// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Check if user is already logged in
 * 
 * If a token exists in localStorage, the user is likely already logged in
 * We redirect them to the dashboard instead of showing the login page
 * 
 * This runs immediately when the script loads
 */
function checkExistingAuth() {
    // Get token from localStorage (returns null if not found)
    const token = localStorage.getItem(TOKEN_KEY);
    
    // If token exists, redirect to dashboard
    if (token) {
        /**
         * window.location.href redirects the browser to a new page
         * This is a simple redirect - the current page is replaced
         */
        window.location.href = '/dashboard.html';
    }
}

// Run the check immediately
checkExistingAuth();


// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Display a message to the user
 * 
 * This function shows success or error messages in the message div
 * 
 * @param {string} text - The message text to display
 * @param {string} type - The type of message: 'error' or 'success'
 */
function showMessage(text, type = 'error') {
    // Set the message text
    // textContent is safer than innerHTML as it doesn't parse HTML
    messageDiv.textContent = text;
    
    // Remove any existing message type classes
    // classList is a special object for manipulating CSS classes
    messageDiv.classList.remove('message-error', 'message-success', 'hidden');
    
    // Add the appropriate class based on message type
    // This changes the background/border color of the message
    messageDiv.classList.add(type === 'error' ? 'message-error' : 'message-success');
}

/**
 * Hide the message div
 * Simply adds the 'hidden' class which sets display: none
 */
function hideMessage() {
    messageDiv.classList.add('hidden');
}

/**
 * Validate email format
 * 
 * Uses a regular expression to check if the email looks valid
 * This is a basic check - it won't catch all invalid emails
 * 
 * @param {string} email - The email to validate
 * @returns {boolean} True if email format is valid
 */
function isValidEmail(email) {
    // Regular expression for basic email validation
    // ^[^\s@]+  - Start with one or more characters that aren't spaces or @
    // @         - Must have exactly one @ symbol
    // [^\s@]+   - Followed by more non-space, non-@ characters
    // \.        - Must have a dot
    // [^\s@]+$  - End with more non-space, non-@ characters
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    // test() returns true if the string matches the regex
    return emailRegex.test(email);
}

/**
 * Validate the form inputs
 * 
 * Checks that all required fields are filled and valid
 * Shows appropriate error messages if validation fails
 * 
 * @returns {boolean} True if form is valid, false otherwise
 */
function validateForm() {
    // Get the current values from inputs
    // .trim() removes whitespace from start and end
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    
    // Check if email is provided
    if (!email) {
        showMessage('Please enter your email address');
        // .focus() puts the cursor in the input field
        emailInput.focus();
        return false;
    }
    
    // Check if email format is valid
    if (!isValidEmail(email)) {
        showMessage('Please enter a valid email address');
        emailInput.focus();
        return false;
    }
    
    // Check if password is provided
    if (!password) {
        showMessage('Please enter your password');
        passwordInput.focus();
        return false;
    }
    
    // All validations passed
    return true;
}


// ============================================================================
// FORM SUBMISSION
// ============================================================================

/**
 * Handle form submission
 * 
 * This is an async function because we need to wait for the API response
 * 
 * @param {Event} event - The form submission event
 */
async function handleLogin(event) {
    /**
     * Prevent default form submission
     * 
     * By default, form submission reloads the page
     * We want to handle it with JavaScript instead
     */
    event.preventDefault();
    
    // Hide any existing messages
    hideMessage();
    
    // Validate the form before proceeding
    if (!validateForm()) {
        return; // Stop if validation fails
    }
    
    // Get the form values
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    
    // Get the submit button to show loading state
    const submitButton = loginForm.querySelector('button[type="submit"]');
    
    // Disable button and show loading state
    // This prevents double-submission while request is in progress
    submitButton.disabled = true;
    submitButton.textContent = 'Logging in...';
    
    try {
        /**
         * Send login request to the server
         * 
         * fetch() is the modern way to make HTTP requests in JavaScript
         * It returns a Promise, so we use await to wait for the response
         */
        const response = await fetch(`${API_BASE_URL}/api/login`, {
            /**
             * Request configuration
             */
            method: 'POST',  // HTTP method
            headers: {
                /**
                 * Content-Type header tells the server what format the body is in
                 * We're sending JSON, so we specify 'application/json'
                 */
                'Content-Type': 'application/json'
            },
            /**
             * Request body
             * JSON.stringify() converts a JavaScript object to a JSON string
             * The server expects: { "email": "...", "password": "..." }
             */
            body: JSON.stringify({
                email: email,
                password: password
            })
        });
        
        /**
         * Parse the JSON response
         * 
         * response.json() parses the response body as JSON
         * This is also asynchronous, so we await it
         */
        const data = await response.json();
        
        /**
         * Check if the request was successful
         * 
         * response.ok is true for status codes 200-299
         * For login, a successful response is 200
         */
        if (response.ok) {
            /**
             * LOGIN SUCCESSFUL!
             * 
             * The server has verified our credentials and returned:
             * - user: Object with user info (id, email, name)
             * - token: JWT token for authenticating future requests
             */
            
            /**
             * Store the token in localStorage
             * 
             * localStorage persists even after the browser is closed
             * The token will be used to authenticate future requests
             * 
             * Security note: In production, consider using httpOnly cookies
             * localStorage is accessible to JavaScript, including malicious scripts
             */
            localStorage.setItem(TOKEN_KEY, data.token);
            
            /**
             * Optionally store user data for quick access
             * This avoids an extra API call when the dashboard loads
             */
            localStorage.setItem('user', JSON.stringify(data.user));
            
            // Show success message briefly before redirect
            showMessage('Login successful! Redirecting...', 'success');
            
            /**
             * Redirect to dashboard after a short delay
             * 
             * setTimeout() waits before executing the callback
             * First argument: function to execute
             * Second argument: delay in milliseconds (500ms = 0.5 seconds)
             */
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 500);
            
        } else {
            /**
             * LOGIN FAILED
             * 
             * The server returned an error (4xx or 5xx status code)
             * Common reasons:
             * - 401: Invalid email or password
             * - 400: Missing fields
             * - 500: Server error
             */
            
            // Show the error message from the server
            // Fall back to a generic message if none provided
            showMessage(data.message || 'Login failed. Please try again.');
            
            // Re-enable the submit button
            submitButton.disabled = false;
            submitButton.textContent = 'Log In';
        }
        
    } catch (error) {
        /**
         * Handle network or unexpected errors
         * 
         * This catch block handles:
         * - Network failures (no internet, server down)
         * - JSON parsing errors
         * - Any other unexpected errors
         */
        console.error('Login error:', error);
        showMessage('Unable to connect to server. Please try again.');
        
        // Re-enable the submit button
        submitButton.disabled = false;
        submitButton.textContent = 'Log In';
    }
}


// ============================================================================
// EVENT LISTENERS
// ============================================================================

/**
 * Attach the submit handler to the form
 * 
 * addEventListener() is the modern way to attach event handlers
 * First argument: event type ('submit', 'click', 'keypress', etc.)
 * Second argument: function to call when event occurs
 */
loginForm.addEventListener('submit', handleLogin);

/**
 * Clear error messages when user starts typing
 * 
 * This provides a better user experience by removing the error
 * as soon as the user tries to correct it
 */
emailInput.addEventListener('input', hideMessage);
passwordInput.addEventListener('input', hideMessage);


// ============================================================================
// CONSOLE LOG FOR LEARNING
// ============================================================================

/**
 * Log a message to help learners understand what's happening
 * Open the browser's Developer Tools (F12) → Console to see this
 */
console.log('🔐 Login page loaded');
console.log('💡 Open DevTools Network tab to see API requests');
