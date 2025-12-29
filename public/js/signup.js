/**
 * ============================================================================
 * SIGNUP.JS - Sign Up Page JavaScript
 * ============================================================================
 * 
 * This script handles the user registration form:
 * 1. Check if user is already logged in
 * 2. Validate all form fields
 * 3. Send signup request to the server
 * 4. Store the received token
 * 5. Redirect to dashboard on success
 * 6. Show appropriate error messages
 * 
 * ============================================================================
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/**
 * API base URL for making requests
 * Empty string means same origin (same domain/port)
 */
const API_BASE_URL = '';

/**
 * Key used to store the authentication token in localStorage
 */
const TOKEN_KEY = 'authToken';


// ============================================================================
// DOM ELEMENTS
// ============================================================================

/**
 * Get references to all the DOM elements we need to interact with
 */

// The signup form
const signupForm = document.getElementById('signupForm');

// Input fields
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirmPassword');

// Message container for showing feedback
const messageDiv = document.getElementById('message');


// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Check if user is already logged in
 * 
 * If they already have a token, they don't need to sign up
 * Redirect them to the dashboard instead
 */
function checkExistingAuth() {
    const token = localStorage.getItem(TOKEN_KEY);
    
    if (token) {
        // User is already logged in, redirect to dashboard
        window.location.href = '/dashboard.html';
    }
}

// Run the check when page loads
checkExistingAuth();


// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Display a message to the user
 * 
 * @param {string} text - Message text to show
 * @param {string} type - Type of message ('error' or 'success')
 */
function showMessage(text, type = 'error') {
    // Set the message content
    messageDiv.textContent = text;
    
    // Remove existing classes
    messageDiv.classList.remove('message-error', 'message-success', 'hidden');
    
    // Add the appropriate class
    messageDiv.classList.add(type === 'error' ? 'message-error' : 'message-success');
}

/**
 * Hide the message container
 */
function hideMessage() {
    messageDiv.classList.add('hidden');
}

/**
 * Validate email format using regex
 * 
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid format
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate all form fields
 * 
 * Performs comprehensive validation:
 * - Name: Required, minimum 2 characters
 * - Email: Required, valid format
 * - Password: Required, minimum 6 characters
 * - Confirm Password: Must match password
 * 
 * @returns {boolean} True if all validations pass
 */
function validateForm() {
    // Get trimmed values from all inputs
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    
    /**
     * NAME VALIDATION
     */
    
    // Check if name is provided
    if (!name) {
        showMessage('Please enter your name');
        nameInput.focus();
        return false;
    }
    
    // Check minimum name length
    if (name.length < 2) {
        showMessage('Name must be at least 2 characters long');
        nameInput.focus();
        return false;
    }
    
    /**
     * EMAIL VALIDATION
     */
    
    // Check if email is provided
    if (!email) {
        showMessage('Please enter your email address');
        emailInput.focus();
        return false;
    }
    
    // Check email format
    if (!isValidEmail(email)) {
        showMessage('Please enter a valid email address');
        emailInput.focus();
        return false;
    }
    
    /**
     * PASSWORD VALIDATION
     */
    
    // Check if password is provided
    if (!password) {
        showMessage('Please create a password');
        passwordInput.focus();
        return false;
    }
    
    // Check minimum password length
    if (password.length < 6) {
        showMessage('Password must be at least 6 characters long');
        passwordInput.focus();
        return false;
    }
    
    /**
     * CONFIRM PASSWORD VALIDATION
     */
    
    // Check if confirm password is provided
    if (!confirmPassword) {
        showMessage('Please confirm your password');
        confirmPasswordInput.focus();
        return false;
    }
    
    // Check if passwords match
    if (password !== confirmPassword) {
        showMessage('Passwords do not match');
        confirmPasswordInput.focus();
        /**
         * Clear confirm password field when there's a mismatch
         * This is a common UX pattern - makes it easier for user to re-enter
         */
        confirmPasswordInput.value = '';
        return false;
    }
    
    // All validations passed!
    return true;
}


// ============================================================================
// FORM SUBMISSION
// ============================================================================

/**
 * Handle form submission
 * 
 * This function:
 * 1. Prevents default form behavior
 * 2. Validates all inputs
 * 3. Sends data to the server
 * 4. Handles the response
 * 
 * @param {Event} event - The form submission event
 */
