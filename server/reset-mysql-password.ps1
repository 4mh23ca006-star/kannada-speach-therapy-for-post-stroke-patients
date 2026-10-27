# MySQL Root Password Reset Script
# Run this as Administrator in PowerShell

$MySQLBin = "C:\Program Files\MySQL\MySQL Server 8.0\bin"
$NewPassword = "KannadaAid@2026"
$InitFile = "$env:TEMP\mysql_reset.sql"

Write-Host "=== MySQL Root Password Reset ===" -ForegroundColor Cyan
Write-Host ""

# Write the init SQL file
@"
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY '$NewPassword';
ALTER USER 'root'@'127.0.0.1' IDENTIFIED WITH mysql_native_password BY '$NewPassword';
FLUSH PRIVILEGES;
"@ | Out-File -FilePath $InitFile -Encoding UTF8 -NoNewline

Write-Host "Step 1: Stopping MySQL80 service..." -ForegroundColor Yellow
net stop MySQL80 2>&1 | Out-Null
Start-Sleep -Seconds 2

Write-Host "Step 2: Starting MySQL with --skip-grant-tables..." -ForegroundColor Yellow
$mysqldArgs = "--init-file=`"$InitFile`" --skip-grant-tables --skip-networking --console"
$proc = Start-Process -FilePath "$MySQLBin\mysqld.exe" -ArgumentList $mysqldArgs -PassThru -NoNewWindow
Start-Sleep -Seconds 5

Write-Host "Step 3: Stopping temporary instance..." -ForegroundColor Yellow
Stop-Process -Name "mysqld" -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host "Step 4: Restarting MySQL80 service normally..." -ForegroundColor Yellow
net start MySQL80 2>&1 | Out-Null
Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Step 5: Testing new password..." -ForegroundColor Yellow
$result = & "$MySQLBin\mysql.exe" -h 127.0.0.1 -P 3306 -u root -p"$NewPassword" -e "SELECT 'Connection successful!' AS result;" 2>&1
Write-Host $result

Write-Host ""
if ($result -match "Connection successful") {
    Write-Host "✅ SUCCESS! MySQL root password has been reset to: $NewPassword" -ForegroundColor Green
    Write-Host "   You can now run: npm run server:migrate" -ForegroundColor Green
} else {
    Write-Host "⚠️  Test failed. Please try connecting in MySQL Workbench with password: $NewPassword" -ForegroundColor Red
}

# Cleanup
Remove-Item $InitFile -ErrorAction SilentlyContinue
