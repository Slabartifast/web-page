(function(){
 const A=window.FjordFritert;
 A.getLegacyRenderActors=function(s){
   const l=s.legacy;if(!l)return [];const out=[];
   const add=(key,id,x,y,width,source='deco')=>out.push({kind:'legacy',key:'legacy-'+key,id,x,y,width,source});
   for(const p of A.LEGACY_LANDMARKS){if(p.boat)continue;
     if(p.id==='headland')add(p.id,'lighthouse-'+l.projects.lighthouse.level,p.x,p.y+7,145);
     else add(p.id,p.id==='old_falls'?'rock-slate':p.id==='mountain_cairn'?'rock-split':'rock-moss',p.x,p.y,35,'world');
   }
   if(l.projects.atlas.level)add('atlas','signboard',2327,3251,75);
   if(l.projects.feast.level){add('feast','bunting',2400,2940,205);if(l.projects.feast.level>=2){add('lamp-left','lamp',2304,2946,50);add('lamp-right','lamp',2482,2946,50);}if(l.projects.feast.level===3)add('flag','flag',2380,2927,42);}
   return out;
 };
 A.drawLegacyActor=(ctx,s,a)=>a.source==='world'?A.drawWorldProp?.(ctx,a.id,a.x,a.y,a.width):A.drawDecorativeProp?.(ctx,a.id,a.x,a.y,a.width,.86);
 A.drawLegacyWorld=function(ctx,s,time){
   const l=s.legacy;if(!l)return;
   for(const p of A.LEGACY_LANDMARKS){
     if(Math.abs(s.player.x-p.x)>850||Math.abs(s.player.y-p.y)>650||p.boat)continue;
     if(p.id==='headland')A.drawDecorativeProp?.(ctx,'lighthouse-'+l.projects.lighthouse.level,p.x,p.y+7,145,.86);
     else A.drawWorldProp?.(ctx,p.id==='old_falls'?'rock-slate':p.id==='mountain_cairn'?'rock-split':'rock-moss',p.x,p.y,35);
   }
   if(l.projects.atlas.level)A.drawDecorativeProp?.(ctx,'signboard',2327,3251,75,.86);
   if(l.projects.feast.level){
     A.drawDecorativeProp?.(ctx,'bunting',2400,2940,205,.86);
     if(l.projects.feast.level>=2){A.drawDecorativeProp?.(ctx,'lamp',2304,2946,50,.86);A.drawDecorativeProp?.(ctx,'lamp',2482,2946,50,.86);}
     if(l.projects.feast.level===3)A.drawDecorativeProp?.(ctx,'flag',2380,2927,42,.86);
   }
 };
})();
