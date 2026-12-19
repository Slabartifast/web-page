(function(){
 const A=window.FjordFritert,images=new Map();
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t);};
 A.getArtImage=function(src){
   if(!src)return null;
   if(!images.has(src)){const img=new Image();img.src=src;images.set(src,img);}
   const img=images.get(src);return img.complete&&img.naturalWidth?img:null;
 };
 A.getVegetationWind=function(time,seed=0){
   if(A.waterReducedMotion)return {shear:0,scaleX:1,scaleY:1};
   const phase=seed*2.3999632297;
   const breeze=.7*Math.sin(time*.24+phase)+.3*Math.sin(time*.43+phase*.61);
   return {shear:breeze*.0035,scaleX:1+Math.sin(time*.17+phase)*.0012,
     scaleY:1+Math.sin(time*.13+phase*.83)*.0007};
 };
 A.drawVegetation=function(ctx,id,x,y,width,time,seed=0){
   // Restore the approved still artwork. Never switch silhouettes between frames.
   const original=A.ENV_ART?.[id],source=original||A.NATURE_ART?.[id]||A.VEGETATION_ART?.[id]?.[0];
   const img=A.getArtImage(source);
   if(!img)return false;
   const height=width*(original?({spruce:112/86,birch:114/82,oak:1,bush:38/42}[id]||1):1);
   const root=original?1:55/64,wind=A.getVegetationWind(time,seed);
   ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.translate(Math.round(x),Math.round(y));
   ctx.transform(wind.scaleX,0,wind.shear,wind.scaleY,0,0);
   ctx.drawImage(img,-width/2,-height*root,width,height);ctx.restore();return true;
 };
 A.drawDecorativeProp=function(ctx,id,x,y,width,anchor=.86,alpha=1){
   const img=A.getArtImage(A.DECO_ART?.[id]);if(!img)return false;
   const height=width*img.naturalHeight/img.naturalWidth;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=alpha;
   ctx.drawImage(img,Math.round(x-width/2),Math.round(y-height*anchor),width,height);ctx.restore();return true;
 };
 A.drawContactShadow=function(ctx,x,y,width=28,height=9,opacity=.24){
   const img=A.getArtImage(A.DECO_ART?.shadow);if(!img)return;
   ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(img,x-width/2,y-height/2,width,height);ctx.restore();
 };
 A.getDayLighting=function(s){
   const hour=s.phase==='day'||s.phase==='menu'?6+12*(1-clamp(s.dayTimeRemaining/180,0,1)):
     s.phase==='restaurant'?18:s.phase==='evening'?18+(s.evening?.elapsed||0)*.18:19;
   const stops=[[6,[111,149,198],.105],[10,[220,228,216],.015],[14,[244,213,162],.035],
     [16,[237,168,111],.095],[18,[82,100,151],.21],[20,[46,64,105],.30]];
   let a=stops[0],b=stops[stops.length-1];
   for(let i=1;i<stops.length;i++)if(hour<=stops[i][0]){a=stops[i-1];b=stops[i];break;}
   const t=clamp((hour-a[0])/(b[0]-a[0]),0,1),rgb=a[1].map((v,i)=>Math.round(v+(b[1][i]-v)*t));
   return {hour,color:`rgb(${rgb.join(',')})`,alpha:a[2]+(b[2]-a[2])*t,lamps:smooth(15.2,18.2,hour)};
 };
 A.drawWorldLighting=function(ctx,s,view){
   const light=A.getDayLighting(s);
   ctx.save();ctx.fillStyle=light.color;ctx.globalAlpha=light.alpha;ctx.fillRect(view.x,view.y,view.width,view.height);ctx.restore();
   if(light.lamps<.01)return;
   const glow=A.getArtImage(A.DECO_ART?.glow);if(!glow)return;
   function shine(x,y,size,opacity=1){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=light.lamps*opacity;ctx.drawImage(glow,x-size/2,y-size/2,size,size);ctx.restore();}
   for(const b of A.BUILDINGS){
     if(Math.abs(b.x-s.player.x)>850||Math.abs(b.y-s.player.y)>650)continue;
     const offsets=b.decorative?[[-21,-25],[23,-25]]:b.id==='workshop'?[[-62,-22],[65,-22]]:[[-51,-17],[51,-17]];
     for(const [x,y] of offsets)shine(b.x+x,b.y+y,b.decorative?39:47,.65);
   }
   for(const d of A.getVisibleScenery(s))if(d.type==='lamp')shine(d.x,d.y-37,86,.8);
   const tower=A.LEGACY_LANDMARKS?.find(p=>p.id==='headland');
   if(tower&&s.legacy?.projects.lighthouse.level)shine(tower.x,tower.y+7+(A.getLighthouseArt?.(s).lanternOffset||-255),132,.85);
 };
 A.getArtCacheInfo=()=>({images:images.size});
})();
