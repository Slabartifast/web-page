param([Parameter(Mandatory=$true)][string]$Source)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Split-Path $PSScriptRoot -Parent
$sourceImage=[Drawing.Bitmap]::FromFile((Resolve-Path $Source).Path)
$atlas=[Drawing.Bitmap]::new(256,192)
$graphics=[Drawing.Graphics]::FromImage($atlas)
$graphics.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$graphics.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
$graphics.DrawImage($sourceImage,[Drawing.Rectangle]::new(0,0,256,192))
$graphics.Dispose();$sourceImage.Dispose()
$atlas.Save((Join-Path $root 'assets/water-tiles.png'),[Drawing.Imaging.ImageFormat]::Png)
function Encode($bitmap){
 $stream=[IO.MemoryStream]::new();$bitmap.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
 $value='data:image/png;base64,'+[Convert]::ToBase64String($stream.ToArray());$stream.Dispose();return $value
}
$base=[ordered]@{}
$palettes=@(@('pond-shallow',0,75,148,152),@('pond-deep',0,39,102,115),@('river',1,71,151,170),@('fjord',2,40,110,139),@('sea-shallow',2,59,142,164),@('sea-deep',2,27,68,100))
foreach($entry in $palettes){
 $tile=$atlas.Clone([Drawing.Rectangle]::new(0,([int]$entry[1]*64),64,64),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $sum=0;for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){$c=$tile.GetPixel($x,$y);$sum+=($c.R+$c.G+$c.B)/3}}
 $mean=$sum/4096
 for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){
  $c=$tile.GetPixel($x,$y);$detail=[Math]::Clamp([double]((($c.R+$c.G+$c.B)/3-$mean)*.24),[double]-5,[double]2)
  $tile.SetPixel($x,$y,[Drawing.Color]::FromArgb(255,([int]([double]$entry[2]+$detail)),([int]([double]$entry[3]+$detail)),([int]([double]$entry[4]+$detail))))
 }}
 $base[$entry[0]]=Encode $tile;$tile.Dispose()
}
$motion=[ordered]@{};$overlay=[Drawing.Bitmap]::new(256,192)
$kinds=@('pond','river','sea');$thresholds=@(89,108,105)
for($row=0;$row -lt 3;$row++){
 $frames=@()
 for($frame=0;$frame -lt 4;$frame++){
  $tile=$atlas.Clone([Drawing.Rectangle]::new(($frame*64),($row*64),64,64),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
  for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){
   $c=$tile.GetPixel($x,$y);$light=($c.R+$c.G+$c.B)/3
   $alpha=[int](255*[Math]::Clamp([double](($light-$thresholds[$row])/24),[double]0,[double]1))
   # Fade the slot edges, so isolated sprites never reveal their square boundary.
   $edge=[Math]::Min([Math]::Min($x,63-$x),[Math]::Min($y,63-$y))
   $alpha=[int]($alpha*[Math]::Min([double]1,[double]($edge/6)))
   $color=[Drawing.Color]::FromArgb($alpha,179,225,222)
   $tile.SetPixel($x,$y,$color);$overlay.SetPixel($frame*64+$x,$row*64+$y,$color)
  }}
  $frames+=Encode $tile;$tile.Dispose()
 }
 $motion[$kinds[$row]]=$frames
}
$overlay.Save((Join-Path $root 'assets/water-motion.png'),[Drawing.Imaging.ImageFormat]::Png)
$overlay.Dispose();$atlas.Dispose()
$js='// Original generated water tiles, normalized to 64px cells. See assets/WATER-20261219.md.'+"`n"+'Object.assign(window.FjordFritert.CALM_WATER_ART,'+($base|ConvertTo-Json -Depth 4 -Compress)+');'+"`n"+'window.FjordFritert.WATER_SPRITES='+($motion|ConvertTo-Json -Depth 4 -Compress)+';'+"`n"
[IO.File]::WriteAllText((Join-Path $root 'src/waterArtData.js'),$js,[Text.UTF8Encoding]::new($false))
Get-Item (Join-Path $root 'src/waterArtData.js'),(Join-Path $root 'assets/water-tiles.png'),(Join-Path $root 'assets/water-motion.png') | Select-Object Name,Length
