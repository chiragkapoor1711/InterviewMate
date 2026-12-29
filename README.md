# InterviewMate

**InterviewMate** is a full-stack AI-powered mock interview preparation platform built with **React + Vite**, **FastAPI**, **MySQL/MariaDB**, and **Google Gemini LLM** (`gemini-3.5-flash-lite`), with browser-native Voice (TTS/STT) and Text modes.

---

## Features

- **Public Website**: Responsive 8-page marketing & informational site (Home with interactive rubric preview, Features, How It Works, About Us, FAQ with category filter & accordion, Contact Us persisted in MySQL, Privacy Policy, Terms & Conditions).
- **Authentication & User Management**: Registration, JWT login, persistent sessions, protected routes, profile management, and single-use expiring password reset tokens.
- **Authenticated Candidate Dashboard**: Overview KPIs, 7-day practice activity, recommended practice areas, interview configuration with saved user preferences, and custom job role support.
- **Database-Driven Question Bank**: 200+ seeded questions across 10 roles and 5 categories with server-side pagination, search, role/category/difficulty filters, expected concepts, evaluation keywords, and sample answers.
- **Dynamic LLM Mock Interview Engine**:
  - **Dynamic Question Generation**: Generates role-, experience-, and difficulty-tailored questions via Google Gemini (with automatic fallback to the MySQL question bank).
  - **Conditional AI Follow-Ups**: Analyzes your answer and asks a probing follow-up question **only when warranted** (e.g., when a technical/behavioral thread needs deeper exploration).
  - **Voice, Text, & Both Modes**: Voice mode auto-reads questions/follow-ups via `SpeechSynthesis` and transcribes speech via `SpeechRecognition` (with editable transcripts and text fallback).
  - **Server-Synced Timer & Resume**: Preserves progress and timer across page refreshes.
- **Real LLM Evaluation & PDF Reports**: 100-point rubric (`Keywords 30`, `Completeness 25`, `Expected Concepts 25`, `Clarity/Structure 20`) evaluated by Gemini LLM (or `MockAIProvider` in offline mode), plus downloadable ReportLab PDF reports.
- **Interview History & Advanced Recharts Analytics**: Paginated/filtered history with delete confirmation, plus Recharts score progression, category performance, Technical / Communication / Problem-Solving sub-scores, and strongest/weakest skills.
- **Resume Analyzer & ATS / JD Matching (`/dashboard/resume-analyzer`)**: Upload PDF/DOCX resumes, extract sections (skills, education, experience, projects), compute explainable ATS compatibility scores, and run Job Description skill-gap comparisons.
- **RAG Knowledge Assistant (`/dashboard/assistant`)**: Upload private PDF/DOCX study notes, chunk & index locally (`backend/chroma_db/`) with strict per-user isolation, filter by `role_tag`, and ask grounded questions with source citations and insufficient-context detection.
- **Adaptive & Multilingual Mock Interviewer**: Dynamically adjusts `current_difficulty` based on answer depth and supports English (`en`) and Hindi (`hi`) in both text and browser SpeechSynthesis/SpeechRecognition modes.
- **Live Coding Lab (`/dashboard/coding`)**: In-browser code editor for Python, JavaScript, and Java with isolated subprocess sandbox execution, timeout & security guards, predefined test-case evaluation, and submission history.
- **Personalized Learning Roadmap (`/dashboard/roadmap`)**: Analyzes weak interview topics to generate a 5-day task plan with completion tracking and direct Question Bank links.
- **Job Application Tracker (`/dashboard/applications`)**: Track applications across `Applied`, `Shortlisted`, `Interview Scheduled`, `Selected`, and `Rejected` with interview dates, notes, and pipeline statistics.
- **Dynamic Admin Dashboard (`/dashboard/admin`)**: Role-based (`admin`) control panel with live platform overview, user search/details/role/activation management, platform interview monitor, question bank CRUD, job role & category management, and contact inquiry viewer.

---

## Technology Stack

- **Frontend**: React 19 (JavaScript), Vite, Tailwind CSS v4, React Router, Axios, Framer Motion, Recharts, Lucide React
- **Backend**: FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, PyMySQL, PyJWT, bcrypt, ReportLab, httpx, pypdf, python-docx
- **AI & RAG**: Google Gemini (`gemini-3.5-flash-lite`) via `AIProvider` abstraction (`MockAIProvider` fallback available), `langchain-text-splitters`, `scikit-learn` (`HashingVectorizer`), `numpy` local vector store (`backend/chroma_db/`)
- **Database**: MySQL / MariaDB (local XAMPP or managed MySQL with SSL)
- **Testing**: Pytest + FastAPI TestClient

