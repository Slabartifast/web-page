(function(){
 const App=window.FjordFritert, atlas=new Image(), houses=new Image();
 atlas.src=App.VILLAGE_ATLAS;houses.src=App.HOUSE_ATLAS;
 const fishImages={};
 ["abbor","mort","laue","orret","torsk"].forEach(id=>{const img=new Image();img.src=App.getFishSprite(id);fishImages[id]=img;});
 function waterLife(ctx,time,s){
   ctx.save();ctx.beginPath();
   App.WORLD.waterBodies.forEach(b=>b.type==="rect"?ctx.rect(b.x,b.y,b.w,b.h):ctx.ellipse(b.x,b.y,b.rx,b.ry,0,0,Math.PI*2));ctx.clip();
   for(let i=0;i<200;i++){
     const x=90+(i*397)%4700,y=90+(i*683)%4250;
     if(Math.abs(x-s.player.x)>800||Math.abs(y-s.player.y)>650)continue;
     if(!App.getWaterBody(x,y))continue;
     const sway=Math.sin(time*1.2+i)*5;
     ctx.strokeStyle="rgba(27,91,77,.38)";ctx.lineWidth=3;
     ctx.beginPath();ctx.moveTo(x,y+16);ctx.quadraticCurveTo(x+sway-10,y,x+sway,y-18);ctx.stroke();
     ctx.strokeStyle="rgba(198,232,219,.22)";ctx.lineWidth=1;
     ctx.beginPath();ctx.ellipse(x,y,12+Math.sin(time+i)*4,3,0,0,Math.PI*2);ctx.stroke();
   }
   for(let i=0;i<85;i++){
     const x=130+(i*541)%4500+Math.sin(time*.19+i)*42,y=180+(i*887)%4000+Math.cos(time*.22+i)*19;
     if(Math.abs(x-s.player.x)>800||Math.abs(y-s.player.y)>650)continue;
     const body=App.getWaterBody(x,y);if(!body)continue;
     const id=body.zone==="skogstjern"?["abbor","mort","laue"][i%3]:body.zone==="fjellvann"?"orret":body.zone==="elvebredden"?"laue":"torsk";
     const img=fishImages[id];if(!img.complete||!img.naturalWidth)continue;
     ctx.save();ctx.globalAlpha=.16;ctx.translate(x,y);ctx.scale(Math.cos(time*.19+i)>=0?1:-1,1);
     ctx.rotate(Math.sin(time*2+i)*.08);ctx.drawImage(img,-19,-8,38,16);ctx.restore();
   }
   ctx.restore();
 }
 App.drawWorld=function(ctx,s,time){
   // Paths follow the village street, bridges and the climb to the mountain lake.
   ctx.strokeStyle="#c6b18a";ctx.lineWidth=44;ctx.lineCap="round";
   waterLife(ctx,time,s);
   const paths=App.WORLD_PATHS;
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
     if(Math.abs(x-s.player.x)>800||Math.abs(y-s.player.y)>650)continue;
     if(App.isPointInWater(App.WORLD,x,y)||App.BUILDINGS.some(b=>Math.hypot(x-b.x,y-b.y)<190)||
       (x>1250&&x<2500&&y>1000&&y<2450)) continue;
     const sway=Math.sin(time*.8+i)*2;
     ctx.fillStyle="rgba(34,53,36,.18)";ctx.beginPath();ctx.ellipse(x+7,y+22,23,8,0,0,7);ctx.fill();
     ctx.fillStyle="#73543c";ctx.fillRect(x-4,y+5,8,22);
     ctx.save();ctx.translate(x+sway,y);
     if(i%3){
       ["#344f3b","#426647","#52794a"].forEach((color,j)=>{ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-40+j*13);ctx.lineTo(-18-j*3,3+j*11);ctx.lineTo(18+j*3,3+j*11);ctx.fill();});
     }else{
       ctx.fillStyle="#365e40";ctx.fillRect(-23,-20,46,31);ctx.fillStyle="#537e48";ctx.fillRect(-17,-32,34,29);ctx.fillStyle="#74904e";ctx.fillRect(-9,-30,16,12);
     }ctx.restore();
     if(i%4===0){ctx.fillStyle="#63834b";ctx.fillRect(x+28,y+17,16,9);ctx.fillStyle="#c7b47e";ctx.fillRect(x+33,y+15,3,3);}
   }
   for(let i=0;i<55;i++){
     const a=i*2.4,x=800+Math.cos(a)*350,y=2450+Math.sin(a)*225;
     ctx.fillStyle="#538659";ctx.beginPath();ctx.ellipse(x,y,9,5,Math.sin(time*.5+i)*.12,0,7);ctx.fill();
     if(i%6===0){ctx.fillStyle="#e2c2ce";ctx.fillRect(x-2,y-3,5,4);}
   }
   App.BUILDINGS.slice().sort((a,b)=>a.y-b.y).forEach(b=>{
     if(b.decorative && houses.complete&&houses.naturalWidth){
       const half=houses.naturalWidth/2;
       ctx.imageSmoothingEnabled=false;
       ctx.drawImage(houses,(Number(b.id.slice(-1))%2)*half,0,half,houses.naturalHeight,b.x-65,b.y-125,130,190);
     } else if(atlas.complete&&atlas.naturalWidth) {
       const cell=atlas.naturalWidth/2;
       ctx.imageSmoothingEnabled=false;
       ctx.drawImage(atlas,(b.sprite%2)*cell,Math.floor(b.sprite/2)*cell,cell,cell,b.x-95,b.y-140,190,190);
     } else {ctx.fillStyle=b.decorative?"#b09c7c":"#b85c43";ctx.fillRect(b.x-65,b.y-90,130,110);}
     if(b.id==="workshop"){ctx.fillStyle="#d5b87d";ctx.fillRect(b.x-36,b.y-70,72,26);ctx.fillStyle="#5e4637";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.fillText("⚒",b.x,b.y-51);}
   });
   const near=App.getWorldInteraction(s);
   if(near){ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="#2c423a";ctx.strokeText(near.name,s.player.x,s.player.y-65);ctx.fillStyle="#fff3cd";ctx.fillText(near.name,s.player.x,s.player.y-65);}
 };
})();

