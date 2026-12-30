$ErrorActionPreference = "Stop"

$DesktopDir = [Environment]::GetFolderPath("Desktop")
$StartMenuDir = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"
$VbsPath = Join-Path $PSScriptRoot "MinnaMaster.vbs"
$WorkDir = Resolve-Path (Join-Path $PSScriptRoot "..")

$WshShell = New-Object -ComObject WScript.Shell

foreach ($TargetDir in @($DesktopDir, $StartMenuDir)) {
  if (Test-Path $TargetDir) {
    $ShortcutPath = Join-Path $TargetDir "Minna Master.lnk"
    $Shortcut = $WshShell.CreateShortcut($ShortcutPath)
    $Shortcut.TargetPath = "wscript.exe"
    $Shortcut.Arguments = "//B `"$VbsPath`""
    $Shortcut.WorkingDirectory = $WorkDir.Path
    $Shortcut.Description = "Minna Master — Ứng dụng học tiếng Nhật cá nhân"
    $Shortcut.IconLocation = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe,0"
    $Shortcut.Save()
    Write-Host "Đã tạo shortcut: $ShortcutPath"
  }
}
