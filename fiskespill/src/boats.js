(function(){
 const A=window.FjordFritert,images=new Map();
 A.getBoatSeatOffset=function(s){
  const d=A.getFisherDirection(s),large=s.equipment.boatLevel>=3;
  return {x:d==="right"?(large?-30:-8):d==="left"?(large?30:8):0,y:large?28:15};
 };
 A.getBoatLayout=function(s){
  const level=Math.max(1,Math.min(3,s.equipment.boatLevel||1)),direction=A.getFisherDirection(s);
  const size=[0,128,154,202][level],seat=A.getBoatSeatOffset(s);
  return {level,direction,x:s.player.x-size/2,y:s.player.y-size/2,width:size,height:size,rimY:s.player.y+seat.y-10};
 };
 A.drawBoat=function(ctx,s,foreground=false){
  if(!s.onBoat)return false;
  const box=A.getBoatLayout(s),key=box.level+"/"+box.direction;
  if(!images.has(key)){const src=A.BOAT_ART?.[box.level]?.[box.direction];if(!src)return false;const img=new Image();img.src=src;images.set(key,img);}
  const img=images.get(key);if(!img.complete||!img.naturalWidth)return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(foreground){ctx.beginPath();ctx.rect(box.x,box.rimY,box.width,Math.max(0,box.y+box.height-box.rimY));ctx.clip();}
  ctx.drawImage(img,Math.round(box.x),Math.round(box.y),box.width,box.height);ctx.restore();return true;
 };
 A.drawMooredBoat=function(ctx,s){
  if(s.onBoat||!s.equipment.boatLevel)return false;
  return A.drawBoat(ctx,{onBoat:true,equipment:s.equipment,player:{...A.BOAT_LAUNCH,facingX:0,facingY:1}});
 };
})();
