# Start Python Vowel Service (FastAPI)
Write-Host "Starting Kannada Vowel AI Service..." -ForegroundColor Cyan

$serviceDir = Join-Path $PSScriptRoot "src\components\vowel-service"
$venvPy = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
$pyCmd = if (Test-Path $venvPy) { $venvPy } else { "python" }

Set-Location $serviceDir

# Check if requirements installed
& $pyCmd -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload

