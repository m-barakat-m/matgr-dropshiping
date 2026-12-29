# Restore a backup into a NEW database. It never overwrites an existing one.
#   powershell -ExecutionPolicy Bypass -File scripts\restore-db.ps1 -File C:\path\matgr.dump -Database matgr_restored
# On a new server, run the matching roles-*.sql file with psql first.
param(
    [Parameter(Mandatory = $true)][string]$File,
    [Parameter(Mandatory = $true)][ValidatePattern('^[a-z_][a-z0-9_]*$')][string]$Database
)
if (-not (Test-Path $File)) { Write-Host "File not found: $File" -ForegroundColor Yellow; exit 1 }
$found = (Get-Command psql -ErrorAction SilentlyContinue).Source
$bin = if ($found) { Split-Path $found } else { $null }
if (-not $bin) {
    $bin = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
        Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
        Select-Object -First 1 -ExpandProperty DirectoryName
}
if (-not $bin) { Write-Host 'PostgreSQL tools not found' -ForegroundColor Yellow; exit 1 }
if (-not $env:PGUSER) { $env:PGUSER = 'postgres' }

& (Join-Path $bin 'psql.exe') -q -v ON_ERROR_STOP=1 -d postgres -c "CREATE DATABASE $Database ENCODING 'UTF8' TEMPLATE template0"
if ($LASTEXITCODE -ne 0) { throw 'FAILED: create database (does it already exist?)' }
& (Join-Path $bin 'pg_restore.exe') --exit-on-error -d $Database $File
if ($LASTEXITCODE -ne 0) { throw 'FAILED: pg_restore' }
Write-Host "Restored into $Database" -ForegroundColor Green
