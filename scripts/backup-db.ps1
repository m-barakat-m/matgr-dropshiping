# Back up one database (custom format) plus cluster roles. Needs PostgreSQL client tools.
#   powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1 -Database matgr
# Old files are deleted only when -KeepDays is given.
param(
    [Parameter(Mandatory = $true)][string]$Database,
    [string]$OutDir = (Join-Path $env:USERPROFILE 'matgr-backups'),
    [int]$KeepDays = 0
)
$found = (Get-Command pg_dump -ErrorAction SilentlyContinue).Source
$bin = if ($found) { Split-Path $found } else { $null }
if (-not $bin) {
    $bin = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\pg_dump.exe' -ErrorAction SilentlyContinue |
        Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
        Select-Object -First 1 -ExpandProperty DirectoryName
}
if (-not $bin) { Write-Host 'PostgreSQL tools not found' -ForegroundColor Yellow; exit 1 }
if (-not $env:PGUSER) { $env:PGUSER = 'postgres' }

New-Item -ItemType Directory -Force $OutDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$dump = Join-Path $OutDir "$Database-$stamp.dump"
$roles = Join-Path $OutDir "roles-$stamp.sql"

& (Join-Path $bin 'pg_dump.exe') -Fc -d $Database -f $dump
if ($LASTEXITCODE -ne 0) { throw 'FAILED: pg_dump' }
& (Join-Path $bin 'pg_dumpall.exe') --roles-only --no-role-passwords -f $roles
if ($LASTEXITCODE -ne 0) { throw 'FAILED: pg_dumpall' }

if ($KeepDays -gt 0) {
    $limit = (Get-Date).AddDays(-$KeepDays)
    Get-ChildItem $OutDir -File | Where-Object {
        ($_.Name -like "$Database-*.dump" -or $_.Name -like 'roles-*.sql') -and $_.LastWriteTime -lt $limit
    } | Remove-Item
}
Write-Host "Backup written: $dump" -ForegroundColor Green
