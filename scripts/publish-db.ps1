# Publish database files to a new GitHub branch without switching the shared folder's branch.
#   powershell -ExecutionPolicy Bypass -File scripts\publish-db.ps1
# Uses a temporary git index on top of origin/main. It never deletes files and asks before pushing.
param([string]$Branch = 'feature/db-schema-complete')
$root = Split-Path $PSScriptRoot -Parent
$paths = @(
    'db', 'scripts', 'data/geo', '.github/workflows/db.yml',
    'docs/03-db-schema.md', 'docs/11-wallet-shipping.md', 'docs/13-geo-data.md', 'docs/14-event-bus.md',
    'docs/17-deployment-database.md', 'docs/21-roadmap.md', 'KAREM.md', 'DATABASE.md', 'THEMES-KAREM.md'
)
function Assert-Ok($step) { if ($LASTEXITCODE -ne 0) { throw "FAILED: $step" } }

Push-Location $root
$index = Join-Path $env:TEMP ('matgr-index-' + [guid]::NewGuid())
try {
    git fetch origin
    Assert-Ok 'git fetch'
    $env:GIT_INDEX_FILE = $index
    git read-tree origin/main
    Assert-Ok 'git read-tree'
    git add --ignore-removal -- $paths
    Assert-Ok 'git add'
    $tree = git write-tree
    Assert-Ok 'git write-tree'
    if ($tree -eq (git rev-parse 'origin/main^{tree}')) { Write-Host 'Nothing to publish.'; return }
    git --no-pager diff --stat origin/main $tree
    if ((Read-Host "Push these changes to ${Branch}? (y/n)") -ne 'y') { Write-Host 'Cancelled.'; return }
    $commit = git commit-tree $tree -p origin/main -m '[db] schema, migrations, seeds, tests and docs'
    Assert-Ok 'git commit-tree'
    git push origin "${commit}:refs/heads/$Branch"
    Assert-Ok 'git push'
    Write-Host "Pushed. Open a pull request from $Branch." -ForegroundColor Green
}
finally {
    Remove-Item Env:GIT_INDEX_FILE -ErrorAction SilentlyContinue
    Remove-Item $index -ErrorAction SilentlyContinue
    Pop-Location
}
