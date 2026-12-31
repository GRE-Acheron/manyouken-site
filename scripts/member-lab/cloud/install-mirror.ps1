$ErrorActionPreference='Stop'
$dir=Join-Path $HOME 'ManyoukenDev/member-vault'
$program=Join-Path $dir 'mirror'
$cloud=Join-Path $program 'cloud'
if(!(Test-Path -LiteralPath (Join-Path $dir 'access.key'))){throw 'Cloud vault must be configured first'}
New-Item -ItemType Directory -Force -Path $cloud | Out-Null
foreach($file in 'vault-check.mjs','verify-snapshot.mjs'){
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $cloud -Force
}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '../ledger.mjs') -Destination $program -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'mirror.ps1') -Destination $program -Force
$runner=Join-Path $program 'mirror.ps1'
$name='Manyoken-Trial-Backup-Mirror'
$action=New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -Argument ('-NoProfile -NonInteractive -WindowStyle Hidden -File "'+$runner+'"')
$trigger=New-ScheduledTaskTrigger -Daily -At '02:15'
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartInterval (New-TimeSpan -Minutes 15) -RestartCount 3 -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
$user=New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $name -Action $action -Principal $user -Trigger $trigger -Settings $settings -Description 'Verify an encrypted copy of the Manyoken trial backup while signed in.' -ErrorAction Stop | Out-Null
Start-ScheduledTask -TaskName $name
