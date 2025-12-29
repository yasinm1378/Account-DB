# User Authentication & Profile System

A beginner-friendly full-stack project demonstrating the complete flow of user authentication and data management between frontend and backend.

## 🎯 What You'll Learn

- How frontend forms send data to backend APIs
- How backends process, validate, and store data in databases
- How passwords are securely hashed (never stored as plain text)
- How JWT tokens authenticate users across requests
- How protected routes work on both frontend and backend
- How user IDs are generated and used throughout the system

---

## 📁 Project Structure

```
user-auth-project/
│
├── README.md                 # This documentation file
├── package.json              # Node.js dependencies and scripts
├── server.js                 # Main entry point - starts the Express server
│
├── database/
│   └── db.js                 # Database setup, connection, and query functions
│
├── routes/
│   ├── authRoutes.js         # Authentication routes (signup, login)
│   └── profile.js            # Profile routes (get profile, update profile)
│
├── middleware/
│   └── verifyToken.js        # JWT token verification middleware
│
└── public/                   # Frontend files (served as static files)
    │
    ├── index.html            # Landing page with login form
    ├── signup.html           # User registration page
    ├── dashboard.html        # Protected dashboard with profile form
    │
    ├── css/
    │   └── styles.css        # All styling for the application
    │
    └── js/
        ├── login.js          # Handles login form submission
        ├── signup.js         # Handles signup form submission
        └── dashboard.js      # Handles dashboard logic and profile updates
```

---

## 📄 File Descriptions

### Root Files

| File | Purpose |
|------|---------|
| `server.js` | The main entry point. Creates the Express app, connects middleware, routes, and starts listening on port 3000. |
| `package.json` | Lists all npm dependencies (express, bcrypt, jsonwebtoken, etc.) and defines the start script. |

### `/database` Folder

| File | Purpose |
|------|---------|
| `db.js` | Initializes sql.js (SQLite in pure JavaScript), creates the users table if it doesn't exist, and exports functions for database operations (createUser, findUserByEmail, updateProfile, etc.). No compilation required! |

### `/routes` Folder

| File | Purpose |
|------|---------|
| `authRoutes.js` | Handles POST `/api/signup` and POST `/api/login`. Validates input, hashes passwords, generates user IDs, creates JWT tokens. |
| `profile.js` | Handles GET `/api/profile` and PUT `/api/profile`. Requires authentication. Returns user data and allows profile updates. |

### `/middleware` Folder

| File | Purpose |
|------|---------|
| `verifyToken.js` | Contains the `authenticateToken` middleware. Checks for JWT token in request headers, verifies it, and attaches user data to the request object. |

### `/public` Folder (Frontend)

| File | Purpose |
|------|---------|
| `index.html` | Login page with email/password form. Entry point for existing users. |
| `signup.html` | Registration page with name/email/password form. Creates new user accounts. |
| `dashboard.html` | Protected page showing user info and profile completion form. Only accessible when logged in. |

### `/public/css` Folder

| File | Purpose |
|------|---------|
| `styles.css` | All CSS styling for forms, buttons, cards, navigation, and responsive design. |

### `/public/js` Folder

| File | Purpose |
|------|---------|
| `login.js` | Captures login form submission, sends POST request to `/api/login`, stores JWT token in localStorage, redirects to dashboard. |
| `signup.js` | Captures signup form submission, sends POST request to `/api/signup`, stores JWT token, redirects to dashboard. |
| `dashboard.js` | Checks authentication, fetches user profile from `/api/profile`, displays user data, handles profile update form submission. |

---

## 🔄 Data Flow Diagrams

### Sign-Up Flow

```
┌─────────────┐    Form Data     ┌─────────────┐    SQL INSERT    ┌─────────────┐
│   BROWSER   │ ───────────────► │   SERVER    │ ────────────────►│  DATABASE   │
│ signup.html │  POST /api/signup│  routes/    │                  │   SQLite    │
│             │  {name, email,   │  auth.js    │                  │             │
│             │   password}      │             │                  │             │
└─────────────┘                  └─────────────┘                  └─────────────┘
       ▲                                │
       │                                │ 1. Validate input
       │                                │ 2. Hash password
       │                                │ 3. Generate "usr-XXX" ID
       │                                │ 4. Store in database
       │         JWT Token              │ 5. Create JWT token
       └────────────────────────────────┘
              {userId, token}
```

### Login Flow

