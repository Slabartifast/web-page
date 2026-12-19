(function(){
 const A=window.FjordFritert,images=new Map(),animations=new Map();
 A.getWorldArtImage=function(name){
   if(!A.WORLD_ART?.[name])return null;
   if(!images.has(name)){const img=new Image();img.src=A.WORLD_ART[name];images.set(name,img);}
   return images.get(name);
 };
 A.drawWorldProp=function(ctx,name,x,y,width,anchor=.5){
   const img=A.getWorldArtImage(name);if(!img?.complete||!img.naturalWidth)return false;
   const height=width*img.naturalHeight/img.naturalWidth;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,Math.round(x-width/2),Math.round(y-height*anchor),width,height);ctx.restore();return true;
 };
 A.WATER_MOTION={
   pond:{period:12,opacity:.25,cell:165,row:115,width:100,height:56},
   river:{period:8,opacity:.28,cell:115,row:110,width:100,height:90},
   sea:{period:10,opacity:.28,cell:245,row:150,width:190,height:96},
 };
 // Positions are anchored to the world, so moving the camera never swims the texture.
 const mod=(n,d)=>((n%d)+d)%d;
 A.getWaterMotionPlacement=function(kind,time,gx,gy){
   const m=A.WATER_MOTION[kind],seed=mod(gx*37+gy*101,997);
   const x=gx*m.cell+mod(gy,2)*m.cell*.4+seed%29;
   if(kind==="river"){
     const progress=mod(time*10+seed,m.row)/m.row;
     return {x:x+Math.sin(time*.4+seed)*5,y:gy*m.row+progress*m.row,
       alpha:Math.sin(progress*Math.PI),offset:seed%113/113*4};
   }
   return {x:x+Math.sin(time*(kind==="pond"?.13:.22)+seed)*(kind==="pond"?3:7),
     y:gy*m.row+seed%37+Math.sin(time*.25+seed)*(kind==="pond"?1.5:6),alpha:1,offset:seed%113/113*4};
 };
 if(typeof window.matchMedia==="function"){
   const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
   A.waterReducedMotion=preference.matches;
   preference.addEventListener?.("change",event=>{A.waterReducedMotion=event.matches;});
 }
 function frameAt(name,index){
   const painted=A.WATER_SPRITES?.[name];
   const sources=painted||A.ANIMATION_ART?.[name];if(!sources)return null;
   index=((index%sources.length)+sources.length)%sources.length;
   const key=name+index;
   if(!animations.has(key)){
     const img=new Image();
     const frame={img,index};
     if(painted)img.onload=()=>{frame.ready=true;};
     else if(name!=="grass"&&typeof document!=="undefined")img.onload=()=>{
       // Import the painted foam as a light-only layer. Blue body pixels remain
       // transparent so the underlying depth colours and fish stay readable.
       const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
       const c=canvas.getContext("2d");c.drawImage(img,0,0,64,64);
       const image=c.getImageData(0,0,64,64),p=image.data;
       for(let i=0;i<p.length;i+=4){
         p[i+3]*=Math.max(0,Math.min(1,(Math.min(p[i],p[i+1],p[i+2])-155)/90));
         p[i]=195;p[i+1]=232;p[i+2]=229;
       }
       c.putImageData(image,0,0);frame.img=canvas;frame.ready=true;
     };
     animations.set(key,frame);
     img.src=sources[index];
     if(typeof document==="undefined")frame.ready=true;
   }
   const frame=animations.get(key);
   return frame.ready||(name==="grass"&&frame.img.complete&&frame.img.naturalWidth)?frame:null;
 }
 A.getWorldAnimation=function(name,time,offset=0){
   const rate=name==="grass"?4:4/(A.WATER_MOTION[name]?.period||10);
   return frameAt(name,Math.floor(time*rate+offset));
 };
 A.getWaterMotionLayers=function(name,time,offset=0){
   const period=A.WATER_MOTION[name]?.period||10;
   const phase=time*4/period+offset,index=Math.floor(phase),fraction=phase-index;
   const blend=fraction*fraction*(3-2*fraction);
   return [{frame:frameAt(name,index),alpha:1-blend},{frame:frameAt(name,index+1),alpha:blend}];
 };
})();
