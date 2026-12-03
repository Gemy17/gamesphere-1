param([string]$AppDir)
$ErrorActionPreference = 'Stop'
$tok = [Environment]::GetEnvironmentVariable('GH_TOKEN', 'User')
$h = @{ Authorization = "Bearer $tok"; 'User-Agent' = 'gamesphere-build'; Accept = 'application/vnd.github+json' }
$api = 'https://api.github.com/repos/Gemy17/gamesphere-1'
$root = (Resolve-Path $AppDir).Path
$tree = @()
$files = Get-ChildItem $root -Recurse -File
foreach ($f in $files) {
  $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName))
  $blob = Invoke-RestMethod -Method Post -Headers $h "$api/git/blobs" -Body (@{ content = $b64; encoding = 'base64' } | ConvertTo-Json) -ContentType 'application/json'
  $tree += @{ path = $rel; mode = '100644'; type = 'blob'; sha = $blob.sha }
}
$nj = Invoke-RestMethod -Method Post -Headers $h "$api/git/blobs" -Body (@{ content = ''; encoding = 'utf-8' } | ConvertTo-Json) -ContentType 'application/json'
$tree += @{ path = '.nojekyll'; mode = '100644'; type = 'blob'; sha = $nj.sha }
$t = Invoke-RestMethod -Method Post -Headers $h "$api/git/trees" -Body (@{ tree = $tree } | ConvertTo-Json -Depth 5) -ContentType 'application/json'
$parents = @()
try { $ref = Invoke-RestMethod -Headers $h "$api/git/ref/heads/gh-pages"; $parents = @($ref.object.sha) } catch { $ref = $null }
$c = Invoke-RestMethod -Method Post -Headers $h "$api/git/commits" -Body (@{ message = 'GameSphere web (iPhone/iPad)'; tree = $t.sha; parents = $parents } | ConvertTo-Json) -ContentType 'application/json'
if ($ref) { Invoke-RestMethod -Method Patch -Headers $h "$api/git/refs/heads/gh-pages" -Body (@{ sha = $c.sha; force = $true } | ConvertTo-Json) -ContentType 'application/json' | Out-Null }
else { Invoke-RestMethod -Method Post -Headers $h "$api/git/refs" -Body (@{ ref = 'refs/heads/gh-pages'; sha = $c.sha } | ConvertTo-Json) -ContentType 'application/json' | Out-Null }
"pushed $($files.Count + 1) files to gh-pages ($($c.sha.Substring(0,7)))"
try {
  $p = Invoke-RestMethod -Method Post -Headers $h "$api/pages" -Body (@{ source = @{ branch = 'gh-pages'; path = '/' } } | ConvertTo-Json) -ContentType 'application/json'
  "pages enabled: $($p.html_url)"
} catch {
  $p = Invoke-RestMethod -Headers $h "$api/pages"; "pages already on: $($p.html_url) source=$($p.source.branch)"
}
