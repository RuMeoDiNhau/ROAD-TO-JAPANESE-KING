Set WshShell = CreateObject("WScript.Shell")
ScriptDir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
LaunchCmd = "node """ & ScriptDir & "\launch.mjs"""
WshShell.Run LaunchCmd, 0, False
