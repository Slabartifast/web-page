(function(){
 const A=window.FjordFritert;
 A.getLighthouseArt=function(s){
   const level=A.ensureLegacyState(s).projects.lighthouse.level;
   return {id:'lighthouse-'+level,width:level?180:260,source:level?'project':'deco',anchor:level?246/256:.86,lanternOffset:level?-255:-181};
 };
 A.getLandmarkCameraLookUp=function(s,height){
   const p=A.LEGACY_LANDMARKS.find(p=>p.id==='headland'),distance=Math.hypot(s.player.x-p.x,s.player.y-p.y);
   if(s.onBoat||distance>=420)return 0;
   const tower=A.getLighthouseArt(s),top=p.y+7-tower.width*(tower.source==='project'?2:1)*tower.anchor;
   const focus=Math.max(0,Math.min(height/2-10,(s.player.y-top)/2));
   return focus*Math.max(0,Math.min(1,(420-distance)/220));
 };
 A.getLegacyRenderActors=function(s){
   const l=A.ensureLegacyState(s),out=[];
   const add=(key,id,x,y,width,source='deco',anchor=.86)=>out.push({kind:'legacy',key:'legacy-'+key,id,x,y,width,source,anchor});
   for(const p of A.LEGACY_PLAQUES)add('plaque-'+p.projectId,'plaque-'+p.projectId,p.x,p.y,88,'project',89/96);
   for(const p of A.LEGACY_LANDMARKS){if(p.boat)continue;
     if(p.id==='headland'){const tower=A.getLighthouseArt(s);add(p.id,tower.id,p.x,p.y+7,tower.width,tower.source,tower.anchor);}
     else add(p.id,p.id==='old_falls'?'rock-slate':p.id==='mountain_cairn'?'rock-split':'rock-moss',p.x,p.y,35,'world');
   }
   if(l.projects.atlas.level)add('atlas','signboard',2327,3251,75);
   if(l.projects.feast.level){add('feast','bunting',2400,2940,205);if(l.projects.feast.level>=2){add('lamp-left','lamp',2304,2946,50);add('lamp-right','lamp',2482,2946,50);}if(l.projects.feast.level===3)add('flag','flag',2380,2927,42);}
   return out;
 };
 A.drawLegacyActor=function(ctx,s,a){
   if(a.source==='world')return A.drawWorldProp?.(ctx,a.id,a.x,a.y,a.width);
   if(a.source!=='project')return A.drawDecorativeProp?.(ctx,a.id,a.x,a.y,a.width,a.anchor);
   const img=A.getArtImage(A.PROJECT_ART?.[a.id]);if(!img)return false;
   const height=a.width*img.naturalHeight/img.naturalWidth;
   ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(img,Math.round(a.x-a.width/2),Math.round(a.y-height*a.anchor),a.width,height);ctx.restore();return true;
 };
 A.drawLegacyWorld=function(ctx,s,time){
   for(const actor of A.getLegacyRenderActors(s))if(Math.abs(s.player.x-actor.x)<850&&Math.abs(s.player.y-actor.y)<750)A.drawLegacyActor(ctx,s,actor);
 };
})();
