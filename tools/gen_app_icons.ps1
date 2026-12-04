# Sinh biểu tượng "Thêm vào Màn hình chính" từ logo bệnh viện (quyết định 2026-12-04, Q1):
# cả logo ngang thu nhỏ, căn giữa trên nền trắng vuông.
# Chỉ dùng System.Drawing có sẵn trong Windows PowerShell 5.1, không cài thêm gì.
# Chạy: powershell -NoProfile -ExecutionPolicy Bypass -File tools/gen_app_icons.ps1
# Ghi đè: public/icons/apple-touch-icon.png (180), icon-192.png (192), icon-512.png (512).
# Phương án dự phòng (chữ thập teal, Node thuần): node tools/gen_app_icons.mjs

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$LogoPath = Join-Path $Root 'public\brand\quan-y-7a-logo.jpg'
$OutDir = Join-Path $Root 'public\icons'

# Lề mỗi bên, tính theo cạnh biểu tượng (0.08 = 8%). Logo ngang nên chiều rộng quyết định cỡ vẽ.
$MarginRatio = 0.08
$Sizes = [ordered]@{ 'apple-touch-icon.png' = 180; 'icon-192.png' = 192; 'icon-512.png' = 512 }

$logo = [System.Drawing.Image]::FromFile($LogoPath)
try {
  Write-Host ("Logo: {0}x{1}" -f $logo.Width, $logo.Height)
  foreach ($name in $Sizes.Keys) {
    $size = [int]$Sizes[$name]
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.Clear([System.Drawing.Color]::White)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

      $avail = $size * (1 - 2 * $MarginRatio)
      $scale = [Math]::Min($avail / $logo.Width, $avail / $logo.Height)
      $w = [int][Math]::Round($logo.Width * $scale)
      $h = [int][Math]::Round($logo.Height * $scale)
      $x = [int][Math]::Floor(($size - $w) / 2)
      $y = [int][Math]::Floor(($size - $h) / 2)

      # TileFlipXY tránh viền xám ở mép khi nội suy bicubic.
      $attr = New-Object System.Drawing.Imaging.ImageAttributes
      $attr.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
      $dest = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
      $g.DrawImage($logo, $dest, 0, 0, $logo.Width, $logo.Height, [System.Drawing.GraphicsUnit]::Pixel, $attr)
      $attr.Dispose()

      $out = Join-Path $OutDir $name
      $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
      Write-Host ("{0}: {1}x{1}, logo {2}x{3} tai ({4},{5})" -f $name, $size, $w, $h, $x, $y)
    } finally {
      $g.Dispose()
      $bmp.Dispose()
    }
  }
} finally {
  $logo.Dispose()
}
