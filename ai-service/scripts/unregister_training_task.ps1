param(
    [string]$TaskName = "AIService-TrainModels-Daily"
)

try {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction Stop
} catch {
    Write-Error "Xoa scheduled task that bai: $($_.Exception.Message)"
    exit 1
}

Write-Output "Da xoa scheduled task: $TaskName"
exit 0
