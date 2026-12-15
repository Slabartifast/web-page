(function(){
 const App=window.FjordFritert, atlas=new Image(), houses=new Image(), workshop=new Image();
 workshop.src=App.ENV_ART.workshop;
 atlas.src=App.VILLAGE_ATLAS;houses.src=App.HOUSE_ATLAS;
 App.drawWorld=function(ctx,s,time){
   // Paths follow the village street, bridges and the climb to the mountain lake.
   ctx.strokeStyle="#c6b18a";ctx.lineWidth=44;ctx.lineCap="round";

   const paths=App.WORLD_PATHS;
   if(!App.drawTerrainPaths?.(ctx,paths))paths.forEach(points=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();});
   ctx.fillStyle="#927052";
   App.BRIDGES.forEach(b=>{ctx.fillRect(b.x,b.y,b.w,b.h);ctx.strokeStyle="#cead7b";ctx.lineWidth=3;
     for(let x=b.x+10;x<b.x+b.w;x+=18){ctx.beginPath();ctx.moveTo(x,b.y);ctx.lineTo(x,b.y+b.h);ctx.stroke();}});
   ctx.fillRect(2820,3270,145,140);
   ctx.font="bold 16px sans-serif";ctx.textAlign="center";ctx.fillStyle="#294638";
   [[2000,2250,"← Skogstjern · bro"],[2000,1300,"↑ Fjellvann"],[2650,3080,"↓ Havn og båter"]].forEach(([x,y,label])=>{
     ctx.fillStyle="#dec799";ctx.fillRect(x-105,y-20,210,30);ctx.fillStyle="#294638";ctx.fillText(label,x,y);
   });
   App.drawWorldLife(ctx,s,time);
   App.BUILDINGS.slice().sort((a,b)=>a.y-b.y).forEach(b=>{
     if(b.id==="workshop"&&workshop.complete&&workshop.naturalWidth){
       ctx.imageSmoothingEnabled=false;ctx.drawImage(workshop,b.x-95,b.y-140,190,190);
     } else if(b.decorative && houses.complete&&houses.naturalWidth){
       const half=houses.naturalWidth/2;
       ctx.imageSmoothingEnabled=false;
       ctx.drawImage(houses,(Number(b.id.slice(-1))%2)*half,0,half,houses.naturalHeight,b.x-65,b.y-125,130,190);
     } else if(atlas.complete&&atlas.naturalWidth) {
       const cell=atlas.naturalWidth/2;
       ctx.imageSmoothingEnabled=false;
       ctx.drawImage(atlas,(b.sprite%2)*cell,Math.floor(b.sprite/2)*cell,cell,cell,b.x-95,b.y-140,190,190);
     } else {ctx.fillStyle=b.decorative?"#b09c7c":"#b85c43";ctx.fillRect(b.x-65,b.y-90,130,110);}
   });
   const near=App.getWorldInteraction(s);
   if(near){ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="#2c423a";ctx.strokeText(near.name,s.player.x,s.player.y-65);ctx.fillStyle="#fff3cd";ctx.fillText(near.name,s.player.x,s.player.y-65);}
 };
})();
