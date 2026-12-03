# Builds GameSphere 1 and publishes it as a GitHub release, so installed copies auto-update.
# Usage: bump "version" in package.json, then run:  powershell -File release.ps1
# Needs the GH_TOKEN user environment variable (a GitHub token with Contents read/write).
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$owner = 'Gemy17'; $repo = 'gamesphere-1'
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$tok = [Environment]::GetEnvironmentVariable('GH_TOKEN', 'User')
if (-not $tok) { throw 'GH_TOKEN is not set.' }
$h = @{ Authorization = "Bearer $tok"; 'User-Agent' = 'gamesphere-build'; Accept = 'application/vnd.github+json' }

# 1. Build (through a short drive letter, because long folder paths break the installer tool)
if (Test-Path dist) { Remove-Item -Recurse -Force dist }
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
$letter = @('Q','R','T','U','V','W','X','Y') | Where-Object { -not (Test-Path "$($_):\") } | Select-Object -First 1
subst "$($letter):" "$PSScriptRoot"
try { Push-Location "$($letter):\"; npx electron-builder --win --publish never; if ($LASTEXITCODE) { throw 'Build failed' } }
finally { Pop-Location; subst "$($letter):" /d }

$exe = Get-Item "dist\GameSphere 1 Setup $version.exe"
$name = "GameSphere-1-Setup-$version.exe"

# 2. Update info file the app reads to find new versions
$sha = [Convert]::ToBase64String([Security.Cryptography.SHA512]::Create().ComputeHash([IO.File]::ReadAllBytes($exe.FullName)))
$date = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
$yml = "version: $version`nfiles:`n  - url: $name`n    sha512: $sha`n    size: $($exe.Length)`npath: $name`nsha512: $sha`nreleaseDate: '$date'`n"
[IO.File]::WriteAllText("$PSScriptRoot\dist\latest.yml", $yml)

# 3. Create the release (or reuse it) and upload files
try { $rel = Invoke-RestMethod "https://api.github.com/repos/$owner/$repo/releases/tags/v$version" -Headers $h }
catch {
  $body = @{ tag_name = "v$version"; name = "GameSphere 1 v$version"; body = "GameSphere 1 version $version"; draft = $false } | ConvertTo-Json
  $rel = Invoke-RestMethod -Method Post "https://api.github.com/repos/$owner/$repo/releases" -Headers $h -Body $body -ContentType 'application/json'
}
foreach ($f in @(@{ p = $exe.FullName; n = $name; t = 'application/octet-stream' }, @{ p = "$PSScriptRoot\dist\latest.yml"; n = 'latest.yml'; t = 'text/yaml' })) {
  $old = $rel.assets | Where-Object name -eq $f.n
  if ($old) { Invoke-RestMethod -Method Delete "https://api.github.com/repos/$owner/$repo/releases/assets/$($old.id)" -Headers $h | Out-Null }
  $r = Invoke-RestMethod -Method Post "https://uploads.github.com/repos/$owner/$repo/releases/$($rel.id)/assets?name=$($f.n)" -Headers $h -InFile $f.p -ContentType $f.t -TimeoutSec 900
  "uploaded $($r.name)"
}
"Published GameSphere 1 v$version"
