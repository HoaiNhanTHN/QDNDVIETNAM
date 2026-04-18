param(
    [switch]$SkipInstall
)

$projectRoot = Split-Path -Parent $PSScriptRoot
$pythonExe = Join-Path $projectRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $pythonExe)) {
    Write-Error "Khong tim thay Python trong .venv: $pythonExe"
    Write-Host "Hay tao moi venv tai thu muc goc: py -m venv .venv"
    exit 1
}

Set-Location $PSScriptRoot

if (-not $SkipInstall) {
    & $pythonExe -m pip install -r requirements.txt
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Cai dependencies that bai."
        exit $LASTEXITCODE
    }
}

& $pythonExe main.py
exit $LASTEXITCODE
