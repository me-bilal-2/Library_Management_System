<#
PowerShell helper to manage the backend server (start/stop/restart/seed).
Usage:
  .\manage-server.ps1 -Action start  # start server in background and write PID to backend/server.pid
  .\manage-server.ps1 -Action stop   # stop background server using PID file
  .\manage-server.ps1 -Action restart
  .\manage-server.ps1 -Action seed   # run seed script once
Options:
  -Port <port>        Port to set in environment (default 3000)
  -JwtSecret <secret> JWT secret (default: change_this_to_a_secure_secret)
#>
param(
  [Parameter(Mandatory=$true)]
  [ValidateSet('start','stop','restart','seed','status')]
  [string]$Action,

  [int]$Port = 3000,
  [string]$JwtSecret = "change_this_to_a_secure_secret"
)

Push-Location -Path $PSScriptRoot

$pidFile = Join-Path $PSScriptRoot 'server.pid'

function Start-Server {
  Write-Output "Installing dependencies (if needed)..."
  npm install | Out-Null
  Write-Output "Running seed script..."
  node seed.js
  Write-Output "Starting server in background on port $Port..."
  $env:PORT = [string]$Port
  $env:JWT_SECRET = $JwtSecret
  $proc = Start-Process -NoNewWindow -FilePath node -ArgumentList 'server.js' -PassThru
  $procId = $proc.Id
  Set-Content -Path $pidFile -Value $procId
  Write-Output "Server started (PID: $procId). PID written to $pidFile"
}

function Stop-Server {
  if (-Not (Test-Path $pidFile)) {
    Write-Warning "PID file not found ($pidFile). No background server to stop."
    return
  }
  $pid = Get-Content $pidFile | Select-Object -First 1
  if (-Not $pid) { Write-Warning "PID file empty."; return }
  try {
    Get-Process -Id $pid -ErrorAction Stop | Stop-Process -Force
    Remove-Item $pidFile -ErrorAction SilentlyContinue
    Write-Output "Stopped server (PID: $pid) and removed PID file."
  } catch {
    Write-Warning "Failed to stop process with PID $pid. It may not be running. Removing PID file.";
    Remove-Item $pidFile -ErrorAction SilentlyContinue
  }
}

function Status-Server {
  if (-Not (Test-Path $pidFile)) { Write-Output "No PID file found. Server likely not running (or started without this script)."; return }
  $pid = Get-Content $pidFile | Select-Object -First 1
  try {
    $p = Get-Process -Id $pid -ErrorAction Stop
    Write-Output "Server running (PID: $pid) - ProcessName: $($p.ProcessName)"
  } catch {
    Write-Output "PID file exists but process $pid not running.";
  }
}

switch ($Action) {
  'start' { Start-Server }
  'stop' { Stop-Server }
  'restart' { Stop-Server; Start-Server }
  'seed' { npm install | Out-Null; node seed.js }
  'status' { Status-Server }
}

Pop-Location
