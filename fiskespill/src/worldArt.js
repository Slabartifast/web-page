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
 A.getWorldAnimation=function(name,time,offset=0){
   const sources=A.ANIMATION_ART?.[name];if(!sources)return null;
   const index=((Math.floor(time*(name==="pond"?3:name==="river"?5:4)+offset)%sources.length)+sources.length)%sources.length;
   const key=name+index;
   if(!animations.has(key)){
     const img=new Image();
     const frame={img,index};
     if(name!=="grass")img.onload=()=>{
       // Import the painted foam as a light-only layer. Blue body pixels remain
       // transparent so the underlying depth colours and fish stay readable.
       const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
       const c=canvas.getContext("2d");c.drawImage(img,0,0,64,64);
       const image=c.getImageData(0,0,64,64),p=image.data;
       for(let i=0;i<p.length;i+=4){
         p[i+3]*=Math.max(0,Math.min(1,(Math.min(p[i],p[i+1],p[i+2])-85)/125));
         p[i]=195;p[i+1]=232;p[i+2]=229;
       }
       c.putImageData(image,0,0);frame.img=canvas;frame.ready=true;
     };
     animations.set(key,frame);
     img.src=sources[index];
   }
   const frame=animations.get(key);return frame.ready||(frame.img.complete&&frame.img.naturalWidth)?frame:null;
 };
})();
