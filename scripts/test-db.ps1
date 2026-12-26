# Local database test. Needs PostgreSQL 15+ installed (no Docker needed).
#   powershell -ExecutionPolicy Bypass -File scripts\test-db.ps1
# Creates a new temporary database, tests it, then drops it. Existing databases are not touched.
# Cluster roles app_user / app_admin / app_worker are created and remain.
$root = Split-Path $PSScriptRoot -Parent
$utf8 = New-Object System.Text.UTF8Encoding($false)

$psql = (Get-Command psql -ErrorAction SilentlyContinue).Source
if (-not $psql) {
    $psql = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
        Sort-Object { [int]$_.Directory.Parent.Name } -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}
if (-not $psql) {
    Write-Host 'PostgreSQL not found. Install it with: winget install PostgreSQL.PostgreSQL.16' -ForegroundColor Yellow
    exit 1
}

if (-not $env:PGHOST) { $env:PGHOST = 'localhost' }
if (-not $env:PGUSER) { $env:PGUSER = 'postgres' }
$env:PGCLIENTENCODING = 'UTF8'
$askedPassword = -not $env:PGPASSWORD
if ($askedPassword) {
    $secure = Read-Host "Password for PostgreSQL user $env:PGUSER" -AsSecureString
    $env:PGPASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
}

$db = 'matgr_test_' + (Get-Date -Format 'yyyyMMddHHmmss')
$temp = Join-Path $env:TEMP "$db.sql"
$created = $false

function Invoke-Psql($arguments, $step) {
    & $psql -q -v ON_ERROR_STOP=1 @arguments
    if ($LASTEXITCODE -ne 0) { throw "FAILED: $step" }
}
function Invoke-Migration($file, $direction) {
    $parts = [IO.File]::ReadAllText($file.FullName) -split '-- migrate:down'
    $sql = if ($direction -eq 'up') { $parts[0] } else { $parts[1] }
    [IO.File]::WriteAllText($temp, $sql, $utf8)
    Invoke-Psql @('-1', '-d', $db, '-f', $temp) "$($file.Name) ($direction)"
}

Push-Location $root
try {
    $version = & $psql -d postgres -tAc 'SHOW server_version_num'
    if ($LASTEXITCODE -ne 0) { throw 'FAILED: cannot connect (check the password and that the service is running)' }
    if ([int]$version -lt 150000) { throw "FAILED: PostgreSQL 15+ is required, found $version" }

    Invoke-Psql @('-d', 'postgres', '-c', "CREATE DATABASE $db ENCODING 'UTF8' TEMPLATE template0") 'create database'
    $created = $true

    $migrations = @(Get-ChildItem 'db\migrations\*.sql' | Sort-Object Name)
    foreach ($m in $migrations) { Invoke-Migration $m 'up' }
    foreach ($i in ($migrations.Count - 1)..0) { Invoke-Migration $migrations[$i] 'down' }
    foreach ($m in $migrations) { Invoke-Migration $m 'up' }

    $seeds = @(Get-ChildItem 'scripts\seed\*.sql' | Sort-Object Name)
    foreach ($s in $seeds + $seeds) { Invoke-Psql @('-d', $db, '-f', "scripts/seed/$($s.Name)") $s.Name }

    foreach ($t in Get-ChildItem 'db\tests\*.sql' | Sort-Object Name) {
        Invoke-Psql @('-d', $db, '-f', "db/tests/$($t.Name)") $t.Name
    }
    # backup and restore check: dump the tested database, restore it, compare the seeded data
    $bin = Split-Path $psql
    $dump = Join-Path $env:TEMP "$db.dump"
    $restored = "${db}_restore"
    & (Join-Path $bin 'pg_dump.exe') -Fc -d $db -f $dump
    if ($LASTEXITCODE -ne 0) { throw 'FAILED: pg_dump' }
    Invoke-Psql @('-d', 'postgres', '-c', "CREATE DATABASE $restored ENCODING 'UTF8' TEMPLATE template0") 'create restore database'
    try {
        & (Join-Path $bin 'pg_restore.exe') --exit-on-error -d $restored $dump
        if ($LASTEXITCODE -ne 0) { throw 'FAILED: pg_restore' }
        $query = 'SELECT (SELECT count(*) FROM cities) || ''/'' || (SELECT count(*) FROM role_permissions) || ''/'' || (SELECT count(*) FROM pg_policies)'
        $before = & $psql -d $db -tAc $query
        $after = & $psql -d $restored -tAc $query
        if ($before -ne $after) { throw "FAILED: restored data differs ($before vs $after)" }
        Write-Host 'backup and restore check passed'
    }
    finally {
        & $psql -q -d postgres -c "DROP DATABASE $restored"
        Remove-Item $dump -ErrorAction SilentlyContinue
    }
    Write-Host 'ALL DATABASE TESTS PASSED' -ForegroundColor Green
}
finally {
    if ($created) { & $psql -q -d postgres -c "DROP DATABASE $db" }
    Remove-Item $temp -ErrorAction SilentlyContinue
    if ($askedPassword) { Remove-Item Env:PGPASSWORD }
    Pop-Location
}
