(function(){
 const App=window.FjordFritert, atlas=new Image();atlas.src=App.VILLAGE_ATLAS;
 App.drawWorld=function(ctx,s,time){
   // Paths follow the village street, bridges and the climb to the mountain lake.
   ctx.strokeStyle="#c6b18a";ctx.lineWidth=44;ctx.lineCap="round";
   const paths=[[[1900,3000],[3100,3000],[2900,3300]],[[2400,3000],[2400,2330],[1180,2330]],
     [[2400,2330],[2000,1800],[2000,1150],[1350,1150],[1150,930]]];
   paths.forEach(points=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();});
   ctx.fillStyle="#927052";
   App.BRIDGES.forEach(b=>{ctx.fillRect(b.x,b.y,b.w,b.h);ctx.strokeStyle="#cead7b";ctx.lineWidth=3;
     for(let x=b.x+10;x<b.x+b.w;x+=18){ctx.beginPath();ctx.moveTo(x,b.y);ctx.lineTo(x,b.y+b.h);ctx.stroke();}});
   ctx.fillRect(2820,3270,145,140);
   ctx.font="bold 16px sans-serif";ctx.textAlign="center";ctx.fillStyle="#294638";
   [[2000,2250,"← Skogstjern · bro"],[2000,1300,"↑ Fjellvann"],[2650,3080,"↓ Havn og båter"]].forEach(([x,y,label])=>{
     ctx.fillStyle="#dec799";ctx.fillRect(x-105,y-20,210,30);ctx.fillStyle="#294638";ctx.fillText(label,x,y);
   });
   for(let i=0;i<240;i++){
     const x=150+(i*577)%3200,y=170+(i*421)%3000;
     if(App.isPointInWater(App.WORLD,x,y)||App.BUILDINGS.some(b=>Math.hypot(x-b.x,y-b.y)<190)||
       (x>1250&&x<2500&&y>1000&&y<2450)) continue;
     ctx.fillStyle=i%3?"#426647":"#54794b";
     ctx.fillRect(x-4,y+10,8,15);ctx.beginPath();ctx.moveTo(x,y-28);ctx.lineTo(x-20,y+17);ctx.lineTo(x+20,y+17);ctx.fill();
   }
   for(let i=0;i<55;i++){
     const a=i*2.4,x=800+Math.cos(a)*350,y=2450+Math.sin(a)*225;
     ctx.fillStyle="#538659";ctx.beginPath();ctx.ellipse(x,y,9,5,0,0,7);ctx.fill();
   }
   App.BUILDINGS.slice().sort((a,b)=>a.y-b.y).forEach(b=>{
     if(atlas.complete&&atlas.naturalWidth) {
       const cell=atlas.naturalWidth/2;
       ctx.imageSmoothingEnabled=false;
       ctx.drawImage(atlas,(b.sprite%2)*cell,Math.floor(b.sprite/2)*cell,cell,cell,b.x-95,b.y-140,190,190);
     } else {ctx.fillStyle=b.decorative?"#b09c7c":"#b85c43";ctx.fillRect(b.x-65,b.y-90,130,110);}
     if(!b.decorative){
       ctx.fillStyle="#fff3cd";ctx.fillRect(b.x-82,b.y+43,164,23);
       ctx.fillStyle="#263e39";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillText(b.name,b.x,b.y+59);
     }
   });
   const near=App.getWorldInteraction(s);
   if(near){ctx.fillStyle="#fff3cd";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.fillText("Space / Samhandle: "+near.name,s.player.x,s.player.y-65);}
   const dx=App.HOME.x-s.player.x,dy=App.HOME.y-s.player.y;
   if(Math.hypot(dx,dy)>170){ctx.fillStyle="#fff5ce";ctx.font="bold 13px sans-serif";ctx.textAlign="center";ctx.fillText("Restaurant "+Math.round(Math.hypot(dx,dy)/165)+" s · "+(dy>0?"↓":"↑")+(dx>0?"→":"←"),s.player.x,s.player.y+43);}
 };
})();