```
┌─────────────┐    Credentials   ┌─────────────┐    SQL SELECT    ┌─────────────┐
│   BROWSER   │ ───────────────► │   SERVER    │ ────────────────►│  DATABASE   │
│  index.html │  POST /api/login │  routes/    │                  │   SQLite    │
│             │  {email,         │  auth.js    │                  │             │
│             │   password}      │             │ ◄────────────────│             │
└─────────────┘                  └─────────────┘    User Record   └─────────────┘
       ▲                                │
       │                                │ 1. Find user by email
       │                                │ 2. Compare password with hash
       │         JWT Token              │ 3. If match, create JWT token
       └────────────────────────────────┘
              {userId, token}
```

### Authenticated Request Flow

```
┌─────────────┐   GET + Token    ┌─────────────┐                  ┌─────────────┐
│   BROWSER   │ ───────────────► │ MIDDLEWARE  │ ───── Valid ────►│   ROUTE     │
│  dashboard  │  Authorization:  │  auth.js    │                  │  Handler    │
│    .html    │  Bearer <token>  │             │                  │             │
└─────────────┘                  └─────────────┘                  └─────────────┘
       ▲                                │                                │
       │                                │ Invalid                        │
       │                         401 Unauthorized                        │
       │                                                                 │
       │                         ┌───────────────────────────────────────┘
       │                         │
       │      User Profile       ▼
       └─────────────────── {id, name, email, phone, bio, location}
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js installed (version 14 or higher)
- npm (comes with Node.js)

### Installation

1. **Navigate to the project folder:**
   ```bash
   cd user-auth-project
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Open your browser:**
   ```
   http://localhost:3000
   ```

---

## 🔐 Security Features

| Feature | Implementation |
|---------|----------------|
| Password Hashing | bcryptjs with salt rounds (passwords never stored as plain text) |
| Token Authentication | JWT tokens with expiration (24 hours) |
| Protected Routes | Middleware checks token validity before allowing access |
| Input Validation | Server-side validation of all user inputs |

> **Note:** This project uses pure JavaScript libraries (sql.js, bcryptjs) that don't require any compilation or build tools. This makes it easy to run on any operating system!

---

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| POST | `/api/signup` | Create new user | `{name, email, password}` |
| POST | `/api/login` | Login user | `{email, password}` |

### Profile (Protected - Requires Token)

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| GET | `/api/profile` | Get user profile | - |
| PUT | `/api/profile` | Update profile | `{phone, bio, location}` |

---

## 🗄️ Database Schema

### Users Table

| Column | Type | Description |
|--------|------|-------------|
| id | TEXT | Primary key, format: "usr-XXX" |
| email | TEXT | Unique, user's email |
| password | TEXT | Hashed password (bcrypt) |
| name | TEXT | User's display name |
| phone | TEXT | Optional, added via profile |
| bio | TEXT | Optional, added via profile |
| location | TEXT | Optional, added via profile |
| created_at | DATETIME | Account creation timestamp |

---

## 🧪 Testing the Application

1. **Sign Up:** Go to `/signup.html` and create an account
2. **Check Console:** Your user ID (e.g., "usr-127") will be shown
3. **Dashboard:** You'll be redirected to see your basic info
4. **Complete Profile:** Fill in phone, bio, and location
5. **Logout & Login:** Test the login flow with your credentials
6. **Verify Persistence:** Your profile data should still be there

---

## 📚 Key Concepts Explained

### What is JWT?
JSON Web Token - a secure way to transmit information between parties. After login, the server creates a token containing the user's ID. The frontend stores this token and sends it with every request to prove identity.

### What is Password Hashing?
Converting a password into a fixed-length string of characters that cannot be reversed. Even if the database is compromised, attackers cannot see actual passwords.

### What is Middleware?
Functions that run between receiving a request and sending a response. Our auth middleware checks if the request has a valid token before allowing access to protected routes.

### What is REST API?
A design pattern for building APIs using HTTP methods (GET, POST, PUT, DELETE) to perform operations on resources. Our API follows REST conventions.

---

## 🤔 Common Questions

**Q: Why localStorage for the token?**
A: For simplicity in this learning project. In production, consider httpOnly cookies for better security.

**Q: Why sql.js (SQLite)?**
A: sql.js is SQLite compiled to JavaScript - no installation or build tools required! It's a file-based database perfect for learning. The SQL concepts transfer directly to PostgreSQL, MySQL, etc.

**Q: What if I forget my password?**
A: This demo doesn't include password reset. That would require email integration - a great next feature to add!

---

## 🎓 Next Steps to Enhance This Project

1. Add email verification on signup
2. Implement "Forgot Password" functionality
3. Add profile picture upload
4. Implement refresh tokens
5. Add rate limiting to prevent abuse
6. Switch to PostgreSQL for production
7. Add input sanitization against XSS attacks

---

Happy coding! 🚀
