param(
    [string]$TaskName = "AIService-TrainModels-Daily",
    [string]$StartTime = "02:00"
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$trainScript = Join-Path $scriptDir "train_models.ps1"

if (-not (Test-Path $trainScript)) {
    Write-Error "Khong tim thay script train: $trainScript"
    exit 1
}

$timeParts = $StartTime.Split(':')
if ($timeParts.Count -ne 2) {
    Write-Error "StartTime khong hop le. Dinh dang: HH:mm"
    exit 1
}

$hour = [int]$timeParts[0]
$minute = [int]$timeParts[1]
$now = Get-Date
$startAt = Get-Date -Year $now.Year -Month $now.Month -Day $now.Day -Hour $hour -Minute $minute -Second 0
if ($startAt -lt $now) {
    $startAt = $startAt.AddDays(1)
}

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$trainScript`""
$trigger = New-ScheduledTaskTrigger -Daily -At $startAt
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited

try {
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Description "Daily retraining for AI service models" -Force | Out-Null
} catch {
    Write-Error "Tao scheduled task that bai: $($_.Exception.Message)"
    exit 1
}

Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State | Format-Table -AutoSize | Out-String | Write-Output
Get-ScheduledTaskInfo -TaskName $TaskName | Select-Object LastRunTime, NextRunTime, LastTaskResult | Format-Table -AutoSize | Out-String | Write-Output
exit 0
