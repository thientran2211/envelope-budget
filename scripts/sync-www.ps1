param(
  [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

$wwwDir = Join-Path $ProjectRoot "www"
if (Test-Path $wwwDir) {
  Remove-Item -Path $wwwDir -Recurse -Force
}
New-Item -ItemType Directory -Path $wwwDir -Force | Out-Null

$assets = @(
  "index.html",
  "styles.css",
  "budget-core.js",
  "i18n.js",
  "app.js",
  "icon.svg",
  "manifest.webmanifest",
  "sw.js"
)

foreach ($file in $assets) {
  $src = Join-Path $ProjectRoot $file
  if (Test-Path $src) {
    Copy-Item -Path $src -Destination (Join-Path $wwwDir $file) -Force
  }
}

Write-Host "Synced $($assets.Count) web assets into $wwwDir"
