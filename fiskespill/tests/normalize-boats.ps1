Add-Type -AssemblyName System.Drawing
$source=[System.Drawing.Bitmap]::FromFile((Join-Path (Get-Location) 'assets/boats-atlas.png'))
New-Item -ItemType Directory -Force -Path assets/boats | Out-Null
# Find the clear gutters rather than cutting through the taller cutter row.
function Find-Gutter($bitmap,$axis,$begin,$end,$otherBegin,$otherEnd){
 $best=$begin;$score=[double]::PositiveInfinity
 for($v=$begin;$v -le $end;$v++){
  $count=0;for($q=$otherBegin;$q -lt $otherEnd;$q+=2){$pixel=if($axis -eq 'y'){$bitmap.GetPixel($q,$v)}else{$bitmap.GetPixel($v,$q)};if($pixel.A -gt 80){$count++}}
  $value=$count*1000+[Math]::Abs($v-($begin+$end)/2)
  if($value -lt $score){$score=$value;$best=$v}
 };return $best
}
$cuts=@(0)
foreach($fraction in @(.30,.60)){$cuts+=Find-Gutter $source 'y' ([int]($source.Height*($fraction-.045))) ([int]($source.Height*($fraction+.045))) 0 $source.Width}
$cuts+=$source.Height;$dirs=@('down','right','up','left')
for($row=0;$row -lt 3;$row++){
 $columns=@(0)
 foreach($fraction in @(.25,.50,.75)){$columns+=Find-Gutter $source 'x' ([int]($source.Width*($fraction-.08))) ([int]($source.Width*($fraction+.08))) $cuts[$row] $cuts[$row+1]}
 $columns+=$source.Width
 for($col=0;$col -lt 4;$col++){
  $minX=$columns[$col+1];$maxX=$columns[$col];$minY=$cuts[$row+1];$maxY=$cuts[$row]
  for($y=$cuts[$row];$y -lt $cuts[$row+1];$y++){for($x=$columns[$col];$x -lt $columns[$col+1];$x++){if($source.GetPixel($x,$y).A -gt 80){$minX=[Math]::Min($minX,$x);$maxX=[Math]::Max($maxX,$x);$minY=[Math]::Min($minY,$y);$maxY=[Math]::Max($maxY,$y)}}}
  $rect=[System.Drawing.Rectangle]::new($minX,$minY,$maxX-$minX+1,$maxY-$minY+1);$cell=$source.Clone($rect,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $scale=140/[Math]::Max($cell.Width,$cell.Height)
  $out=[System.Drawing.Bitmap]::new(160,160);$g=[System.Drawing.Graphics]::FromImage($out);$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
  $target=[System.Drawing.RectangleF]::new([single](80-$cell.Width*$scale/2),[single](80-$cell.Height*$scale/2),[single]($cell.Width*$scale),[single]($cell.Height*$scale))
  $g.DrawImage($cell,$target);$out.Save((Join-Path (Get-Location) ('assets/boats/'+($row+1)+'-'+$dirs[$col]+'.png')),[System.Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$out.Dispose();$cell.Dispose()
 }
}
$source.Dispose()
