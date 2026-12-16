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
   pond:{period:12,opacity:.16,cell:210,row:170,width:82,height:48},
   river:{period:8,opacity:.18,cell:180,row:145,width:95,height:48},
   sea:{period:10,opacity:.22,cell:230,row:180,width:110,height:56},
 };
 function frameAt(name,index){
   const sources=A.ANIMATION_ART?.[name];if(!sources)return null;
   index=((index%sources.length)+sources.length)%sources.length;
   const key=name+index;
   if(!animations.has(key)){
     const img=new Image();
     const frame={img,index};
     if(name!=="grass"&&typeof document!=="undefined")img.onload=()=>{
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
