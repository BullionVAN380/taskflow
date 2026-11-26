$destRoot = "$env:LOCALAPPDATA\Programs\PostgreSQL"
$pgBin = "$destRoot\pgsql\bin"
$pgData = "$destRoot\data17"

if (-not (Test-Path "$pgBin\pg_ctl.exe")) {
  Write-Error "PostgreSQL binaries not found at $pgBin"
  exit 1
}

& "$pgBin\pg_isready.exe" -h localhost -p 5432 -U postgres *> $null
if ($LASTEXITCODE -eq 0) {
  Write-Output "PostgreSQL is already running on localhost:5432."
  exit 0
}

& "$pgBin\pg_ctl.exe" -D $pgData -l "$destRoot\postgres.log" -o "-p 5432" start
& "$pgBin\pg_isready.exe" -h localhost -p 5432 -U postgres
