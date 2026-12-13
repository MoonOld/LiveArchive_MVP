# Only run against the dedicated empty livearchive-e2e instance.
$ErrorActionPreference='Stop'
$env:PORT=8261
$api='http://127.0.0.1:8261/api/v1'
$board="$api/boards/2026"
$state=Invoke-RestMethod $board
if ($state.sessions.Count -ne 0) { throw 'Expected an empty test year' }
$poster=(Get-Item "$PSScriptRoot/../frontend/test-results/archive-*/home.png")
$asset=curl.exe -fsS -F "file=@$($poster.FullName);type=image/png" "$api/assets" | ConvertFrom-Json
if (!$asset.id) { throw "Upload failed" }
$record=@{revision=$state.board.revision;title='Persistence check';event_date='2026-09-01';poster=$asset.id}
$created=Invoke-RestMethod "$board/create" -Method Post -ContentType application/json -Body ($record | ConvertTo-Json)
docker compose -p livearchive-e2e restart
if ($LASTEXITCODE) {throw 'Restart failed'}
for ($i=0;$i -lt 35;$i++) {
  try { $after=Invoke-RestMethod $board -TimeoutSec 3;break } catch { Start-Sleep 1 }
}
if ($after.events[0].id -ne $created.event -or $after.sessions[0].id -ne $created.session) {throw 'Lost data'}
$file=Invoke-WebRequest "$api/assets/$($after.events[0].poster_asset_id)"
if ([Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([byte[]]$file.Content)) -ne (Get-FileHash $poster.FullName).Hash) { throw 'Lost image' }
Invoke-RestMethod "$board/delete" -Method Post -ContentType application/json -Body (@{revision=$after.board.revision;SessionID=$created.session}|ConvertTo-Json)
Write-Output "Restart preserved the event, session and SHA-256 of its poster."

