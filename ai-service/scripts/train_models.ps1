$projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$pythonExe = Join-Path $projectRoot ".venv\Scripts\python.exe"
$scriptPath = Join-Path $PSScriptRoot "train_models.py"

if (-not (Test-Path $pythonExe)) {
    Write-Error "Khong tim thay Python trong .venv: $pythonExe"
    exit 1
}

if (-not (Test-Path $scriptPath)) {
    Write-Error "Khong tim thay script train model: $scriptPath"
    exit 1
}

& $pythonExe $scriptPath
exit $LASTEXITCODE
