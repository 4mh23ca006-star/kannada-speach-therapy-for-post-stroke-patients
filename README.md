# 🌸 Kannada Speak Aid (ಸ್ವರ ವಾಣಿ)

A multi-user Kannada speech-therapy and aphasia rehabilitation platform featuring real-time acoustic analysis, patient assessment tracking, personalized practice plans, and therapist dashboard.

---

## ✨ Features
- **Speech Practice & Acoustic Analysis**: Real-time Kannada vowel and word articulation analysis with formant frequency (F1/F2) scoring.
- **Therapist & Patient Portals**: Dedicated interfaces for speech therapists and patients with progress charts, SOAP notes, and appointments.
- **100% Private Local Storage**: Backed by **SQLite** (`database.sqlite`) — no MySQL installation required, zero external telemetry.
- **Offline & Cloud Ready**: Fully functional locally in clinical environments or deployable as a cloud service (Render, Railway).

## 📁 Project Structure

- `frontend/` — React application, static assets, and Vite entry point.
- `backend/server/` — Express API and SQLite data access.
- `backend/vowel-service/` — Python/FastAPI vowel analysis service and model.
- `database/` — Local SQLite database and Supabase configuration, functions, and migrations.
- Root configuration files — shared package scripts, TypeScript, Vite, Docker, and deployment settings.

Run Supabase CLI commands from `database/` so the CLI finds `supabase/config.toml`.

---

## 🚀 Quick Start (Local Development)

### 1. Install Dependencies
```powershell
npm install
```

### 2. Set up the Python Vowel Service
Create `.venv` once if it does not exist, then install the service requirements:
```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\backend\vowel-service\requirements.txt
```
If `.venv` already exists or is active, skip the `py -m venv .venv` command and use its Python to install the requirements.

### 3. Launch All Services
To use one shared therapist login locally, set these values in your private `.env` file before starting. The password must be at least 12 characters:
```dotenv
THERAPIST_SHARED_EMAIL=doctor@your-clinic.example
THERAPIST_SHARED_PASSWORD=replace-with-a-private-12-plus-character-password
THERAPIST_SHARED_NAME=Clinic Therapist
```
On startup, the backend creates this account, assigns the existing patient roster to it, and assigns new patient accounts to it. Doctors share this identity; actions are not attributed to individual doctors. Do not commit `.env` or share the password in source control.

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

Local development stores data in [`database/local.sqlite`](database/local.sqlite). The Docker app uses a separate database at `/data/database.sqlite`, persisted in the Docker volume `kannada-speak-aid-data`. The local database commands below do not show Docker data.

### Option A: Visual App (Recommended)
Open **DB Browser for SQLite** (free from [sqlitebrowser.org](https://sqlitebrowser.org/)), click **Open Database**, and select `database/local.sqlite`.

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

### View Docker Data

The Docker volume is managed by Docker Desktop. To open a consistent snapshot in DB Browser for SQLite, run these commands in PowerShell from the project folder:

```powershell
$copy = Join-Path $env:TEMP "kannada-speak-aid-docker-$((Get-Date).ToString('yyyyMMdd-HHmmss')).sqlite"
docker exec kannada-speak-aid node -e "const fs=require('fs');const Database=require('better-sqlite3');const target='/tmp/kannada-speak-aid-docker.sqlite';if(fs.existsSync(target))fs.unlinkSync(target);const db=new Database('/data/database.sqlite',{readonly:true});db.backup(target).then(()=>db.close()).catch(error=>{console.error(error);process.exit(1)})"
if ($LASTEXITCODE -ne 0) { throw "Could not create a consistent database snapshot." }
docker cp kannada-speak-aid:/tmp/kannada-speak-aid-docker.sqlite $copy
Start-Process "C:\Program Files\DB Browser for SQLite\DB Browser for SQLite.exe" -ArgumentList $copy
```

In DB Browser, open the `speech_attempts` table to see practice history and `patients` to see patient profiles. The copied snapshot contains personal data; keep it private and delete it from `$env:TEMP` when finished. Do not edit the snapshot expecting changes to update the running app.

---

## 🚂 Deploying to Railway

Railway builds the frontend and Node/Python services together using the repository's `Dockerfile`.

1. Push the repository to GitHub. Include `backend/vowel-service/vowel_model.joblib` if you want the trained Python vowel classifier enabled; the large training dataset is not needed at runtime.
2. In Railway, create a project from the GitHub repository and deploy from the repository root.
3. Add a Railway volume mounted at `/data`. SQLite data is otherwise lost when the service restarts or redeploys.
4. Add these service variables:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | A strong random secret; generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `DB_PATH` | `/data/database.sqlite` |
   | `THERAPIST_SIGNUP_ENABLED` | `false` unless public therapist registration is intended |
   | `THERAPIST_SHARED_EMAIL` | One clinic email for the shared therapist account |
   | `THERAPIST_SHARED_PASSWORD` | Private password for that account (12+ characters) |
   | `THERAPIST_SHARED_NAME` | Optional display name; defaults to `Clinic Therapist` |

When both shared therapist variables are set, the backend provisions one therapist account from them, assigns the patient roster to it, and restricts therapist access to that account. The shared therapist can view all patients and create patient-specific plans, appointments, reminders, and assessments. All doctors using that login share the same identity, so their actions are not attributed to individual doctors. Keep the password in private deployment settings or the ignored local `.env`; never commit it.

Open `/login?role=therapist` to sign in with the configured shared account. The patient login defaults to the patient role.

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
