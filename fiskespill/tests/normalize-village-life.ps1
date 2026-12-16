param([string[]]$People=@('astrid','ivar','mina'),[switch]$SkipWater)
Add-Type -AssemblyName System.Drawing
$root=(Get-Location).Path
New-Item -ItemType Directory -Force -Path assets/residents,assets/terrain-calm | Out-Null
$directions=@('down','right','up','left')
foreach($person in $People){
 $source=[System.Drawing.Bitmap]::FromFile((Join-Path $root ('assets/resident-'+$person+'-atlas.png')))
 $cells=@();$tallest=1
 for($row=0;$row -lt 4;$row++){for($col=0;$col -lt 4;$col++){
  $left=[int][Math]::Round($col*$source.Width/4);$top=[int][Math]::Round($row*$source.Height/4)
  $right=[int][Math]::Round(($col+1)*$source.Width/4);$bottom=[int][Math]::Round(($row+1)*$source.Height/4)
  $rect=[System.Drawing.Rectangle]::new($left,$top,$right-$left,$bottom-$top)
  $cell=$source.Clone($rect,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $minX=$cell.Width;$minY=$cell.Height;$maxX=0;$maxY=0
  for($y=0;$y -lt $cell.Height;$y++){for($x=0;$x -lt $cell.Width;$x++){if($cell.GetPixel($x,$y).A -gt 70){$minX=[Math]::Min($minX,$x);$minY=[Math]::Min($minY,$y);$maxX=[Math]::Max($maxX,$x);$maxY=[Math]::Max($maxY,$y)}}}
  $headMin=$cell.Width;$headMax=0
  for($y=$minY;$y -lt $minY+($maxY-$minY)*0.23;$y++){for($x=$minX;$x -le $maxX;$x++){if($cell.GetPixel($x,$y).A -gt 90){$headMin=[Math]::Min($headMin,$x);$headMax=[Math]::Max($headMax,$x)}}}
  $cells+=@{image=$cell;row=$row;col=$col;anchor=($headMin+$headMax)/2;bottom=$maxY}
  $tallest=[Math]::Max($tallest,$maxY-$minY+1)
 }}
 $scale=88/$tallest
 foreach($cell in $cells){
  $out=[System.Drawing.Bitmap]::new(96,112);$g=[System.Drawing.Graphics]::FromImage($out)
  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half;$g.CompositingMode=[System.Drawing.Drawing2D.CompositingMode]::SourceCopy
  $target=[System.Drawing.RectangleF]::new([single](48-$cell.anchor*$scale),[single](104-$cell.bottom*$scale),[single]($cell.image.Width*$scale),[single]($cell.image.Height*$scale))
  $g.DrawImage($cell.image,$target)
  $out.Save((Join-Path $root ('assets/residents/'+$person+'-'+$directions[$cell.row]+'-'+$cell.col+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose();$out.Dispose();$cell.image.Dispose()
 }
 $source.Dispose()
}
if($SkipWater){exit}
$source=[System.Drawing.Bitmap]::FromFile((Join-Path $root 'assets/calm-water-atlas.png'))
$names=@('pond-shallow','pond-deep','river','sea-shallow','fjord','sea-deep')
for($i=0;$i -lt 6;$i++){
 $left=[int][Math]::Round(($i%3)*$source.Width/3);$top=[int][Math]::Round([Math]::Floor($i/3)*$source.Height/2)
 $rect=[System.Drawing.Rectangle]::new($left,$top,[int]($source.Width/3),[int]($source.Height/2))
 $cell=$source.Clone($rect,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $out=[System.Drawing.Bitmap]::new(64,64);$g=[System.Drawing.Graphics]::FromImage($out);$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
 $g.DrawImage($cell,0,0,64,64);$out.Save((Join-Path $root ('assets/terrain-calm/'+$names[$i]+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
 $g.Dispose();$cell.Dispose();$out.Dispose()
}
$source.Dispose()
