# Updates the changed frontend files from main. No branch switch, nothing staged.
git fetch origin main
$files = @(
  "frontend/package.json","frontend/package-lock.json",
  "frontend/src/app/dashboard/account/page.tsx","frontend/src/app/dashboard/help/reliability/page.tsx",
  "frontend/src/app/dashboard/settings/page.tsx","frontend/src/app/dashboard/themes/page.tsx",
  "frontend/src/app/dashboard/themes/customize/page.tsx","frontend/src/app/providers.tsx",
  "frontend/src/app/store/[subdomain]/page.tsx",
  "frontend/src/features/analytics","frontend/src/features/auth/AuthCard.tsx","frontend/src/features/auth/AuthScreen.tsx",
  "frontend/src/features/dashboard/DashboardLayout.tsx","frontend/src/features/dashboard/Overview.tsx",
  "frontend/src/features/dashboard/Sidebar.tsx","frontend/src/features/dashboard/TopBar.tsx",
  "frontend/src/features/dashboard/navigation.ts","frontend/src/features/dashboard/sample.ts",
  "frontend/src/features/help/ReliabilityHelp.tsx","frontend/src/features/orders/OrderCells.tsx",
  "frontend/src/features/orders/ReliabilityDots.tsx","frontend/src/features/orders/reliability.ts",
  "frontend/src/features/settings/Account.tsx","frontend/src/features/settings/Settings.tsx",
  "frontend/src/features/storefront/CartView.tsx","frontend/src/features/storefront/HomeView.tsx",
  "frontend/src/features/storefront/ProductCard.tsx","frontend/src/features/storefront/ProductView.tsx",
  "frontend/src/features/storefront/StoreFooter.tsx","frontend/src/features/storefront/StoreNavbar.tsx",
  "frontend/src/features/storefront/StorefrontShell.tsx","frontend/src/features/storefront/model.ts",
  "frontend/src/features/storefront/useStoreTheme.ts","frontend/src/features/stores/StoreForm.tsx",
  "frontend/src/features/theme-config","frontend/src/features/theme-studio","frontend/src/features/wallet","frontend/tests/wallet.test.ts",
  "frontend/src/features/stats","frontend/src/features/gateways","frontend/src/lib/api.ts",
  "frontend/src/widgets/Button.tsx","frontend/src/widgets/Icon.tsx","frontend/src/widgets/LanguageSelect.tsx",
  "frontend/src/widgets/Menu.tsx","frontend/src/widgets/Preferences.tsx","frontend/src/widgets/SegmentedControl.tsx",
  "frontend/src/widgets/StatCard.tsx","frontend/src/widgets/Tabs.tsx","frontend/src/widgets/charts",
  "frontend/src/widgets/preferences-context.tsx",
  "frontend/src/widgets/StateViews.tsx","frontend/src/features/session/useSession.ts",
  "frontend/src/features/audit","frontend/src/features/admin/Audit.tsx","frontend/src/features/admin/AdminLayout.tsx",
  "frontend/src/app/dashboard/audit","frontend/src/app/admin/audit",
  "frontend/tests/analytics.test.ts","frontend/tests/reliability.test.ts","frontend/tests/theme-config.test.ts",
  "locales/ar/translation.json","locales/en/translation.json",
  "docs/05-theme-system.md","docs/09-widgets.md",
  "frontend/src/widgets/SkipLink.tsx"
)
$files += "frontend/src/features/storefront"
$files += "frontend/src/app/globals.css","frontend/src/app/layout.tsx","docs/08-design-system.md"
# Back up files that teammates may have edited locally.
$backup = Join-Path $env:TEMP ("matgr-backup-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
New-Item -ItemType Directory -Path $backup -ErrorAction Stop | Out-Null
Copy-Item -LiteralPath "locales/ar/translation.json" -Destination (Join-Path $backup "ar.translation.json") -ErrorAction Stop
Copy-Item -LiteralPath "locales/en/translation.json" -Destination (Join-Path $backup "en.translation.json") -ErrorAction Stop
Copy-Item -LiteralPath "frontend/package.json" -Destination (Join-Path $backup "package.json") -ErrorAction Stop
Write-Host "Backup saved in $backup"
git --literal-pathspecs restore --source=origin/main --worktree -- $files
if ($LASTEXITCODE -ne 0) { Write-Host "Update failed."; exit 1 }
Remove-Item -ErrorAction SilentlyContinue -LiteralPath "frontend/src/features/dashboard/SalesChart.tsx","frontend/src/features/storefront/ProductGrid.tsx","frontend/src/features/themes/Themes.tsx"
Set-Location frontend; npm install; Set-Location ..
Write-Host "Frontend updated. Restart npm run dev."
