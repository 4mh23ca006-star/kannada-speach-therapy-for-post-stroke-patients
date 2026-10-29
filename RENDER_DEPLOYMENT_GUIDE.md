# 🌐 Deploying Kannada Speak Aid to Render (Free Cloud Hosting)

This guide takes you step-by-step through deploying **Kannada Speak Aid** to [Render](https://render.com) with a live public URL (e.g., `https://kannada-speak-aid.onrender.com`).

---

## 📋 Prerequisites
1. A **GitHub** account (free at [github.com](https://github.com)).
2. A **Render** account (free at [render.com](https://render.com) — sign in with your GitHub account).

---

## 🚀 Step 1: Push Your Code to GitHub

Open PowerShell in your project folder and run:
```powershell
git add .
git commit -m "Configure SQLite and Render cloud deployment"
git push origin main
```
*(If you haven't linked a GitHub repo yet, create a new repository on GitHub and run `git remote add origin <your-repo-url>` followed by `git push -u origin main`).*

---

## 🚀 Step 2: Deploy on Render

1. Go to **[dashboard.render.com](https://dashboard.render.com/)**.
2. Click **"New +"** (top right) → Select **"Web Service"**.
3. Choose **"Build and deploy from a Git repository"** → click **Next**.
4. Select your **`kannada-speak-aid`** repository from the list (click *Connect*).
5. Render will automatically detect your `Dockerfile`!
   * **Name**: `kannada-speak-aid`
   * **Region**: Choose closest (e.g. `Singapore` or `Frankfurt`)
   * **Instance Type**: Select **Free**
6. Scroll down to **Environment Variables** (or click **Add Environment Variable**):
   * `NODE_ENV`: `production`
   * `JWT_SECRET`: Click "Generate" or type a secret password
7. Click **"Deploy Web Service"**!

---

## ⏱️ What Happens Next?
* Render will automatically build the React Vite frontend, package the Express server, SQLite database, and Python Vowel AI service.
* In ~3–5 minutes, your status will turn **"Live"** with a green checkmark!
* Your public URL will be visible at the top:
  👉 **`https://kannada-speak-aid.onrender.com`**

---

## 🔒 Confidentiality & Security on Render
* **HTTPS / SSL**: Automatically enabled (green padlock).
* **Private Network**: Your SQLite database is contained inside your private container.
* **Authentication**: Password hashing with `bcrypt` and signed `JWT` tokens.
