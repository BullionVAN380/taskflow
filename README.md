# TaskFlow — Smart Task Management Web App

TaskFlow is a modern, full-stack SaaS productivity application built with **React**, **Tailwind CSS**, **Recharts**, **Node.js / Express**, **PostgreSQL**, and an optional **Gemini AI Smart Planner** (`@google/genai`).

## Features

- **11 Complete Views**: Landing Page, Login, Registration, Dashboard, My Tasks, Projects, Kanban Board, Calendar, Notifications, User Profile, and Settings.
- **Dashboard Analytics**: Live KPI cards (total, completed, pending, overdue), 7-day productivity bar chart & status breakdown donut chart (Recharts), upcoming deadlines, project progress, and recent activity feed.
- **Task & Project Management**: Full CRUD, search & multi-filter controls, priorities (`low`, `medium`, `high`), categories, deadlines, and automatic project completion percentages.
- **Drag-and-Drop Kanban Board**: Move tasks across *To Do*, *In Progress*, *Under Review*, and *Completed* with PostgreSQL persistence.
- **Gemini AI Smart Planner**: Break down any goal into structured, prioritized tasks using `gemini-4-hydrogen` (`@google/genai`) and import them directly into your workspace.
- **Authentication & Preferences**: JWT auth, `bcryptjs` password hashing, protected routes, profile management, notification preferences, and persisted light/dark mode.

## Project Structure

```
taskflow/
  .env.example
  README.md
  server/
    package.json
    src/
      index.js
      config/ (db.js, env.js)
      db/ (schema.sql, migrate.js, seed.js)
      middleware/ (auth.js, errorHandler.js)
      routes/ (auth.js, tasks.js, projects.js, dashboard.js, notifications.js, settings.js, ai.js)
      services/ (geminiPlanner.js)
      utils/ (activityLogger.js)
  client/
    package.json
    src/
      api/client.js
      context/ (AuthContext.jsx, ThemeContext.jsx, ToastContext.jsx)
      components/ (layout/, ui/, tasks/, projects/)
      pages/ (11 full pages)
```

## Setup & Installation

### 1. Environment Variables
Copy `.env.example` to `.env` (or `server/.env`) and update credentials if needed:

```bash
cp .env.example server/.env
```

Key variables:
- `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/taskflow`
- `JWT_SECRET=your-secret`
- `GEMINI_API_KEY=` *(optional — required only for the AI Smart Planner)*

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Database Migration & Seed Data

```bash
cd server
npm run db:setup
```

This creates the `taskflow` database (if missing), applies `src/db/schema.sql`, and seeds a realistic demo workspace:
- **Demo Account**: `alex@taskflow.io`
- **Password**: `TaskFlow123!`

### 4. Run Development Servers

In terminal 1 (Backend on port `5000`):
```bash
cd server && npm run dev
```

In terminal 2 (Frontend on port `5173`):
```bash
cd client && npm run dev
```

Open `http://localhost:5173` in your browser.