---

## Installation

### Prerequisites
- Node.js 20+ and npm
- Python 3.11+ (tested on Python 3.15)
- MySQL or MariaDB (e.g., XAMPP local MySQL on `127.0.0.1:3306`)

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 2. Frontend Setup
```powershell
cd frontend
npm install
```

---

## Environment Configuration

Copy the example environment files and configure your values:
- `backend/.env` from [backend/.env.example](backend/.env.example)
- `frontend/.env` from [frontend/.env.example](frontend/.env.example)

Key backend variables:
- `APP_ENV`: `development` or `production`
- `DEBUG`: `true` in local development, `false` in production
- `JWT_SECRET_KEY`: Strong random secret in production
- `CORS_ORIGINS`: Comma-separated allowed frontend origins
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (or `DATABASE_URL`)
- `DB_SSL_REQUIRED`, `DB_SSL_CA`: Enable TLS for managed cloud MySQL databases
- `AI_PROVIDER`: `gemini` (real LLM) or `mock` (offline rule-based evaluator)
- `GEMINI_API_KEY`: Your Google Gemini API key (required when `AI_PROVIDER=gemini`)
- `GEMINI_MODEL`: `gemini-3.5-flash-lite`

---

## Database Setup (New PC / XAMPP)

You can set up the database on any new PC using **either** the standalone SQL script or Alembic + Python seeders.

### Option A — One-Step SQL Script (Recommended for New PC / XAMPP)
Import [database/interviewmate_setup.sql](database/interviewmate_setup.sql) directly in **phpMyAdmin** or via MySQL CLI:
```powershell
mysql -u root -p < database/interviewmate_setup.sql
```
This creates the `interviewmate` database, all tables, `alembic_version`, 10 default job roles, 5 default categories, 200 seeded interview questions, and 5 seeded coding interview problems.

### Option B — Alembic Migrations + Python Seeders
```sql
CREATE DATABASE IF NOT EXISTS interviewmate CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m app.seeds.seed_catalog
.\.venv\Scripts\python.exe -m app.seeds.seed_questions
.\.venv\Scripts\python.exe -m app.seeds.seed_coding
```

---

## Creating an Admin Account & Using the Admin Dashboard

Create (or promote) an administrator account from `backend/`:
```powershell
cd backend
.\.venv\Scripts\python.exe -m app.seeds.seed_admin --email admin@interviewmate.local --password YourStrongPassword123 --name "Platform Admin"
```
Then sign in at `/login` with those credentials. An **Admin Panel** link (`/dashboard/admin`) will appear in the sidebar where you can dynamically manage:
- **Overview**: Platform users, active questions, total/completed interviews, average score
- **Users**: Search users, inspect interview stats, promote/demote (`user` ↔ `admin`), activate/deactivate accounts
- **Interviews**: Monitor candidate interviews, scores, and statuses
- **Questions**: Create, edit, and delete questions
- **Roles & Categories**: Add, enable/disable, or delete job roles and categories
- **Contact Inquiries**: View public Contact Us submissions

---

## Running Frontend and Backend

**Backend (`http://127.0.0.1:8000`)**:
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Frontend (`http://127.0.0.1:5173`)**:
```powershell
cd frontend
npm run dev
```

---

## Testing

**Backend Test Suite (Pytest)**:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

**Frontend Production Build**:
```powershell
cd frontend
npm run build
```

---

## Production Deployment

### Database (Managed MySQL)
Provision a MySQL-compatible managed database (e.g., TiDB Cloud, Aiven, AWS RDS), set `DATABASE_URL` and `DB_SSL_REQUIRED=true` (plus `DB_SSL_CA` if required), then import `database/interviewmate_setup.sql` or run `alembic upgrade head` + seeders.

### Backend (Render)
Use [render.yaml](render.yaml) or create a Python Web Service:
- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/health`
- **Environment Variables**: `APP_ENV=production`, `DEBUG=false`, `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `DB_SSL_REQUIRED=true`, `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, `FRONTEND_URL`

### Frontend (Vercel or Render Static Site)
- **Vercel**: Import `frontend/` with [frontend/vercel.json](frontend/vercel.json) and set `VITE_API_BASE_URL` to your deployed Render API URL.
- **Render**: Use the `interviewmate-web` static site entry in [render.yaml](render.yaml) and set `VITE_API_BASE_URL`.
