param([Parameter(Mandatory=$true)][string]$Source)
$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Drawing
$root=Split-Path $PSScriptRoot -Parent
$picture=[Drawing.Bitmap]::FromFile((Resolve-Path $Source).Path)
$atlas=[Drawing.Bitmap]::new(384,352)
$entries=[ordered]@{}; $tiles=@(); $bounds=@()
function Encode($image){$stream=[IO.MemoryStream]::new();$image.Save($stream,[Drawing.Imaging.ImageFormat]::Png);$result='data:image/png;base64,'+[Convert]::ToBase64String($stream.ToArray());$stream.Dispose();return $result}
for($i=0;$i -lt 6;$i++){
 $col=$i%3;$isTower=$i -lt 3;$top=if($isTower){0}else{700};$height=if($isTower){680}else{324}
 $tile=$picture.Clone([Drawing.Rectangle]::new($col*512,$top,512,$height),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $minX=512;$minY=$height;$maxX=-1;$maxY=-1
 for($y=0;$y -lt $height;$y++){for($x=0;$x -lt 512;$x++){
  $c=$tile.GetPixel($x,$y)
  if($c.A -lt 220){$tile.SetPixel($x,$y,[Drawing.Color]::Transparent);continue}
  $tile.SetPixel($x,$y,[Drawing.Color]::FromArgb(255,$c.R,$c.G,$c.B))
  $minX=[Math]::Min($minX,$x);$maxX=[Math]::Max($maxX,$x);$minY=[Math]::Min($minY,$y);$maxY=[Math]::Max($maxY,$y)
 }}
 $tiles+=,$tile;$bounds+=,@($minX,$minY,$maxX,$maxY)
}
# One scale and baseline per row, so funding a stage never shifts the foundation.
for($i=0;$i -lt 6;$i++){
 $isTower=$i -lt 3;$first=if($isTower){0}else{3};$last=$first+2
 $maxWidth=0;$maxHeight=0
 for($j=$first;$j -le $last;$j++){$b=$bounds[$j];$maxWidth=[Math]::Max($maxWidth,$b[2]-$b[0]+1);$maxHeight=[Math]::Max($maxHeight,$b[3]-$b[1]+1)}
 $height=if($isTower){256}else{96};$rootY=if($isTower){246}else{89}
 $scale=[Math]::Min(116/$maxWidth,($height-14)/$maxHeight)
 $frame=[Drawing.Bitmap]::new(128,$height);$g=[Drawing.Graphics]::FromImage($frame)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
 $b=$bounds[$i];$center=($b[0]+$b[2])/2
 $g.DrawImage($tiles[$i],[Drawing.RectangleF]::new([single](64-$center*$scale),[single]($rootY-$b[3]*$scale),[single](512*$scale),[single]($tiles[$i].Height*$scale)));$g.Dispose()
 $name=if($isTower){'lighthouse-'+($i+1)}else{@('plaque-feast','plaque-lighthouse','plaque-atlas')[$i-3]}
 $entries[$name]=Encode $frame
 $g=[Drawing.Graphics]::FromImage($atlas);$g.DrawImageUnscaled($frame,($i%3)*128,$(if($isTower){0}else{256}));$g.Dispose();$frame.Dispose();$tiles[$i].Dispose()
}
$picture.Dispose();$atlas.Save((Join-Path $root 'assets/village-projects.png'),[Drawing.Imaging.ImageFormat]::Png);$atlas.Dispose()
[IO.File]::WriteAllText((Join-Path $root 'src/projectArtData.js'),('// Six original normalized project sprites.'+"`n"+'window.FjordFritert.PROJECT_ART='+($entries|ConvertTo-Json -Compress)+';'+"`n"),[Text.UTF8Encoding]::new($false))