async function handleSignup(event) {
    // Prevent the default form submission (page reload)
    event.preventDefault();
    
    // Clear any existing messages
    hideMessage();
    
    // Validate the form
    if (!validateForm()) {
        return; // Stop if validation fails
    }
    
    // Gather the form data
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    // Note: We don't send confirmPassword to the server
    // It's only for frontend validation
    
    // Get the submit button for loading state
    const submitButton = signupForm.querySelector('button[type="submit"]');
    
    // Show loading state
    submitButton.disabled = true;
    submitButton.textContent = 'Creating account...';
    
    try {
        /**
         * Send signup request to the server
         * 
         * This creates a new user account with:
         * - A unique user ID (usr-XXX)
         * - The provided name, email
         * - A hashed version of the password
         */
        const response = await fetch(`${API_BASE_URL}/api/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password
                // confirmPassword is NOT sent - it's frontend-only validation
            })
        });
        
        // Parse the JSON response
        const data = await response.json();
        
        // Check if signup was successful
        if (response.ok) {
            /**
             * SIGNUP SUCCESSFUL!
             * 
             * The server has created the user and returned:
             * - user: { id: "usr-XXX", email: "...", name: "..." }
             * - token: JWT token for authentication
             */
            
            // Store the token for future authenticated requests
            localStorage.setItem(TOKEN_KEY, data.token);
            
            // Store user data for quick access
            localStorage.setItem('user', JSON.stringify(data.user));
            
            /**
             * Log the new user ID for educational purposes
             * Open the browser console to see this
             */
            console.log('🎉 Account created successfully!');
            console.log(`📋 Your User ID: ${data.user.id}`);
            
            // Show success message
            showMessage(`Account created! Your ID is ${data.user.id}. Redirecting...`, 'success');
            
            // Redirect to dashboard after a brief delay
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 1500); // 1.5 seconds to let user see their ID
            
        } else {
            /**
             * SIGNUP FAILED
             * 
             * Common reasons:
             * - 400: Email already exists
             * - 400: Invalid input data
             * - 500: Server error
             */
            
            showMessage(data.message || 'Signup failed. Please try again.');
            
            /**
             * If email already exists, focus on email field
             * This is a common scenario - user might have forgotten they signed up
             */
            if (data.error === 'Email already registered') {
                emailInput.focus();
            }
            
            // Re-enable the button
            submitButton.disabled = false;
            submitButton.textContent = 'Create Account';
        }
        
    } catch (error) {
        /**
         * Handle network or unexpected errors
         */
        console.error('Signup error:', error);
        showMessage('Unable to connect to server. Please try again.');
        
        // Re-enable the button
        submitButton.disabled = false;
        submitButton.textContent = 'Create Account';
    }
}


// ============================================================================
// EVENT LISTENERS
// ============================================================================

/**
 * Form submission handler
 */
signupForm.addEventListener('submit', handleSignup);

/**
 * Clear messages when user starts typing in any field
 * This improves UX by removing error messages as user corrects issues
 */
nameInput.addEventListener('input', hideMessage);
emailInput.addEventListener('input', hideMessage);
passwordInput.addEventListener('input', hideMessage);
confirmPasswordInput.addEventListener('input', hideMessage);

/**
 * Real-time password match indicator (optional UX enhancement)
 * Shows visual feedback as user types confirm password
 */
confirmPasswordInput.addEventListener('input', function() {
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    
    // Only show feedback if user has started typing confirm password
    if (confirmPassword.length > 0) {
        if (password === confirmPassword) {
            // Passwords match - add success styling
            confirmPasswordInput.classList.remove('error');
            confirmPasswordInput.classList.add('success');
        } else {
            // Passwords don't match - add error styling
            confirmPasswordInput.classList.remove('success');
            confirmPasswordInput.classList.add('error');
        }
    } else {
        // Field is empty - remove all styling
        confirmPasswordInput.classList.remove('success', 'error');
    }
});


// ============================================================================
// CONSOLE LOG FOR LEARNING
// ============================================================================

console.log('📝 Signup page loaded');
console.log('💡 Fill out the form and watch the Network tab to see the API request');
console.log('💡 After signup, check localStorage for your token');
