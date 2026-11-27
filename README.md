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

## 🚂 Deploying to Railway

Railway builds the frontend and Node/Python services together using the repository's `Dockerfile`.

1. Push the repository to GitHub. Include `src/components/vowel-service/vowel_model.joblib` if you want the trained Python vowel classifier enabled; the large training dataset is not needed at runtime.
2. In Railway, create a project from the GitHub repository and deploy from the repository root.
3. Add a Railway volume mounted at `/data`. SQLite data is otherwise lost when the service restarts or redeploys.
4. Add these service variables:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | A strong random secret; generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `DB_PATH` | `/data/database.sqlite` |
   | `THERAPIST_SIGNUP_ENABLED` | `false` unless public therapist registration is intended |

   Leave `VITE_SUPABASE_URL` unset so the frontend sends API requests to its own Railway domain. Railway provides `PORT` automatically.
5. After deployment, open the service's **Settings → Networking**, generate a public domain, and use that URL to access the app.

Run a single application replica when using SQLite. The database is stored on the Railway volume and is not shared across replicas.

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
