param([Parameter(Mandatory=$true)][string]$SourceDirectory)
$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Drawing
$root=Split-Path $PSScriptRoot -Parent;$sourceRoot=(Resolve-Path $SourceDirectory).Path
function ReadSource($name){return [Drawing.Bitmap]::FromFile((Join-Path $sourceRoot ('art-'+$name+'.png')))}
function Encode($bitmap){$stream=[IO.MemoryStream]::new();$bitmap.Save($stream,[Drawing.Imaging.ImageFormat]::Png);$value='data:image/png;base64,'+[Convert]::ToBase64String($stream.ToArray());$stream.Dispose();return $value}
function Cell($image,$col,$row,$cols,$rows,$size){
 $left=[int][Math]::Round($col*$image.Width/$cols);$top=[int][Math]::Round($row*$image.Height/$rows)
 $right=[int][Math]::Round(($col+1)*$image.Width/$cols);$bottom=[int][Math]::Round(($row+1)*$image.Height/$rows)
 $tile=[Drawing.Bitmap]::new($size,$size);$g=[Drawing.Graphics]::FromImage($tile)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
 $g.DrawImage($image,[Drawing.Rectangle]::new(0,0,$size,$size),[Drawing.Rectangle]::new($left,$top,$right-$left,$bottom-$top),[Drawing.GraphicsUnit]::Pixel);$g.Dispose();return $tile
}
function Bounds($image){
 $minX=$image.Width;$minY=$image.Height;$maxX=-1;$maxY=-1
 for($y=0;$y -lt $image.Height;$y++){for($x=0;$x -lt $image.Width;$x++){
  $c=$image.GetPixel($x,$y)
  if($c.A -lt 125){$image.SetPixel($x,$y,[Drawing.Color]::Transparent);continue}
  $image.SetPixel($x,$y,[Drawing.Color]::FromArgb(255,$c.R,$c.G,$c.B))
  $minX=[Math]::Min($minX,$x);$minY=[Math]::Min($minY,$y);$maxX=[Math]::Max($maxX,$x);$maxY=[Math]::Max($maxY,$y)
 }}
 if($maxX -lt 0){throw 'Empty atlas cell'};return @($minX,$minY,$maxX,$maxY)
}
function Align($image,$bounds,$size,$scale,$rootY){
 $out=[Drawing.Bitmap]::new($size,$size);$g=[Drawing.Graphics]::FromImage($out)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[Drawing.Drawing2D.PixelOffsetMode]::Half
 $center=($bounds[0]+$bounds[2])/2
 $g.DrawImage($image,[Drawing.RectangleF]::new([single]($size/2-$center*$scale),[single]($rootY-$bounds[3]*$scale),[single]($image.Width*$scale),[single]($image.Height*$scale)))
 $g.Dispose();return $out
}
$vegetation=[ordered]@{};$source=ReadSource 'vegetation';$vegAtlas=[Drawing.Bitmap]::new(512,768)
$kinds=@('spruce','birch','oak','bush','scrub','bilberry')
for($row=0;$row -lt 6;$row++){
 $cells=@();$bounds=@();$union=@(999,999,-1,-1)
 for($col=0;$col -lt 4;$col++){$tile=Cell $source $col $row 4 6 128;$b=Bounds $tile;$cells+=,$tile;$bounds+=,$b;for($i=0;$i -lt 2;$i++){$union[$i]=[Math]::Min($union[$i],$b[$i]);$union[$i+2]=[Math]::Max($union[$i+2],$b[$i+2])}}
 $size=if($row -lt 3){128}else{64};$rootY=if($row -lt 3){120}else{56}
 $scale=[Math]::Min(($size-12)/($union[2]-$union[0]+1),($size-14)/($union[3]-$union[1]+1));$frames=@()
 for($col=0;$col -lt 4;$col++){
  # Shared row scale, per-frame root anchor; the roots never float in the wind.
  $frame=Align $cells[$col] $bounds[$col] $size $scale $rootY
  $frames+=Encode $frame;$g=[Drawing.Graphics]::FromImage($vegAtlas);$g.DrawImageUnscaled($frame,$col*128+([int](128-$size)/2),$row*128+128-$size);$g.Dispose();$frame.Dispose();$cells[$col].Dispose()
 };$vegetation[$kinds[$row]]=$frames
}
$source.Dispose();$vegAtlas.Save((Join-Path $root 'assets/vegetation-wind.png'),[Drawing.Imaging.ImageFormat]::Png);$vegAtlas.Dispose()
$decor=[ordered]@{};$source=ReadSource 'props';$propAtlas=[Drawing.Bitmap]::new(384,576)
$names=@('kelp','lily','mushrooms','barrel','well','lamp','flag','clothes','nets','crane','signboard','bunting','lighthouse-0','lighthouse-1','lighthouse-2','lighthouse-3','butterfly-0','butterfly-1','gull-0','gull-1','dragonfly-0','dragonfly-1','leaves','fishing-rod')
for($i=0;$i -lt 24;$i++){
 $col=$i%4;$row=[int][Math]::Floor($i/4);$size=if($i -ge 4 -and $i -le 15){96}else{64}
 $tile=Cell $source $col $row 4 6 $size;$b=Bounds $tile;$scale=[Math]::Min(($size-8)/($b[2]-$b[0]+1),($size-10)/($b[3]-$b[1]+1))
 $frame=Align $tile $b $size $scale ([int]($size*.86));$tile.Dispose()
 $g=[Drawing.Graphics]::FromImage($propAtlas);$g.DrawImageUnscaled($frame,$col*96,$row*96);$g.Dispose()
 if($names[$i] -eq 'fishing-rod'){
  $b=Bounds $frame;$crop=$frame.Clone([Drawing.Rectangle]::new($b[0],$b[1],$b[2]-$b[0]+1,$b[3]-$b[1]+1),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $rod=[Drawing.Bitmap]::new(64,8);$g=[Drawing.Graphics]::FromImage($rod);$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.DrawImage($crop,[Drawing.Rectangle]::new(0,0,64,8));$g.Dispose();$decor[$names[$i]]=Encode $rod;$rod.Dispose();$crop.Dispose()
 }else{$decor[$names[$i]]=Encode $frame};$frame.Dispose()
}
$source.Dispose();$propAtlas.Save((Join-Path $root 'assets/coastal-props.png'),[Drawing.Imaging.ImageFormat]::Png);$propAtlas.Dispose()
# Reusable raster masks: decoded once, never redrawn as vector effects at runtime.
$shadow=[Drawing.Bitmap]::new(64,24);$glow=[Drawing.Bitmap]::new(64,64)
for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){
 $r=[Math]::Sqrt([Math]::Pow(($x-31.5)/32,2)+[Math]::Pow(($y-31.5)/32,2));$a=[int](255*[Math]::Pow([Math]::Max([double]0,[double](1-$r)),2));$glow.SetPixel($x,$y,[Drawing.Color]::FromArgb($a,255,184,84))
 if($y -lt 24){$r=[Math]::Sqrt([Math]::Pow(($x-31.5)/32,2)+[Math]::Pow(($y-11.5)/12,2));$a=[int](255*[Math]::Pow([Math]::Max([double]0,[double](1-$r)),.65));$shadow.SetPixel($x,$y,[Drawing.Color]::FromArgb($a,23,30,28))}
}}
$decor['shadow']=Encode $shadow;$decor['glow']=Encode $glow;$shadow.Dispose();$glow.Dispose()
$biome=[ordered]@{};$source=ReadSource 'biome';$names=@('granite','lichen','mountain-heath','forest-floor')
for($i=0;$i -lt 4;$i++){$tile=Cell $source $i 0 4 1 64;$biome[$names[$i]]=Encode $tile;$tile.Dispose()};$source.Dispose()
$dining=[ordered]@{};$source=ReadSource 'dining';$diningAtlas=[Drawing.Bitmap]::new(384,480)
$names=@('table-plain','table-cloth','table-deluxe','chair-plain','chair-padded','kitchen-0','kitchen-1','kitchen-2','kitchen-3','shelf','painting','rug','plant','chandelier','service-cart','plate','tank-1','tank-2','tank-3','curtains')
for($i=0;$i -lt 20;$i++){$col=$i%4;$row=[int][Math]::Floor($i/4);$tile=Cell $source $col $row 4 5 96;$b=Bounds $tile;$scale=[Math]::Min(88/($b[2]-$b[0]+1),82/($b[3]-$b[1]+1));$frame=Align $tile $b 96 $scale 86;$dining[$names[$i]]=Encode $frame;$g=[Drawing.Graphics]::FromImage($diningAtlas);$g.DrawImageUnscaled($frame,$col*96,$row*96);$g.Dispose();$frame.Dispose();$tile.Dispose()}
$source.Dispose();$diningAtlas.Save((Join-Path $root 'assets/restaurant-layers.png'),[Drawing.Imaging.ImageFormat]::Png);$diningAtlas.Dispose()
$source=ReadSource 'room';$room=[Drawing.Bitmap]::new(768,432);$g=[Drawing.Graphics]::FromImage($room);$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.DrawImage($source,[Drawing.Rectangle]::new(0,0,768,432));$g.Dispose();$source.Dispose();$room.Save((Join-Path $root 'assets/restaurant-room.png'),[Drawing.Imaging.ImageFormat]::Png)
$data='// Original raster art. Regenerate with tests/normalize-art-direction.ps1.'+"`n"+'window.FjordFritert.VEGETATION_ART='+($vegetation|ConvertTo-Json -Depth 4 -Compress)+';'+"`n"+'window.FjordFritert.DECO_ART='+($decor|ConvertTo-Json -Depth 3 -Compress)+';'+"`n"+'window.FjordFritert.BIOME_ART='+($biome|ConvertTo-Json -Depth 3 -Compress)+';'+"`n"+'window.FjordFritert.DINING_ART='+($dining|ConvertTo-Json -Depth 3 -Compress)+';'+"`n"+'window.FjordFritert.RESTAURANT_ROOM='+((Encode $room)|ConvertTo-Json -Compress)+';'+"`n";$room.Dispose()
[IO.File]::WriteAllText((Join-Path $root 'src/artDirectionData.js'),$data,[Text.UTF8Encoding]::new($false));Get-Item (Join-Path $root 'src/artDirectionData.js') | Select-Object Name,Length
