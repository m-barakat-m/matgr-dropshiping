# Performance check on a temporary database with bulk data. Existing databases are not touched.
#   powershell -ExecutionPolicy Bypass -File scripts\perf-test.ps1
# Writes the query plans to db\perf\result.txt
$root = Split-Path $PSScriptRoot -Parent
$utf8 = New-Object System.Text.UTF8Encoding($false)

$psql = (Get-Command psql -ErrorAction SilentlyContinue).Source
if (-not $psql) {
    $psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
        Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}
if (-not $psql) { Write-Host 'PostgreSQL not found' -ForegroundColor Yellow; exit 1 }

if (-not $env:PGHOST) { $env:PGHOST = 'localhost' }
if (-not $env:PGUSER) { $env:PGUSER = 'postgres' }
$env:PGCLIENTENCODING = 'UTF8'
$askedPassword = -not $env:PGPASSWORD
if ($askedPassword) {
    $secure = Read-Host "Password for PostgreSQL user $env:PGUSER" -AsSecureString
    $env:PGPASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
}

$db = 'matgr_perf_' + (Get-Date -Format 'yyyyMMddHHmmss')
$temp = Join-Path $env:TEMP "$db.sql"
$created = $false

function Invoke-Psql($arguments, $step) {
    & $psql -q -v ON_ERROR_STOP=1 @arguments
    if ($LASTEXITCODE -ne 0) { throw "FAILED: $step" }
}

Push-Location $root
try {
    Invoke-Psql @('-d', 'postgres', '-c', "CREATE DATABASE $db ENCODING 'UTF8' TEMPLATE template0") 'create database'
    $created = $true
    foreach ($m in Get-ChildItem 'db\migrations\*.sql' | Sort-Object Name) {
        $up = ([IO.File]::ReadAllText($m.FullName) -split '-- migrate:down')[0]
        [IO.File]::WriteAllText($temp, $up, $utf8)
        Invoke-Psql @('-1', '-d', $db, '-f', $temp) $m.Name
    }
    foreach ($s in Get-ChildItem 'scripts\seed\*.sql' | Sort-Object Name) {
        Invoke-Psql @('-d', $db, '-f', "scripts/seed/$($s.Name)") $s.Name
    }
    Write-Host 'Loading bulk data...'
    Invoke-Psql @('-d', $db, '-f', 'db/perf/load.sql') 'load'
    Invoke-Psql @('-d', $db, '-f', 'db/perf/queries.sql', '-o', 'db/perf/result.txt') 'queries'
    Select-String -Path 'db\perf\result.txt' -Pattern 'Execution Time|Seq Scan|===' | ForEach-Object { $_.Line }
    Write-Host 'PERF CHECK DONE: db\perf\result.txt' -ForegroundColor Green
}
finally {
    if ($created) { & $psql -q -d postgres -c "DROP DATABASE $db" }
    Remove-Item $temp -ErrorAction SilentlyContinue
    if ($askedPassword) { Remove-Item Env:PGPASSWORD }
    Pop-Location
}
