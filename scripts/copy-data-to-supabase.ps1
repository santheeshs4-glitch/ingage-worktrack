# Copies the data of this computer (data\db.json: people, tasks, chats, photos, files) into the Supabase database used by the live site.
# Run:  & ".\scripts\copy-data-to-supabase.ps1"
# It asks for the connection string as hidden input, so it is not shown on screen or kept in history.
$ErrorActionPreference = 'Stop'
$app = Split-Path -Parent $PSScriptRoot
Set-Location $app
if (-not (Test-Path 'data\db.json')) { Write-Host 'No data\db.json found in' $app -ForegroundColor Red; exit 1 }

Write-Host ''
Write-Host 'This REPLACES everything on the live site with the data from this computer.' -ForegroundColor Yellow
Write-Host 'Passwords become the ones used on this computer; everyone signs in again.' -ForegroundColor Yellow
Write-Host ''
Write-Host 'Paste the connection string (Vercel: Settings > Environment Variables > POSTGRES_URL,'
Write-Host 'or Supabase: Connect > Transaction pooler, with your password filled in).'
$sec = Read-Host 'Connection string (hidden)' -AsSecureString
$b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try { $url = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
$url = $url.Trim().Trim('"').Trim("'")
if ($url -notmatch '^postgres(ql)?://') { Write-Host 'That does not look like a connection string (it should start with postgres:// or postgresql://).' -ForegroundColor Red; exit 1 }

if (-not (Test-Path 'node_modules\pg')) { Write-Host 'Installing the database package (one time)...'; npm install --no-audit --no-fund | Out-Null }

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
Copy-Item 'data\db.json' ("data\db.backup-$stamp.json")
Write-Host ("Backup of this computer's data saved as data\db.backup-$stamp.json")

$env:DATABASE_URL = $url
try { node scripts/import-to-postgres.js --replace }
finally { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue; $url = $null }
if ($LASTEXITCODE -eq 0) { Write-Host ''; Write-Host 'Done. Open the live site and sign in with your usual username and password.' -ForegroundColor Green }
