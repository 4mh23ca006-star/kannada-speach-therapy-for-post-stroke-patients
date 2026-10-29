# 🌸 Kannada Speak Aid (ಸ್ವರ ವಾಣಿ)

A multi-user Kannada speech-therapy and aphasia rehabilitation platform featuring real-time acoustic analysis, patient assessment tracking, personalized practice plans, and therapist dashboard.

---

## ✨ Features
- **Speech Practice & Acoustic Analysis**: Real-time Kannada vowel and word articulation analysis with formant frequency (F1/F2) scoring.
- **Therapist & Patient Portals**: Dedicated interfaces for speech therapists and patients with progress charts, SOAP notes, and appointments.
- **100% Private Local Storage**: Backed by **SQLite** (`database.sqlite`) — no MySQL installation required, zero external telemetry.
- **Offline & Cloud Ready**: Fully functional locally in clinical environments or deployable as a cloud service (Render, Railway).

---

## 🚀 Quick Start (Local Development)

### 1. Install Dependencies
```powershell
npm install
```

### 2. Launch All Services
```powershell
npm start
```
*(or run `./start-all.bat` on Windows)*

This starts:
- **Express Backend** → `http://localhost:3001`
- **Vite Frontend** → `http://localhost:8080`
- **Vowel AI Service** → `http://localhost:8000`

---

## 📊 Viewing the Database

All data is stored in [`server/database.sqlite`](server/database.sqlite).

### Option A: Visual App (Recommended)
Open **DB Browser for SQLite** (free from [sqlitebrowser.org](https://sqlitebrowser.org/)), click **Open Database**, and select `server/database.sqlite`.

Or launch it directly from terminal:
```powershell
npm run db:open
```

### Option B: Terminal Table Inspector
```powershell
# View all tables summary
npm run db:view

# View a specific table (e.g. patients, speech_attempts)
npm run db:view patients
npm run db:view speech_attempts
```

---

## 🌐 Cloud Deployment (Render)

Deploying to [Render](https://render.com) is free and takes ~2 minutes:

1. Push this repository to **GitHub**.
2. In Render Dashboard, click **New +** → **Web Service**.
3. Connect your GitHub repository.
4. Render automatically configures:
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run server:start`
5. Click **Deploy Web Service**!

See [`RENDER_DEPLOYMENT_GUIDE.md`](RENDER_DEPLOYMENT_GUIDE.md) for full instructions.
