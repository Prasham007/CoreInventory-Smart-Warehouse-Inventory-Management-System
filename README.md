# CoreInventory 📦

> A modular, real-time Inventory Management System built for modern warehouses.

![Stack](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![Stack](https://img.shields.io/badge/FastAPI-0.111-green?logo=fastapi)
![Stack](https://img.shields.io/badge/PostgreSQL-16-blue?logo=postgresql)
![Stack](https://img.shields.io/badge/Redis-7-red?logo=redis)

> ⚠️ **No Docker required.** Follow the manual setup below for your OS.

---

## ✨ Features

### Core (from Problem Statement)
| Feature | Status |
|---|---|
| Auth — JWT + OTP password reset | ✅ |
| Dashboard with KPIs | ✅ |
| Product Management — SKU, UOM, Categories | ✅ |
| Receipts — Incoming Stock | ✅ |
| Delivery Orders — Outgoing Stock | ✅ |
| Internal Transfers | ✅ |
| Stock Adjustments | ✅ |
| Move History / Stock Ledger | ✅ |
| Multi-warehouse Support | ✅ |
| Low Stock Alerts | ✅ |
| Smart Filters | ✅ |

### Extra Features
| Feature | Status |
|---|---|
| Smart Reordering System | ✅ |
| Voice Input — Web Speech API | ✅ |
| Warehouse Heatmap | ✅ |
| WhatsApp Alerts — Twilio | ✅ |
| Email Alerts — SMTP | ✅ |
| Analytics Dashboard — Charts | ✅ |
| Inventory Timeline | ✅ |
| Real-Time Updates — Socket.IO | ✅ |
| Invoice + GRN PDF Download | ✅ |
| Demand Forecasting | ✅ |
| Supplier Management | ✅ |
| Role-Based Access Control — RBAC | ✅ |
| Audit Log | ✅ |
| PWA — installable on mobile | ✅ |

---

## 🛠️ Tech Stack

```
Frontend  →  Next.js 14 + Tailwind CSS + Recharts + Socket.IO
Backend   →  Python + FastAPI + SQLAlchemy
Database  →  PostgreSQL
Cache     →  Redis
PDF       →  ReportLab
Alerts    →  Twilio (WhatsApp) + SMTP (Email)
```

---

## 🔑 Demo Accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@coreinventory.com | admin123 |
| Manager | manager@coreinventory.com | manager123 |
| Staff | staff@coreinventory.com | staff123 |

---

## 🚀 Quick Start

Docker is **not required** to run this project. The manual setup guide below works on all systems.  
However, if you **already have Docker installed**, you can start the entire stack with a single command using the steps below.

### Option A — Docker (Optional, fastest setup)

```bash
# Clone the repository
git clone <your-repo>
cd CoreInventory

# Copy env and configure
cp backend/.env.example backend/.env
# Edit backend/.env with your email/twilio credentials

# Start all services
docker compose up -d

# Seed demo data
docker exec ci_backend python seed.py
```

Open: http://localhost:3000

---

## 🚀 Setup Guide — Pick Your OS

---

## 🪟 Windows Setup

### Step 1 — Install Python 3.11+

1. Go to https://www.python.org/downloads/
2. Download **Python 3.11** or newer
3. Run the installer
4. **Important:** tick **"Add Python to PATH"** at the bottom before clicking Install
5. Verify in Command Prompt:
```cmd
python --version
```

---

### Step 2 — Install Node.js 20+

1. Go to https://nodejs.org/
2. Download the **LTS version**
3. Run the installer — all defaults are fine
4. Verify:
```cmd
node --version
npm --version
```

---

### Step 3 — Install PostgreSQL

1. Go to https://www.postgresql.org/download/windows/
2. Click **Download the installer** → download version 16
3. Run the installer:
   - When asked for a password → type **password** (exactly this, so it matches the config)
   - Keep default port **5432**
   - Leave all components selected
   - Keep the default locale
4. After install, open **SQL Shell (psql)** from Start Menu
5. Press Enter for all prompts except the password prompt — type **password**
6. Create the database:
```sql
CREATE DATABASE coreinventory;
\q
```

---

### Step 4 — Install Redis on Windows

**Option A — Memurai (easiest, recommended)**
1. Go to https://www.memurai.com/get-memurai
2. Download and install Memurai (it is Redis-compatible for Windows)
3. It starts automatically as a Windows service — nothing else to do

**Option B — WSL2 (if you already have it)**
1. Open Ubuntu from Start Menu
2. Run:
```bash
sudo apt update && sudo apt install redis-server -y
sudo service redis-server start
```

---

### Step 5 — Set Up the Backend

Open **Command Prompt** and run these commands one by one:

```cmd
cd CoreInventory\backend

python -m venv venv

venv\Scripts\activate

pip install -r requirements.txt

copy .env.example .env
```

Now open the `.env` file in Notepad and make sure these two lines are set:
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/coreinventory
SECRET_KEY=any-random-text-you-like-123
```
Save and close the file.

Start the backend:
```cmd
python run.py
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
✅ Database tables created
```

Leave this window open and running.

---

### Step 6 — Seed Demo Data

Open a **new** Command Prompt window (keep Step 5 running):

```cmd
cd CoreInventory\backend
venv\Scripts\activate
python seed.py
```

You should see:
```
✅ Users created
✅ Warehouses created
✅ Products created
✅ Seed complete!
```

---

### Step 7 — Set Up and Start the Frontend

Open another **new** Command Prompt window:

```cmd
cd CoreInventory\frontend

copy .env.local.example .env.local

npm install

npm run dev
```

Wait until you see:
```
▲ Next.js 14.x.x
- Local:  http://localhost:3000
```

Open your browser → go to **http://localhost:3000**

Log in with `admin@coreinventory.com` / `admin123`

---

## 🍎 macOS Setup

### Step 1 — Install Homebrew (package manager)
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### Step 2 — Install all dependencies at once
```bash
brew install python@3.11 node postgresql@16 redis
```

### Step 3 — Start PostgreSQL and Redis
```bash
brew services start postgresql@16
brew services start redis
```

### Step 4 — Create the database
```bash
createdb coreinventory
```

### Step 5 — Set up the Backend
```bash
cd CoreInventory/backend

python3 -m venv venv
source venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
```

Open `.env` and set:
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/coreinventory
SECRET_KEY=any-random-text-you-like-123
```

Start the backend:
```bash
python run.py
```

### Step 6 — Seed Demo Data
Open a new terminal tab (Cmd+T):
```bash
cd CoreInventory/backend
source venv/bin/activate
python seed.py
```

### Step 7 — Start the Frontend
Open another new terminal tab:
```bash
cd CoreInventory/frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000**

---

## 🐧 Linux (Ubuntu / Debian) Setup

### Step 1 — Install all dependencies
```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip nodejs npm postgresql redis-server -y
```

### Step 2 — Start services
```bash
sudo systemctl start postgresql
sudo systemctl start redis-server
sudo systemctl enable postgresql
sudo systemctl enable redis-server
```

### Step 3 — Create database
```bash
sudo -u postgres psql -c "CREATE DATABASE coreinventory;"
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'password';"
```

### Step 4 — Set up the Backend
```bash
cd CoreInventory/backend

python3 -m venv venv
source venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
```

Open `.env` and set:
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/coreinventory
SECRET_KEY=any-random-text-you-like-123
```

Start the backend:
```bash
python run.py
```

### Step 5 — Seed Demo Data
New terminal:
```bash
cd CoreInventory/backend && source venv/bin/activate
python seed.py
```

### Step 6 — Start the Frontend
New terminal:
```bash
cd CoreInventory/frontend
cp .env.local.example .env.local
npm install && npm run dev
```

Open **http://localhost:3000**

---

## ✅ Verify Everything is Working

Once all three steps are running, check these URLs:

| What | URL | Should Show |
|---|---|---|
| App | http://localhost:3000 | Login page |
| Backend health | http://localhost:8000/api/health | `{"status":"ok"}` |
| API docs | http://localhost:8000/docs | Swagger UI |

---

## ⚙️ The .env File Explained

You only need **two things** to run the app. Everything else is optional:

```env
# REQUIRED — your database connection
DATABASE_URL=postgresql://postgres:password@localhost:5432/coreinventory

# REQUIRED — any random secret string for JWT tokens
SECRET_KEY=change-this-to-anything-random

# OPTIONAL — for email alerts (OTP reset, low stock emails)
# Without this: password reset by OTP won't send emails
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-gmail-app-password
MAIL_FROM=your@gmail.com
MAIL_PORT=587
MAIL_SERVER=smtp.gmail.com

# OPTIONAL — for WhatsApp alerts
# Without this: WhatsApp notifications are just skipped silently
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=your-token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

---

## ❗ Common Problems and Fixes

### "python is not recognized" (Windows)
Python is not on PATH. Reinstall Python from python.org and make sure to tick **"Add Python to PATH"** during install.

### "pip is not recognized" (Windows)
Run `python -m pip install -r requirements.txt` instead of `pip install`.

### "FATAL: password authentication failed for user postgres"
Your PostgreSQL password doesn't match `.env`. Fix it by running in psql:
```sql
ALTER USER postgres PASSWORD 'password';
```
Or change `DATABASE_URL` in `.env` to use your actual password.

### PostgreSQL won't connect (Windows)
The service isn't running. Press Win+R → type `services.msc` → find **postgresql-x64-16** → right-click → Start.

### Redis won't connect
On Windows with Memurai: check it's running in Services (same as above).
On Mac: run `brew services restart redis`.
On Linux: run `sudo systemctl restart redis-server`.

### Port 8000 already in use
```bash
# Mac / Linux
lsof -ti:8000 | xargs kill -9

# Windows
netstat -ano | findstr :8000
taskkill /PID <the-number-shown> /F
```

### "Module not found" errors in frontend
```bash
cd CoreInventory/frontend
rm -rf node_modules
npm install
```

### seed.py fails with "relation does not exist"
The backend hasn't created the tables yet. Make sure `python run.py` ran successfully and showed **"Database tables created"** before running `seed.py`.

### npm install fails on Windows with permission errors
Run Command Prompt as **Administrator** (right-click → Run as administrator).

---

## 📁 Project Structure

```
CoreInventory/
├── README.md
├── run.py                   ← Root-level run script
├── docker-compose.yml       ← Only needed if you prefer Docker for DB
│
├── backend/
│   ├── run.py               ← START BACKEND FROM HERE
│   ├── main.py              ← FastAPI app + Socket.IO
│   ├── models.py            ← 15 database tables
│   ├── auth.py              ← JWT + RBAC + OTP helpers
│   ├── config.py            ← Reads settings from .env
│   ├── database.py          ← PostgreSQL connection
│   ├── seed.py              ← Run once to load demo data
│   ├── requirements.txt
│   ├── .env.example         ← COPY THIS TO .env
│   ├── routers/
│   │   ├── auth.py          ← Login, Signup, OTP
│   │   ├── products.py      ← Products CRUD
│   │   ├── receipts.py      ← Incoming stock
│   │   ├── operations.py    ← Deliveries, Transfers, Adjustments,
│   │   │                       Dashboard, Analytics, Heatmap
│   │   ├── warehouses.py    ← Warehouses + Suppliers
│   │   └── profile.py       ← Profile + Team + Audit log
│   └── utils/
│       ├── email.py         ← Sends emails
│       ├── whatsapp.py      ← Sends WhatsApp via Twilio
│       ├── alerts.py        ← Background low-stock checker
│       ├── pdf.py           ← Generates Invoice and GRN PDFs
│       └── reference.py     ← Auto-generates REF-0001 numbers
│
└── frontend/
    ├── .env.local.example   ← COPY THIS TO .env.local
    ├── package.json
    ├── app/
    │   ├── login/           ← Login + Signup + OTP reset
    │   ├── dashboard/       ← KPIs + Timeline + Voice Input
    │   ├── products/        ← Products with stock levels
    │   ├── receipts/        ← Incoming stock + GRN PDF
    │   ├── deliveries/      ← Outgoing stock + Invoice PDF
    │   ├── transfers/       ← Internal warehouse moves
    │   ├── adjustments/     ← Physical count corrections
    │   ├── movements/       ← Full stock ledger
    │   ├── analytics/       ← Charts and reports
    │   ├── heatmap/         ← Warehouse visual grid
    │   ├── settings/        ← Warehouses + Suppliers
    │   └── profile/         ← Profile + Password + Team + Audit
    └── components/ + lib/   ← Shared UI and utilities
```

---

## 📊 Key Inventory Flows

**Stock In (Receipt)**
Create Receipt → Add products + quantities → Validate → Stock increases automatically → GRN PDF ready

**Stock Out (Delivery)**
Create Delivery → Add products → Validate → Stock decreases automatically → Invoice PDF ready

**Internal Move (Transfer)**
Create Transfer → Pick source and destination warehouse → Validate → Stock moves between locations

**Fix a Count (Adjustment)**
Enter actual physical count → Validate → Stock corrected → Difference logged with reason

---

Built with ❤️ for the hackathon 🏆
