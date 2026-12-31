# Prépare une mise en ligne : liste tous les fichiers de l'appli dans sw.js
# et augmente le numéro de version du cache (archipel-vN -> archipel-vN+1).
# Usage : powershell -File tools/release.ps1
$root = Split-Path -Parent $PSScriptRoot
$sw = Join-Path $root 'sw.js'
$text = [IO.File]::ReadAllText($sw)

$files = @('./', 'index.html', 'manifest.webmanifest')
foreach ($dir in 'css', 'js', 'carte', 'icons') {
  Get-ChildItem -Path (Join-Path $root $dir) -Recurse -File |
    Where-Object { $_.Extension -in '.css', '.js', '.png', '.svg', '.webp' } |
    Sort-Object FullName |
    ForEach-Object { $files += $_.FullName.Substring($root.Length + 1).Replace('\', '/') }
}
$list = "const FILES = [`n" + (($files | ForEach-Object { "  '$_'," }) -join "`n") + "`n];"
$text = [regex]::Replace($text, '(?s)const FILES = \[.*?\];', $list)

$m = [regex]::Match($text, "archipel-v(\d+)")
$next = [int]$m.Groups[1].Value + 1
$text = $text.Replace($m.Value, "archipel-v$next")

[IO.File]::WriteAllText($sw, $text, (New-Object Text.UTF8Encoding $false))
Write-Output "sw.js : $($files.Count) fichiers, version archipel-v$next"
