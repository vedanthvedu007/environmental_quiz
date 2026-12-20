# EcoQuiz Deployment Guide

This guide explains how to deploy **EcoQuiz** (Database + Spring Boot Backend + React Vite Frontend) so anyone on the internet can open your shared quiz links (`/share/<uuid>`).

---

## Architecture Overview

1. **Database:** [Supabase](https://supabase.com/) PostgreSQL (free tier) **or** Managed MySQL (e.g., [Aiven](https://aiven.io/) / [Railway](https://railway.app/))
2. **Backend:** Spring Boot Docker container (e.g., [Render](https://render.com/) Web Service or [Railway](https://railway.app/))
3. **Frontend:** Static React + Vite site (e.g., [Vercel](https://vercel.com/) or [Netlify](https://www.netlify.com/))

---

## Step 1: Set Up the Database (Option A: Supabase PostgreSQL — Recommended)

1. Go to [supabase.com](https://supabase.com/), create a free account, and click **New Project**.
2. Choose a strong **Database Password** and save it.
3. Once the project is ready, click **Connect** (top bar) → **ORMs / JDBC** or **Connection String**, and select **Session Pooler** (important: Supabase's Direct connection uses IPv6, whereas free cloud hosts like Render require IPv4 — the **Session Pooler** on port `5432` works everywhere).
4. Copy the Session Pooler details:
   - Host: e.g. `aws-0-ap-south-1.pooler.supabase.com`
   - Port: `5432`
   - Database: `postgres`
   - User: `postgres.<your_project_ref>`
5. Your backend environment variables will be:
   - `DB_URL` = `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`
   - `DB_DRIVER` = `org.postgresql.Driver`
   - `DB_USERNAME` = `postgres.<your_project_ref>`
   - `DB_PASSWORD` = `<your_supabase_database_password>`

Hibernate (`JPA_DDL_AUTO=update`) will automatically create all tables (`users`, `topics`, `quizzes`, `questions`, `question_options`, `quiz_attempts`, `user_answers`, `quiz_assignments`) in Supabase on first startup.

### Option B: Managed MySQL (Aiven / Railway)

Create a MySQL 8 database (`environmental_quiz_db`) and set:
- `DB_URL` = `jdbc:mysql://<host>:<port>/<db>?sslMode=REQUIRED&serverTimezone=UTC`
- `DB_DRIVER` = `com.mysql.cj.jdbc.Driver`
- `DB_USERNAME` = `<username>`
- `DB_PASSWORD` = `<password>`

> Note: If upgrading an existing MySQL database created before quiz sharing, allow `quiz_attempts.user_id` to be nullable if Hibernate does not alter it automatically:
> ```sql
> ALTER TABLE quiz_attempts MODIFY COLUMN user_id BIGINT NULL;
> ```

---

## Step 2: Deploy Backend (`backend`)

The backend includes a production [`Dockerfile`](backend/Dockerfile) configured for Java 17 and reads all configuration from environment variables.

### Required Environment Variables
Set these in your backend host (Render / Railway):

| Variable | Example / Description |
| :--- | :--- |
| `DB_URL` | `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require` (for Supabase) |
| `DB_DRIVER` | `org.postgresql.Driver` (for Supabase) or `com.mysql.cj.jdbc.Driver` (for MySQL) |
| `DB_USERNAME` | `postgres.<project_ref>` (Supabase) or MySQL username |
| `DB_PASSWORD` | Your database password |
| `JWT_SECRET` | Random secret string (at least 32 characters) |
| `AI_API_KEY` | Your Groq API key (`gsk_...`) |
| `CORS_ALLOWED_ORIGINS` | Your deployed frontend URL, e.g. `https://ecoquiz.vercel.app` (comma-separated if multiple) |
| `AI_EMBEDDING_MODEL` | Set to `none` on 512 MB free-tier hosts (disables local ONNX embeddings to keep RAM low; LLM quiz generation still works normally) |

### Render Setup (Docker)
1. Push your code to GitHub.
2. In Render, click **New + → Web Service** and connect the repository.
3. Set **Root Directory** to `backend`.
4. Set **Language / Runtime** to **Docker**.
5. Add all environment variables from the table above.
6. Deploy and copy your backend URL (e.g., `https://ecoquiz-api.onrender.com`).

---

## Step 3: Deploy Frontend (`frontend`)

SPA rewrite configs are already included:
- [`vercel.json`](frontend/vercel.json) for Vercel
- [`public/_redirects`](frontend/public/_redirects) for Netlify / Render Static Sites

These ensure direct visits and page refreshes on `/share/<uuid>` and `/quiz/<id>/results` work properly.

### Vercel Setup
1. In Vercel, click **Add New → Project** and import your GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (`npm run build`, output `dist`).
4. Add Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-backend-domain>/api`
5. Deploy and copy your frontend URL (e.g., `https://ecoquiz.vercel.app`).
6. Go back to your backend environment variables and set `CORS_ALLOWED_ORIGINS` to `https://ecoquiz.vercel.app` (no trailing slash), then redeploy/restart the backend if needed.

---

## Step 4: Verify Live Quiz Sharing

1. Open your deployed frontend URL and register/log in as a creator.
2. Generate a quiz on any environmental topic.
3. Click **Publish & Share Quiz**, then click **Copy Link**.
4. Open the copied link (`https://<your-frontend>/share/<uuid>`) in an **Incognito/Private window** or on your phone (mobile data / different network).
5. Enter a participant name (without logging in), answer the questions, and submit.
6. Return to the creator account, open **Dashboard → My created quizzes → Results**, and click **Refresh** to see the participant's score and ranking on the leaderboard.
