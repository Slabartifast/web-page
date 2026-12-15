Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force -Path assets/fisher | Out-Null
$directions=@('down','right','up','left')
$scale=0.285
foreach($action in @('walk','cast','boat')){
 $atlas='assets/fisher-'+$action+'-blue-eyes.png'
 if(-not (Test-Path -LiteralPath $atlas)){$atlas='assets/fisher-'+$action+'-atlas.png'}
 $src=[System.Drawing.Bitmap]::FromFile((Join-Path (Get-Location) $atlas))
 for($row=0;$row -lt 4;$row++){for($col=0;$col -lt 4;$col++){
  $left=[int][Math]::Round($col*$src.Width/4);$top=[int][Math]::Round($row*$src.Height/4);$right=[int][Math]::Round(($col+1)*$src.Width/4);$bottom=[int][Math]::Round(($row+1)*$src.Height/4)
  $rect=New-Object System.Drawing.Rectangle($left,$top,($right-$left),($bottom-$top));$cell=$src.Clone($rect,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $minX=$cell.Width;$minY=$cell.Height;$maxX=0;$maxY=0
  for($y=0;$y -lt $cell.Height;$y++){for($x=0;$x -lt $cell.Width;$x++){if($cell.GetPixel($x,$y).A -gt 70){$minX=[Math]::Min($minX,$x);$minY=[Math]::Min($minY,$y);$maxX=[Math]::Max($maxX,$x);$maxY=[Math]::Max($maxY,$y)}}}
  $headMin=$cell.Width;$headMax=0
  for($y=$minY;$y -lt $minY+($maxY-$minY)*0.23;$y++){for($x=$minX;$x -le $maxX;$x++){if($cell.GetPixel($x,$y).A -gt 90){$headMin=[Math]::Min($headMin,$x);$headMax=[Math]::Max($headMax,$x)}}}
  $anchor=($headMin+$headMax)/2
  $out=New-Object System.Drawing.Bitmap(96,112);$g=[System.Drawing.Graphics]::FromImage($out);$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half;$g.CompositingMode=[System.Drawing.Drawing2D.CompositingMode]::SourceCopy
  $target=New-Object System.Drawing.RectangleF([single](48-$anchor*$scale),[single](104-$maxY*$scale),[single]($cell.Width*$scale),[single]($cell.Height*$scale))
  $g.DrawImage($cell,$target)
  $out.Save((Join-Path (Get-Location) ('assets/fisher/'+$action+'-'+$directions[$row]+'-'+$col+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose();$out.Dispose();$cell.Dispose()
 }};$src.Dispose()
}
# Restore workshop detail from the original drawing instead of enlarging its 128px thumbnail.
$source=[System.Drawing.Bitmap]::FromFile((Join-Path (Get-Location) 'assets/restaurant-workshop.png'))
$out=New-Object System.Drawing.Bitmap(384,384);$g=[System.Drawing.Graphics]::FromImage($out);$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half;$g.DrawImage($source,0,0,384,384)
$out.Save((Join-Path (Get-Location) 'assets/environment/workshop-detailed.png'),[System.Drawing.Imaging.ImageFormat]::Png);$g.Dispose();$out.Dispose();$source.Dispose()
