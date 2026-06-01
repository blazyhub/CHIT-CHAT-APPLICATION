# 🚀 Running Infinity Chit Chat inside VS Code

Welcome! Follow this simple, comprehensive guide to install all required dependencies and run both the **Backend** and **Frontend** servers successfully.

---

## 📋 Prerequisites

Before starting, make sure you have the following installed on your system:
- **Node.js** (v18 or higher is recommended)
- **npm** (comes bundled with Node.js)

---

## 🛠️ Step 1: Initial Setup

If this is your first time checking out the repository, run the following commands to install all dependencies for the root, frontend, and backend folders:

### Option A: Install Everything from the Root (Recommended)
Open a terminal in the root directory (`d:/project2`) and run:
```bash
# Installs root helper scripts and builds both sub-projects
npm run build
```

### Option B: Install Subdirectories Individually
Alternatively, you can navigate and install them manually:
```bash
# Install root package dependencies (like concurrently)
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

---

## 🏃‍♂️ Step 2: How to Run the Project in VS Code

You can choose one of the following methods to run the project.

### ⚡ Method A: The One-Command Run (Highly Recommended)
We have added a custom script using `concurrently` so you can start **both** frontend and backend in a single terminal.

1. Open a new terminal in VS Code (**Ctrl + `** or **Terminal -> New Terminal**).
2. Ensure you are in the root directory (`d:/project2`).
3. Run the following command:
   ```bash
   npm run dev
   ```
4. This will start the:
   - **Backend Server** on `http://localhost:5002`
   - **Frontend App** on `http://localhost:5173`

---

### 🔀 Method B: Split Terminals in VS Code
If you want to view logs separately for frontend and backend, split terminals are perfect.

#### Terminal 1: Run the Backend
1. Open a terminal in VS Code and change directory to `backend`:
   ```bash
   cd backend
   ```
2. Start the backend:
   ```bash
   npm run dev
   ```
   *(You will see: `🚀 Server is running on PORT 5002` and `✅ SQLite connected`)*

#### Terminal 2: Run the Frontend
1. Click the **Split Terminal** icon in the VS Code terminal bar (or press `Ctrl + Shift + 5`).
2. In the new pane, navigate to `frontend`:
   ```bash
   cd frontend
   ```
3. Start the frontend:
   ```bash
   npm run dev
   ```
   *(You will see: `Vite dev server running at http://localhost:5173`)*

---

## 🌐 Checking if It Works

1. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```
2. You should see the sleek login/signup page. 
3. If you want to view backend API status directly, visit:
   ```
   http://localhost:5002/api/users (should return a 401 Unauthorized or successful JSON response)
   ```

---

## 🔑 Environment Variables check

Make sure you have your `.env` files populated:

### Backend (`/backend/.env`)
```env
PORT=5002
STREAM_API_KEY=vpxd594gppf4
STREAM_API_SECRET=h8cuadt3gr4r433get6h9qgauuk53gb7t7gbaqtbwr5zc2varqraxu8g9setequa
JWT_SECRET_KEY=mysceretkeyforstreamifyapp
NODE_ENV=development
```

### Frontend (`/frontend/.env`)
```env
VITE_STREAM_API_KEY=vpxd594gppf4
```
