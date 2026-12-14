# Cria o atalho "WebCode Video" na area de trabalho. Uso: npm run atalho
$root = Split-Path $PSScriptRoot -Parent
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'WebCode Video.lnk'))
$link.TargetPath = (Get-Command node).Source
$link.Arguments = '"' + (Join-Path $root 'scripts\abrir.mjs') + '"'
$link.WorkingDirectory = $root
$link.IconLocation = Join-Path $root 'public\icons\icon.ico'
$link.WindowStyle = 7
$link.Save()
Write-Output "Atalho criado: $($link.FullName)"
