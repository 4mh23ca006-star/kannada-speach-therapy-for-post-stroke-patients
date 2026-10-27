# 🚀 Deployment Guide: Deploying Kannada Speak Aid to Railway

This guide explains how to deploy **Kannada Speak Aid** to [Railway](https://railway.app/).

---

## 🏗️ Project Architecture Overview

Your application consists of:
1. **Frontend & Backend (Node.js + Express + React Vite static build)**: Serves full web UI + Auth & Speech API endpoints.
2. **Database (MySQL)**: Stores user accounts, sessions, and assessment logs (with JSON fallback if MySQL is not attached).
3. **Vowel AI Service (Python FastAPI)**: Handles audio formant extraction and Kannada vowel ML classification.

---

## 📋 Step-by-Step Deployment on Railway

### Option A: Standard Deployment via Railway Web Dashboard (Recommended)

#### Step 1: Create a Railway Account & New Project
1. Log in to [Railway.app](https://railway.app/).
2. Click **+ New Project**.
3. Select **Deploy from GitHub repo** and select your `kannada-speak-aid` repository.

---

#### Step 2: Add MySQL Database Service
1. In your Railway Project canvas, click **+ New** -> **Database** -> **Add MySQL**.
2. Railway will create a MySQL database instance automatically.
3. Click on the MySQL card -> **Variables** tab. Copy `MYSQL_URL` (or Railway automatically injects connection variables into linked services).

---

#### Step 3: Deploy the Main Web & Backend Service
1. Click **+ New** -> **GitHub Repo** (or service connected to your repo).
2. Set the build config:
   - **Dockerfile Path**: `Dockerfile`
3. Go to **Variables** tab for this service and add:
   - `JWT_SECRET`: *(Generate a secure random string, e.g. using `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)*
   - `NODE_ENV`: `production`
   - `VOWEL_SERVICE_URL`: `http://<your-vowel-service-private-domain>.railway.internal:8000` (or public URL of Vowel service)
   - Link MySQL database to this service (or paste `MYSQL_URL` / `DATABASE_URL` from Step 2 into Variables).
4. Go to **Settings** -> **Networking** -> **Generate Domain** to get your public live URL (e.g. `https://kannada-speak-aid.up.railway.app`).

---

#### Step 4: Deploy the Python Vowel AI Service
1. Click **+ New** -> **GitHub Repo** (same repo).
2. Go to **Settings** -> **Build**:
   - Change **Dockerfile Path** to: `Dockerfile.vowel`
3. Go to **Settings** -> **Networking**:
   - Generate domain or copy private networking domain (e.g. `http://<service-name>.railway.internal:8000`).
4. Copy this service's internal domain into `VOWEL_SERVICE_URL` variable in your Main Web Service (Step 3).

---

#### Step 5: Database Migration (Optional but Recommended)
Run schema migrations against the Railway MySQL database:
- You can connect via Railway CLI or run migration command once inside your service terminal:
```bash
npm run server:migrate
```

---

### Option B: Deploy via Railway CLI

1. Install Railway CLI:
```powershell
npm install -g @railway/cli
```
2. Log in to your Railway account:
```powershell
railway login
```
3. Link your project directory:
```powershell
railway link
```
4. Deploy the project:
```powershell
railway up
```

---

## 🔒 Required Environment Variables Summary

| Variable | Recommended Value | Purpose |
|---|---|---|
| `JWT_SECRET` | `<random-64-char-hex>` | Encrypts JWT authentication tokens |
| `NODE_ENV` | `production` | Enables production optimizations & static asset serving |
| `MYSQL_URL` | `${{MySQL.MYSQL_URL}}` | Auto-provided by Railway MySQL reference |
| `VOWEL_SERVICE_URL` | `http://vowel-service.railway.internal:8000` | Points Express backend proxy to Python FastAPI Vowel AI service |

---

## ✅ Deployment Verification Checklist

- [x] Express backend configured with `MYSQL_URL` support and fallback store.
- [x] Express configured to serve built React static bundle (`dist/index.html`).
- [x] Express `/vowel-api` proxy created for forwarding speech requests to Python service.
- [x] Dockerfile created for Web/Express service.
- [x] Dockerfile.vowel created for Python FastAPI Vowel AI service.
- [x] `railway.json` and `.dockerignore` generated.
