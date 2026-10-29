# 🌐 Deploying Kannada Speak Aid to Render (Free Cloud Hosting)

Deploy **Kannada Speak Aid** to [Render](https://render.com) with a live public URL (e.g. `https://kannada-speak-aid.onrender.com`).

---

## 📋 Step 1: Push Code to GitHub

```powershell
git add .
git commit -m "Update Render deployment settings and README"
git push origin main
```

---

## 🚀 Step 2: Deploy on Render

1. Go to **[dashboard.render.com](https://dashboard.render.com/)**.
2. Click **"New +"** (top-right button) → Select **"Web Service"**.
3. Choose **"Build and deploy from a Git repository"** → Click **Next**.
4. Select your **`kannada-speak-aid`** repository (click *Connect*).
5. Configure the service settings:
   * **Name**: `kannada-speak-aid`
   * **Language / Runtime**: **`Node`**
   * **Build Command**: `npm install && npm run build`
   * **Start Command**: `npm run server:start`
   * **Instance Type**: **Free**
6. Environment Variables:
   * `NODE_ENV`: `production`
   * `JWT_SECRET`: Click "Generate" (or enter a random 32+ char secret)
7. Click **"Deploy Web Service"**!

---

## ⏱️ Result

* Render builds the app in under 1 minute.
* Your live URL will appear at the top:
  👉 **`https://kannada-speak-aid.onrender.com`**
