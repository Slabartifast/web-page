(function(){
 const A=window.FjordFritert,cache=new Map(),clamp=A.utils.clamp;
 const rod=new Image();rod.src="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 8" shape-rendering="crispEdges"><path fill="#352a21" d="M0 1h10v6H0zM10 2h50v3H10z"/><path fill="#9e7746" d="M1 2h8v3H1zM10 2h47v1H10z"/><path fill="#dbc28c" d="M15 2h3v2h-3zM35 2h2v2h-2zM56 2h6v2h-6z"/><path fill="#444c49" d="M5 5h5v3H5z"/></svg>');
 const grips={down:[[48,75],[44,59],[48,66],[48,73]],right:[[58,75],[46,61],[68,65],[64,69]],up:[[48,78],[63,62],[64,64],[63,68]],left:[[40,75],[48,61],[27,65],[32,69]]};
 A.getFisherDirection=function(s){const p=s.player;return Math.abs(p.facingX)>Math.abs(p.facingY)?p.facingX>0?"right":"left":p.facingY<0?"up":"down";};
 A.getFisherFrame=function(s){
   const mode=s.fishing.mode,t=s.worldTime||0,direction=A.getFisherDirection(s);
   let action="walk",frame=0;
   if(s.onBoat){action="boat";frame=mode==="casting"&&s.fishing.timer<.25?3:s._walking&&mode==="idle"?Math.floor(t*4)%2:2;}
   else if(mode!=="idle"){
     action="cast";frame=mode==="casting"?Math.min(3,Math.floor(s.fishing.timer/.5*4)):mode==="aiming"?1:["waiting","bite","hooking","reeling"].includes(mode)?3:0;
   }else if(s._walking)frame=Math.floor(t*(s._running?12:7))%4;
   return {action,direction,frame};
 };
 A.getRodPose=function(s){
   const mode=s.fishing.mode;
   const angle=Number.isFinite(s.fishing.castAngle)&&!["idle","charging","aiming"].includes(mode)
     ?s.fishing.castAngle:A.getCastAngle(s,mode==="charging"?.5:s.fishing.aim);
   const pose=A.getFisherFrame(s),scale=s.onBoat ? .75 : .84;
   const hand=grips[pose.direction][pose.frame];
   const seat=A.getBoatSeatOffset?.(s)||{x:0,y:15};
   return {x:s.player.x+(s.onBoat?seat.x:0)+(hand[0]-48)*scale,y:s.player.y+(s.onBoat?seat.y:4)+(hand[1]-104)*scale,angle,length:49};
 };
 A.drawFisherRod=function(ctx,s){
   if(s.fishing.mode==="idle")return;
   const p=A.getRodPose(s);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
   if(rod.complete&&rod.naturalWidth)ctx.drawImage(rod,-4,-3,p.length+4,6);ctx.restore();
 };
 A.drawFisherman=function(ctx,s,hideRod=false){
   const pose=A.getFisherFrame(s),key=[pose.action,pose.direction,pose.frame].join("/");
   const source=A.FISHER_ART?.[pose.action]?.[pose.direction]?.[pose.frame];if(!source)return false;
   if(!cache.has(key)){const img=new Image();img.src=source;cache.set(key,img);}
   const img=cache.get(key);if(!img.complete||!img.naturalWidth)return false;
   const scale=s.onBoat ? .75 : .84;
   ctx.save();ctx.imageSmoothingEnabled=false;
   const seat=A.getBoatSeatOffset?.(s)||{x:0,y:15};
   ctx.drawImage(img,s.player.x+(s.onBoat?seat.x:0)-48*scale,s.player.y+(s.onBoat?seat.y:4)-104*scale,96*scale,112*scale);
   if(!hideRod)A.drawFisherRod(ctx,s);
   if(!s.onBoat&&(s._running||(s.runEnergy??1)<.98)){
     ctx.fillStyle="#344637";ctx.fillRect(s.player.x-17,s.player.y+10,34,4);
     ctx.fillStyle="#d3ba70";ctx.fillRect(s.player.x-16,s.player.y+11,32*(s.runEnergy??1),2);
   }
   ctx.restore();return true;
 };
})();
