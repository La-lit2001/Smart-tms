# 🚗 SmartTMS — Smart Transport Management System

<div align="center">

![SmartTMS Banner](https://img.shields.io/badge/SmartTMS-Transport%20Management-52c4ff?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0xOCA3Yy0xLjEgMC0yIC45LTIgMkgyVjZIMHYxMWgxYzAgMS43IDEuMyAzIDMgM3MzLTEuMyAzLTNoOGMwIDEuNyAxLjMgMyAzIDNzMy0xLjMgMy0zaDF2LTRsMy00aC01VjdIMTh6Ii8+PC9zdmc+&logoColor=white)

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactjs.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Express](https://img.shields.io/badge/Express-4.18-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

**A modern, full-stack digital gate management system for campuses, companies, and residential societies.**
Replaces paper registers with QR code-based vehicle entry/exit logging.

[Features](#-features) • [Tech Stack](#-tech-stack) • [Setup Guide](#-setup-guide) • [API Docs](#-api-reference) • [Troubleshooting](#-troubleshooting)

</div>

---

## ✨ Features

### 🔐 Role-Based Authentication
- **Admin** — Full access: register vehicles, view reports, manage users
- **Guard** — Scan QR codes, log vehicle entry and exit

### 🚗 Vehicle Management
- Register vehicles with owner details, type, and purpose
- Auto-generate unique QR code passes on registration
- Download or print QR code passes instantly
- Search, filter, sort, and paginate all vehicle records

### 📷 QR Code Scanning
- Camera-based QR scanner optimized for mobile phones
- Manual vehicle number entry as fallback
- Smart status detection — prevents duplicate entry/exit logs
- Real-time toast notifications for every scan action

### 📊 Dashboard & Reports
- Live stats: total entries, vehicles inside, average stay duration
- Charts: peak hours, vehicle type breakdown, daily traffic trends
- Daily / weekly / monthly report views
- One-click CSV export of detailed logs

### 👥 User Management
- Create and manage admin and guard accounts
- Activate / deactivate accounts
- Password management

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, React Router v6 |
| **UI & Styling** | Custom CSS Design System (Dark Theme) |
| **Charts** | Recharts |
| **QR Scanner** | html5-qrcode |
| **QR Generator** | qrcode (Node.js) |
| **Notifications** | react-hot-toast |
| **HTTP Client** | Axios |
| **Backend** | Node.js + Express.js |
| **Authentication** | JWT + bcryptjs |
| **Database** | MySQL 8 + mysql2 |
| **Icons** | Lucide React |

---

## 📁 Project Structure

```
smart-tms/
├── backend/
│   ├── config/
│   │   └── database.js          # MySQL connection pool
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js              # Login, user management APIs
│   │   ├── vehicles.js          # Vehicle registration & CRUD APIs
│   │   ├── scan.js              # Entry/Exit QR scanning APIs
│   │   └── reports.js           # Analytics & reports APIs
│   ├── .env.example             # Environment variables template
│   ├── database.sql             # MySQL schema + seed data
│   ├── package.json
│   └── server.js                # Express app entry point
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── components/
        │   ├── Sidebar.js           # Navigation sidebar
        │   └── ProtectedRoute.js    # Auth route guard
        ├── context/
        │   └── AuthContext.js       # Global auth state
        ├── pages/
        │   ├── Login.js             # Login page
        │   ├── Dashboard.js         # Admin dashboard + charts
        │   ├── Scanner.js           # QR scanner for guards
        │   ├── RegisterVehicle.js   # Register vehicle + QR
        │   ├── Vehicles.js          # Vehicle records table
        │   ├── Reports.js           # Analytics + CSV export
        │   └── Users.js             # User management
        ├── utils/
        │   └── api.js               # Axios API client
        ├── App.js
        ├── index.js
        └── index.css                # Full design system
```

---

## 🚀 Setup Guide

### Prerequisites

Install these before starting:

| Software | Download |
|----------|----------|
| **Node.js** v16+ | [nodejs.org](https://nodejs.org) — download the LTS version |
| **XAMPP** (for MySQL) | [apachefriends.org](https://www.apachefriends.org) |
| **VSCode** | [code.visualstudio.com](https://code.visualstudio.com) |

> After installing Node.js, **restart your PC** before continuing.

---

### Step 1 — Get the Project

**Option A — Clone with Git:**
```bash
git clone https://github.com/YOUR_USERNAME/smart-tms.git
cd smart-tms
```

**Option B — Download ZIP:**
- Click the green **Code** button → **Download ZIP**
- Extract the folder to your Desktop

---

### Step 2 — Start XAMPP

1. Open **XAMPP Control Panel**
2. Click **Start** next to **Apache**
3. Click **Start** next to **MySQL**

Both should show a green **Running** status.

---

### Step 3 — Create the Database

1. Open your browser → go to **http://localhost/phpmyadmin**
2. Click **"New"** in the left sidebar
3. Enter `smart_tms` as the database name → click **Create**
4. Click on **smart_tms** in the sidebar
5. Click the **SQL** tab at the top
6. Paste the SQL below and click **Go**:

```sql
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'guard') NOT NULL DEFAULT 'guard',
  full_name VARCHAR(100),
  email VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_number VARCHAR(20) UNIQUE NOT NULL,
  owner_name VARCHAR(100) NOT NULL,
  vehicle_type ENUM('Car', 'Bike', 'Truck', 'Van', 'Bus', 'Other') NOT NULL,
  purpose ENUM('Staff', 'Visitor', 'Delivery', 'Resident', 'Emergency') NOT NULL,
  qr_code TEXT,
  phone_number VARCHAR(20),
  email VARCHAR(100),
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicle_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  entry_time DATETIME,
  exit_time DATETIME,
  status ENUM('INSIDE', 'OUTSIDE') DEFAULT 'OUTSIDE',
  guard_id INT,
  entry_guard_id INT,
  exit_guard_id INT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (guard_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (entry_guard_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (exit_guard_id) REFERENCES users(id) ON DELETE SET NULL
);
```

7. Click the **SQL** tab again and run this to add default users:

```sql
INSERT INTO users (username, password, role, full_name, email, is_active) VALUES 
('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LnS3pBoiwMs', 'admin', 'System Administrator', 'admin@smarttms.com', 1),
('guard1', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LnS3pBoiwMs', 'guard', 'Gate Guard 1', 'guard1@smarttms.com', 1);
```

---

### Step 4 — Configure the Backend

1. Open the `backend` folder
2. Find `.env.example` — make a copy and rename it to `.env`
3. Open `.env` and set it up like this:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=smart_tms
JWT_SECRET=your_strong_random_secret_here
JWT_EXPIRES_IN=24h
```

> 💡 **Important:** XAMPP MySQL has no password by default — leave `DB_PASSWORD=` blank.

---

### Step 5 — Open VSCode

Open the `smart-tms` folder in VSCode:
- **File → Open Folder** → select the `smart-tms` folder

Then open **two terminals**:
- Click **Terminal → New Terminal** for the first one
- Click the **+** icon to open a second terminal

---

### Step 6 — Run the Backend (Terminal 1)

```bash
cd backend
npm install
npm run dev
```

Wait until you see:
```
✅ Database connected successfully
🚀 Smart TMS Server running on port 5000
```

---

### Step 7 — Run the Frontend (Terminal 2)

```bash
cd frontend
npm install
npm start
```

Your browser will open automatically at **http://localhost:3000**

---

### Step 8 — Login

| Role | Username | Password |
|------|----------|----------|
| 👑 Admin | `admin` | `password` |
| 🛡️ Guard | `guard1` | `password` |

> ⚠️ Change these passwords immediately in a production environment!

---

### Every Time You Want to Run the Project

You only need to do the full setup once. After that, just:

1. Open XAMPP → Start **Apache** and **MySQL**
2. Open VSCode with the project folder
3. Terminal 1: `cd backend` → `npm run dev`
4. Terminal 2: `cd frontend` → `npm start`

---

## 📖 How to Use

### Admin Workflow
1. Login as **admin**
2. Go to **Register Vehicle** → fill in details → click **Register & Generate QR**
3. **Download** or **Print** the QR pass and give it to the vehicle owner
4. Monitor live traffic on the **Dashboard**
5. Search and filter records in **Vehicle Records**
6. Generate and export reports in **Reports**
7. Manage accounts in **User Management**

### Guard Workflow
1. Login as **guard** (works on mobile)
2. Open **QR Scanner**
3. Select **Entry** or **Exit** mode
4. Tap **Start Scanner** → point camera at the QR pass
5. The system logs the time and updates the vehicle status automatically
6. Use the **Manual Entry** box if the camera doesn't work

---

## 🌐 API Reference

### Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/auth/login` | Public | Login and receive JWT token |
| `GET` | `/api/auth/me` | All | Get current user profile |
| `GET` | `/api/auth/users` | Admin | List all users |
| `POST` | `/api/auth/users` | Admin | Create new user |
| `PUT` | `/api/auth/users/:id` | Admin | Update user |
| `DELETE` | `/api/auth/users/:id` | Admin | Deactivate user |

### Vehicles

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/vehicles/register` | Admin | Register vehicle + generate QR |
| `GET` | `/api/vehicles` | All | List vehicles (filterable, paginated) |
| `GET` | `/api/vehicles/:id` | All | Get vehicle details + history |
| `GET` | `/api/vehicles/:id/qr` | All | Get QR code image |
| `PUT` | `/api/vehicles/:id` | Admin | Update vehicle info |
| `DELETE` | `/api/vehicles/:id` | Admin | Remove vehicle |

### Scanning

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/scan/scan-entry` | All | Log vehicle entry |
| `POST` | `/api/scan/scan-exit` | All | Log vehicle exit |
| `GET` | `/api/scan/status/:number` | All | Check current vehicle status |

### Reports

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/reports` | Admin | Summary stats + chart data |
| `GET` | `/api/reports/logs` | Admin | Detailed logs (CSV-ready) |

**Vehicle list query parameters:**

| Parameter | Description | Example |
|-----------|-------------|---------|
| `search` | Search by number or owner | `?search=MH12` |
| `type` | Filter by vehicle type | `?type=Car` |
| `purpose` | Filter by purpose | `?purpose=Staff` |
| `status` | Filter by status | `?status=INSIDE` |
| `date_from` | From date | `?date_from=2024-01-01` |
| `date_to` | To date | `?date_to=2024-01-31` |
| `page` | Page number | `?page=2` |
| `limit` | Results per page | `?limit=50` |
| `sort` | Sort column | `?sort=entry_time` |
| `order` | Sort direction | `?order=DESC` |

---

## 🗄️ Database Schema

```
users          → id, username, password, role, full_name, email, is_active
vehicles       → id, vehicle_number, owner_name, vehicle_type, purpose, qr_code, phone_number, email, notes, is_active
vehicle_logs   → id, vehicle_id (FK), entry_time, exit_time, status, guard_id (FK), entry_guard_id (FK), exit_guard_id (FK)
```

---

## 🔒 Security

- Passwords hashed with **bcrypt** (10 salt rounds)
- **JWT tokens** with configurable expiry
- **Role-based access control** enforced on every API endpoint
- **Parameterized SQL queries** — safe from SQL injection
- CORS configured to only allow the frontend origin

---

## ❗ Troubleshooting

### Login says "Invalid credentials"

The password hash in the database may not match. Run this command in your `backend` terminal to generate a fresh hash:

```bash
node -e "const b = require('bcryptjs'); b.hash('password', 10).then(h => console.log(h));"
```

Copy the printed hash and run this in phpMyAdmin SQL tab:

```sql
UPDATE users SET password = 'PASTE_HASH_HERE' WHERE username = 'admin';
UPDATE users SET password = 'PASTE_HASH_HERE' WHERE username = 'guard1';
```

---

### "Database connection failed"

- Open XAMPP Control Panel and make sure **MySQL** shows **Running**
- Check your `.env` file — `DB_PASSWORD=` should be **empty** for XAMPP
- Make sure the database name is exactly `smart_tms`

---

### "npm is not recognized"

Node.js is not installed or needs a system restart. Download from [nodejs.org](https://nodejs.org), install it, then **restart your PC**.

---

### Port 3000 already in use

When React asks *"Would you like to run the app on another port?"* — press **Y**.

---

### Server crashes with "Router.use() requires a middleware function"

One of the route files has a syntax error. In the `backend` folder run:

```bash
node -e "console.log(typeof require('./routes/auth'))"
node -e "console.log(typeof require('./routes/vehicles'))"
node -e "console.log(typeof require('./routes/scan'))"
node -e "console.log(typeof require('./routes/reports'))"
```

The broken file will print `object` instead of `function`. Re-save that file and restart.

---

### Frontend shows a blank white screen

Wait 30 seconds for React to finish compiling. If it still doesn't load, check the frontend terminal for red error messages.

---

## 🤝 Contributing

Contributions, issues and feature requests are welcome!

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/YourFeature`
3. Commit your changes: `git commit -m 'Add YourFeature'`
4. Push to the branch: `git push origin feature/YourFeature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**SmartTMS** — Making gate management digital, fast, and secure. 🚗

If this project helped you, please consider giving it a ⭐ star!

</div>
