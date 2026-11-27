# Builds the installer and publishes it as a GitHub release.
# The installed app checks this repo's releases on every launch.
#
# Usage:  1. Bump "version" in package.json (e.g. 1.0.1)
#         2. Commit and push your changes
#         3. Run:  .\release.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$tag = "v$version"

Remove-Item dist -Recurse -Force -ErrorAction SilentlyContinue
npx electron-builder --win nsis --publish never
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }

$exe = "dist\Tier-List-Maker-Setup-$version.exe"
gh release create $tag $exe "$exe.blockmap" dist\latest.yml --title "Tier List Maker $version" --notes "Tier List Maker $version"
if ($LASTEXITCODE -ne 0) { throw 'Release failed' }
Write-Host "Published $tag"
