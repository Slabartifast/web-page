(function(){
 const A=window.FjordFritert;
 A.FISHING_FEATURES=[
   {id:"pond-reeds",kind:"reeds",name:"Sivkanten",x:1750,y:2390,radius:115,fish:["mort","abbor","gjedde"]},
   {id:"pond-log",kind:"log",name:"Den sunkne stammen",x:650,y:2500,radius:125,fish:["gjedde","abbor"]},
   {id:"river-pool",kind:"eddy",name:"Strømvirvelen",x:1510,y:1690,radius:95,fish:["orret","harr","laks"]},
   {id:"river-reeds",kind:"reeds",name:"Den rolige bakevja",x:1600,y:1810,radius:75,fish:["harr","orret"]},
   {id:"fjord-kelp",kind:"reeds",name:"Tareskogen",x:3120,y:2250,radius:130,fish:["torsk","sei","lyr"]},
 ];
 A.getFishCoverAt=function(point){
   if(!point)return null;
   let best=null;
   for(const f of A.FISHING_FEATURES){
     const strength=Math.max(0,1-Math.hypot(point.x-f.x,point.y-f.y)/f.radius);
     if(strength>(best?.strength||0)&&A.getWaterBody(f.x,f.y))best={...f,strength};
   }
   return best;
 };
 const images=new Map();
 function art(name){if(!A.ENV_ART?.[name])return null;if(!images.has(name)){const img=new Image();img.src=A.ENV_ART[name];images.set(name,img);}const img=images.get(name);return img.complete&&img.naturalWidth?img:null;}
 A.drawFishingFeatures=function(ctx,s,time){
   for(const f of A.FISHING_FEATURES){
     if(Math.abs(f.x-s.player.x)>750||Math.abs(f.y-s.player.y)>500||!A.getWaterBody(f.x,f.y))continue;
     ctx.save();ctx.imageSmoothingEnabled=false;
     if(f.kind==="eddy"){
       const frame=A.getWorldAnimation?.("pond",time*1.4);
       if(frame){ctx.translate(f.x,f.y);ctx.rotate(Math.sin(time*.35)*.25);ctx.globalAlpha=.7;ctx.drawImage(frame.img,-62,-42,124,84);}
     }else{
       const kelp=f.id==='fjord-kelp';
       const img=kelp?null:art(f.kind==="log"?"log":"reed");
       if(kelp)for(let i=0;i<6;i++){const x=f.x+Math.cos(i*2.4)*35,y=f.y+Math.sin(i*2.4)*22;if(A.getWaterBody(x,y))A.drawDecorativeProp?.(ctx,'kelp',x,y,36,.86,.65);}
       if(img){
         ctx.globalAlpha=f.kind==="log"?.85:.75;
         const count=f.kind==="log"?1:6;
         for(let i=0;i<count;i++){
           const x=f.x+Math.cos(i*2.4)*35,y=f.y+Math.sin(i*2.4)*22;
           if(!A.getWaterBody(x,y))continue;
           const width=f.kind==="log"?112:28,height=width*img.naturalHeight/img.naturalWidth;
           ctx.drawImage(img,x-width/2,y-height+7,width,height);
         }
       }
     }
     ctx.restore();
   }
 };
})();
