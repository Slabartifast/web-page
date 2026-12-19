(function(){
 const A=window.FjordFritert,atlas=new Image(),houses=new Image(),workshop=new Image();
 workshop.src=A.ENV_ART.workshop;atlas.src=A.VILLAGE_ATLAS;houses.src=A.HOUSE_ATLAS;
 A.getWorldRenderQueue=function(s){
   const visible=(x,y)=>Math.abs(x-s.player.x)<900&&Math.abs(y-s.player.y)<750;
   const actors=A.BUILDINGS.filter(b=>visible(b.x,b.y)).map(b=>({kind:'building',key:b.id,y:b.y+50,x:b.x,building:b}));
   for(const d of A.getSceneryActors?.(s)||[])actors.push({kind:'scenery',key:d.type+'-'+d.seed,y:d.y+5,x:d.x,detail:d});
   for(const r of s.residents||[])if(!r.hidden&&visible(r.x,r.y))actors.push({kind:'resident',key:r.id,y:r.y,x:r.x,resident:r});
   for(const actor of A.getLegacyRenderActors?.(s)||[])if(visible(actor.x,actor.y))actors.push(actor);
   actors.push({kind:'player',key:'player',y:s.player.y,x:s.player.x});
   return actors.sort((a,b)=>a.y-b.y||a.key.localeCompare(b.key));
 };
 function drawBuilding(ctx,s,b){
   ctx.imageSmoothingEnabled=false;
   if(b.id==='workshop'&&workshop.complete&&workshop.naturalWidth){
     const width=272,height=width*workshop.naturalHeight/workshop.naturalWidth;ctx.drawImage(workshop,b.x-width/2,b.y+50-height,width,height);
   }else if(b.decorative&&houses.complete&&houses.naturalWidth){
     const half=houses.naturalWidth/2;ctx.drawImage(houses,(Number(b.id.slice(-1))%2)*half,0,half,houses.naturalHeight,b.x-65,b.y-125,130,190);
   }else if(atlas.complete&&atlas.naturalWidth){
     const cell=atlas.naturalWidth/2;ctx.drawImage(atlas,(b.sprite%2)*cell,Math.floor(b.sprite/2)*cell,cell,cell,b.x-95,b.y-140,190,190);
   }
 }
 A.drawWorld=function(ctx,s,time,drawPlayer){
   A.drawTerrainPaths?.(ctx,A.WORLD_PATHS);A.drawWorldLife(ctx,s,time);
   A.BRIDGES.forEach((b,i)=>A.drawWorldProp?.(ctx,i?'bridge-arch':'bridge',b.x+b.w/2,b.y+b.h/2,b.w));
   A.drawWorldProp?.(ctx,'pier-end',2892,3270,145,0);A.drawMooredBoat?.(ctx,s);
   const actors=A.getWorldRenderQueue(s);
   for(const a of actors){
     if(a.kind==='building')A.drawContactShadow?.(ctx,a.x+7,a.y-4,a.building.id==='workshop'?205:150,27,.22);
     else if(a.kind==='player'){if(!s.onBoat)A.drawContactShadow?.(ctx,a.x,a.y+2,28,10,.32);}
     else if(a.kind==='resident')A.drawContactShadow?.(ctx,a.x,a.y+1,26,9,.28);
     else if(a.kind==='legacy')A.drawContactShadow?.(ctx,a.x,a.y,a.width*.45,12,.2);
     else{const d=a.detail,width=['spruce','birch','oak'].includes(d.type)?48:['bush','well','crane'].includes(d.type)?35:24;A.drawContactShadow?.(ctx,d.x+3,d.y+4,width,width*.26,.2);}
   }
   for(const a of actors){
     if(a.kind==='player'){if(drawPlayer)drawPlayer();else A.drawFisherman?.(ctx,s);}
     else if(a.kind==='resident')A.drawResident?.(ctx,a.resident);
     else if(a.kind==='scenery')A.drawSceneryActor?.(ctx,a.detail,time);
     else if(a.kind==='legacy')A.drawLegacyActor?.(ctx,s,a);
     else drawBuilding(ctx,s,a.building);
   }
   if(!A.getLegacyRenderActors)A.drawLegacyWorld?.(ctx,s,time);A.drawSkyLife?.(ctx,s,time);
   const near=A.getWorldInteraction(s);
   if(near&&s.fishing.mode==='idle'&&!s.ui.activePanel){const label=near.action==='restaurant'?'Åpne restaurant':near.name;ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#2c423a';ctx.strokeText(label,s.player.x,s.player.y-65);ctx.fillStyle='#fff3cd';ctx.fillText(label,s.player.x,s.player.y-65);}
 };
})();
