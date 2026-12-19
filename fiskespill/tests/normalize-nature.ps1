param([Parameter(Mandatory=$true)][string]$Source)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Split-Path $PSScriptRoot -Parent
$sourceImage=[Drawing.Bitmap]::FromFile((Resolve-Path $Source).Path)
$atlas=[Drawing.Bitmap]::new(256,256)
$names=@('grass-short','grass-arch','grass-seed','grass-dry','clover','daisies','bluebells','heather','fern-small','fern-wide','scrub','bilberry','moss-stone','pebbles','fallen-branch','leaf-litter')
$sprites=[ordered]@{}
for($index=0;$index -lt 16;$index++){
 $row=[int][Math]::Floor($index/4);$col=$index%4
 $left=[int][Math]::Round($col*$sourceImage.Width/4);$top=[int][Math]::Round($row*$sourceImage.Height/4)
 $right=[int][Math]::Round(($col+1)*$sourceImage.Width/4);$bottom=[int][Math]::Round(($row+1)*$sourceImage.Height/4)
 $tile=[Drawing.Bitmap]::new(64,64);$g=[Drawing.Graphics]::FromImage($tile)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
 $g.DrawImage($sourceImage,[Drawing.Rectangle]::new(0,0,64,64),[Drawing.Rectangle]::new($left,$top,$right-$left,$bottom-$top),[Drawing.GraphicsUnit]::Pixel);$g.Dispose()
 $seen=[bool[]]::new(4096);$maxY=0
 for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){
  $offset=$y*64+$x;if($seen[$offset]){continue}
  $c=$tile.GetPixel($x,$y);$seen[$offset]=$true
  if($c.A -lt 105){$tile.SetPixel($x,$y,[Drawing.Color]::Transparent);continue}
  $queue=[Collections.Generic.Queue[int]]::new();$component=[Collections.Generic.List[int]]::new();$queue.Enqueue($offset)
  while($queue.Count){
   $point=$queue.Dequeue();$component.Add($point);$px=$point%64;$py=[int][Math]::Floor($point/64)
   for($dy=-1;$dy -le 1;$dy++){for($dx=-1;$dx -le 1;$dx++){
    $nx=$px+$dx;$ny=$py+$dy;if($nx -lt 0 -or $nx -ge 64 -or $ny -lt 0 -or $ny -ge 64){continue}
    $next=$ny*64+$nx;if($seen[$next]){continue};$seen[$next]=$true
    $nc=$tile.GetPixel($nx,$ny);if($nc.A -ge 105){$queue.Enqueue($next)}else{$tile.SetPixel($nx,$ny,[Drawing.Color]::Transparent)}
   }}
  }
  foreach($point in $component){$px=$point%64;$py=[int][Math]::Floor($point/64)
   if($component.Count -lt 4){$tile.SetPixel($px,$py,[Drawing.Color]::Transparent)}else{$maxY=[Math]::Max($maxY,$py)}
  }
 }}
 $aligned=[Drawing.Bitmap]::new(64,64);$g=[Drawing.Graphics]::FromImage($aligned)
 $g.DrawImageUnscaled($tile,0,(55-$maxY));$g.Dispose();$tile.Dispose()
 $g=[Drawing.Graphics]::FromImage($atlas);$g.DrawImageUnscaled($aligned,$col*64,$row*64);$g.Dispose()
 $stream=[IO.MemoryStream]::new();$aligned.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
 $sprites[$names[$index]]='data:image/png;base64,'+[Convert]::ToBase64String($stream.ToArray());$stream.Dispose();$aligned.Dispose()
}
$sourceImage.Dispose();$atlas.Save((Join-Path $root 'assets/nature-variants.png'),[Drawing.Imaging.ImageFormat]::Png);$atlas.Dispose()
$js='// Sixteen original nature sprites, 64px transparent cells, ground anchor y=55.'+"`n"+'window.FjordFritert.NATURE_ART='+($sprites|ConvertTo-Json -Depth 3 -Compress)+';'+"`n"
[IO.File]::WriteAllText((Join-Path $root 'src/natureArtData.js'),$js,[Text.UTF8Encoding]::new($false))
Get-Item (Join-Path $root 'src/natureArtData.js'),(Join-Path $root 'assets/nature-variants.png') | Select-Object Name,Length
