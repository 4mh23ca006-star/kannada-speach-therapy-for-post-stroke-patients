# =============================================================
# Kannada Speak Aid -- Master Startup Script
# Starts all 3 services:
#   1. Express/Node  Backend   -> Port 3001
#   2. Python Vowel AI Service -> Port 8000
#   3. Vite Frontend           -> Port 8080  (this window)
# =============================================================

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$vowelDir    = Join-Path $projectRoot "src\components\vowel-service"

function Write-Line { param([string]$Text, [string]$Color = "Cyan")
    Write-Host $Text -ForegroundColor $Color
}

function Kill-Port { param([int]$Port)
    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        foreach ($c in $conns) {
            if ($c.OwningProcess -gt 0 -and $c.OwningProcess -ne $PID) {
                Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
            }
        }
    } catch {}
}

function Test-PortOpen { param([int]$Port, [int]$TimeoutMs = 800)
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $async  = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        $ok     = $async.AsyncWaitHandle.WaitOne($TimeoutMs, $false)
        $client.Close()
        return $ok
    } catch { return $false }
}

Write-Line ""
Write-Line "============================================================" "Cyan"
Write-Line " Kannada Speak Aid -- Full Stack Launcher" "Cyan"
Write-Line " Frontend :8080  |  Backend :3001  |  AI Service :8000" "Cyan"
Write-Line "============================================================" "Cyan"

# --- Step 0: Free stale ports ---
Write-Line "`n[0/4] Freeing ports 3001, 8000, 8080..." "Yellow"
foreach ($port in @(3001, 8000, 8080)) { Kill-Port $port }
Start-Sleep -Milliseconds 800
Write-Line "  OK - Ports cleared." "Green"

# --- Step 1: Express Backend (Port 3001) ---
Write-Line "`n[1/4] Starting Express Backend (Port 3001)..." "Yellow"
$backendCmd = "Set-Location '$projectRoot'; " +
    "Write-Host '--- Kannada Speak Aid: Backend Server (Port 3001) ---' -ForegroundColor Green; " +
    "npm run server:start"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd -WindowStyle Normal
Write-Line "  OK - Backend window launched." "Green"

# --- Step 2: Python Vowel AI Service (Port 8000) ---
Write-Line "`n[2/4] Starting Python Vowel AI Service (Port 8000)..." "Yellow"
$modelPath = Join-Path $vowelDir "vowel_model.joblib"
$venvPy    = Join-Path $projectRoot ".venv\Scripts\python.exe"
$pyCmd     = if (Test-Path $venvPy) { "`"$venvPy`"" } else { "python" }

if (-not (Test-Path $modelPath)) {
    Write-Line "  WARNING: vowel_model.joblib not found -- will auto-train first." "Magenta"
    $vowelCmd = "Set-Location '$vowelDir'; " +
        "Write-Host 'Training: extracting features...' -ForegroundColor Yellow; " +
        "& $pyCmd extract_features.py; " +
        "Write-Host 'Training: fitting model...' -ForegroundColor Yellow; " +
        "& $pyCmd train.py; " +
        "Write-Host 'Training complete! Starting service...' -ForegroundColor Green; " +
        "& $pyCmd -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload"
} else {
    $modelSizeKB = [math]::Round((Get-Item $modelPath).Length / 1KB, 0)
    Write-Line "  OK - Found vowel_model.joblib ($modelSizeKB KB), skipping training." "Green"
    $vowelCmd = "Set-Location '$vowelDir'; " +
        "Write-Host '--- Kannada Vowel AI Service (Port 8000) ---' -ForegroundColor Cyan; " +
        "& $pyCmd -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload"
}
Start-Process powershell -ArgumentList "-NoExit", "-Command", $vowelCmd -WindowStyle Normal
Write-Line "  OK - Python AI window launched." "Green"

# --- Step 3: Wait for services ---
Write-Line "`n[3/4] Waiting for services to come online (up to 25 s)..." "Yellow"
$maxWait = 25
$waited  = 0
$backendReady = $false
$vowelReady   = $false

while ($waited -lt $maxWait) {
    Start-Sleep -Seconds 1
    $waited++

    if (-not $backendReady -and (Test-PortOpen 3001)) {
        Write-Line "  ONLINE - Backend  (Port 3001) ready after ${waited}s" "Green"
        $backendReady = $true
    }
    if (-not $vowelReady -and (Test-PortOpen 8000)) {
        Write-Line "  ONLINE - Vowel AI (Port 8000) ready after ${waited}s" "Green"
        $vowelReady = $true
    }

    if ($backendReady -and $vowelReady) { break }

    if ($waited % 5 -eq 0) {
        $status = @()
        if (-not $backendReady) { $status += "Backend" }
        if (-not $vowelReady)   { $status += "VowelAI" }
        Write-Line "  Waiting... ($waited/$maxWait s) still pending: $($status -join ', ')" "DarkGray"
    }
}

if (-not $backendReady) {
    Write-Line "  WARNING: Backend (Port 3001) did not respond -- check its window for errors." "Magenta"
}
if (-not $vowelReady) {
    Write-Line "  WARNING: Vowel AI (Port 8000) did not respond -- check its window for errors." "Magenta"
}

# --- Step 4: Launch frontend + browser ---
Write-Line "`n[4/4] Launching Vite Frontend (Port 8080)..." "Green"
Start-Sleep -Seconds 1
Start-Process "http://localhost:8080/"

Write-Line ""
Write-Line "============================================================" "Cyan"
Write-Line "  App    -> http://localhost:8080/" "Cyan"
Write-Line "  API    -> http://localhost:3001/" "Cyan"
Write-Line "  AI     -> http://127.0.0.1:8000/health" "Cyan"
Write-Line "============================================================" "Cyan"
Write-Line "  Tip: Close this window to stop the Vite frontend." "DarkGray"
Write-Line "  The Backend and AI Service run in their own windows." "DarkGray"
Write-Line ""

Set-Location $projectRoot
npm run dev:web
