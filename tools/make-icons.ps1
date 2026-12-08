# Fabrique les icônes PNG de l'appli (une petite île avec un phare).
Add-Type -AssemblyName System.Drawing
$out = (Resolve-Path (Join-Path $PSScriptRoot "..\icons")).Path

function C($hex) { return [System.Drawing.ColorTranslator]::FromHtml($hex) }

function New-Icon([int]$size, [string]$name, [double]$zoom) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear((C "#3f8fb0"))
  $k = $size / 512.0
  # Dessin prévu sur 512 px, centré, puis réduit de $zoom (zone sûre des icônes "maskable")
  $P = { param($pts) $pts | ForEach-Object { New-Object System.Drawing.PointF ([float](($_[0] - 256) * $zoom * $k + $size / 2)), ([float](($_[1] - 256) * $zoom * $k + $size / 2)) } }
  $R = { param($x, $y, $w, $h) New-Object System.Drawing.RectangleF ([float](($x - 256) * $zoom * $k + $size / 2)), ([float](($y - 256) * $zoom * $k + $size / 2)), ([float]($w * $zoom * $k)), ([float]($h * $zoom * $k)) }
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (C "#357b98")), [System.Drawing.PointF[]](& $P @(@(70,350),@(120,290),@(276,268),@(430,300),@(460,350),@(380,410),@(150,415))))
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (C "#e8d49a")), [System.Drawing.PointF[]](& $P @(@(80,330),@(130,262),@(276,240),@(420,272),@(448,330),@(372,385),@(160,390))))
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (C "#7cb35a")), [System.Drawing.PointF[]](& $P @(@(118,318),@(160,268),@(276,252),@(392,280),@(410,322),@(350,360),@(178,362))))
  # phare
  $g.FillRectangle((New-Object System.Drawing.SolidBrush (C "#f2f2ee")), (& $R 286 150 44 140))
  $g.FillRectangle((New-Object System.Drawing.SolidBrush (C "#c8463a")), (& $R 286 196 44 30))
  $g.FillRectangle((New-Object System.Drawing.SolidBrush (C "#c8463a")), (& $R 286 256 44 28))
  $g.FillRectangle((New-Object System.Drawing.SolidBrush (C "#ffd65a")), (& $R 290 122 36 28))
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (C "#c8463a")), [System.Drawing.PointF[]](& $P @(@(278,124),@(308,88),@(338,124))))
  # cabane
  $g.FillRectangle((New-Object System.Drawing.SolidBrush (C "#e8dcc0")), (& $R 176 250 76 56))
  $g.FillPolygon((New-Object System.Drawing.SolidBrush (C "#b5523b")), [System.Drawing.PointF[]](& $P @(@(166,254),@(214,212),@(262,254))))
  $g.Dispose()
  $bmp.Save((Join-Path $out $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

New-Icon 192 "icon-192.png" 1.0
New-Icon 512 "icon-512.png" 1.0
New-Icon 512 "icon-maskable-512.png" 0.78
Write-Output "Icônes créées dans $out"
