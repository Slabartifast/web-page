(function(){
 const App=window.FjordFritert;
 const activeBaits=new Set(["sluk","spinner","pilk"]);
 const clamp=App.utils.clamp;
 App.getAmbientFishSize=function(fish,image){
   const species=App.getFishById(fish.id),kg=fish.visualWeightKg||species.weightRangeKg[0];
   const width=clamp(18+Math.sqrt(kg)*22,22,110);
   return {width,height:width*image.naturalHeight/image.naturalWidth};
 };
 App.updateFishSchools=function(s,dt){
   const natural=App.getNaturalFish(s,s.worldTime||0);
   const previous=new Map((s.fishSchools||[]).map(f=>[f.seed,f]));
   const fishing=s.fishing,bait=fishing.castPoint;
   const baitOut=bait&&["waiting","bite"].includes(fishing.mode);
   const movingLure=activeBaits.has(s.activeBaitId)&&fishing.jigTimer>0;
   const habitatRate=App.getBaitHabitatRate(s,bait);
   const radius=(movingLure?185:activeBaits.has(s.activeBaitId)?80:145)*Math.max(.3,Math.sqrt(habitatRate));
   s.fishSchools=natural.map(n=>{
     let f=previous.get(n.seed);
     if(!f||!App.getFishingHabitat(s,n).fishPool.some(e=>e.fishId===f.id))
       f={...n,count:App.getFishById(n.id).rarity==="common"&&n.seed%3===0?3:1};
     if(f.hiddenUntil && (s.worldTime||0)<f.hiddenUntil)return {...f,opacity:0,reacting:false};
     if(f.count<=0){f.count=1;f.hiddenUntil=0;}
     const liked=App.getFishById(f.id).preferredBaits.includes(s.activeBaitId);
     const interested=(n.seed%5)/5<(liked?.95:.6);
     const naturalDistance=bait?Math.hypot(n.x-bait.x,n.y-bait.y):Infinity;
     const castId=fishing.castId||1;
     if(f.castId!==castId||!baitOut){f.castId=castId;f.noticedFor=0;}
     const notices=baitOut&&interested&&naturalDistance<radius;
     f.noticedFor=notices?(f.noticedFor||0)+dt:0;
     const delay=.45+(n.seed%7)*.16;
     const patience=7+(n.seed%5);
     const canChase=notices&&f.noticedFor>delay&&(f.noticedFor<patience||movingLure);
     let tx=n.x,ty=n.y;
     if(!baitOut){const shelter=(App.FISHING_FEATURES||[]).filter(p=>p.fish.includes(f.id)&&Math.hypot(n.x-p.x,n.y-p.y)<p.radius*1.8).sort((a,b)=>Math.hypot(n.x-a.x,n.y-a.y)-Math.hypot(n.x-b.x,n.y-b.y))[0];if(shelter){tx=n.x+(shelter.x-n.x)*.45;ty=n.y+(shelter.y-n.y)*.45;}}
     if(canChase){
       tx=bait.x+Math.sin(n.seed)*9;ty=bait.y+Math.cos(n.seed)*7;
     }
     const dx=tx-f.x,dy=ty-f.y,distance=Math.hypot(dx,dy);
     const step=Math.min(distance,dt*(canChase?30+(liked?18:0):22));
     const x=f.x+(dx/(distance||1))*step,y=f.y+(dy/(distance||1))*step;
     const allowed=App.getWaterBody(x,y)&&App.getFishingHabitat(s,{x,y}).fishPool.some(e=>e.fishId===f.id);
     if(allowed){f.x=x;f.y=y;}
     f.reacting=!!canChase;f.visualWeightKg=n.visualWeightKg;
     f.heading=Math.abs(dx)>.5?(dx>0?1:-1):n.heading;
     f.opacity=canChase?Math.max(.22,n.opacity):n.opacity;
     return f;
   });
 };
 App.getAmbientFish=(s,time)=>s.fishSchools || App.getNaturalFish(s,time);
 App.getSchoolInfluence=function(s,point){
   const bySpecies={};if(!point)return bySpecies;
   for(const f of s.fishSchools||[]){
     if(f.opacity<.04||f.count<=0)continue;
     const d=Math.hypot(f.x-point.x,f.y-point.y);
     if(d>=125)continue;
     const strength=Math.pow(1-d/125,2)*(1.8+Math.min(3,f.count||1)*.65);
     bySpecies[f.id]=Math.min(4,(bySpecies[f.id]||0)+strength);
   }
   return bySpecies;
 };
 App.getSchoolBiteBonus=s=>Math.min(.12,Object.values(App.getSchoolInfluence(s,s.fishing.castPoint)).reduce((sum,n)=>sum+n,0)*.025);
 App.consumeSchoolFish=function(s,id){
   const p=s.fishing.castPoint;if(!p)return;
   const candidate=(s.fishSchools||[]).filter(f=>f.id===id&&f.opacity>=.04&&Math.hypot(f.x-p.x,f.y-p.y)<125)
     .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
   if(!candidate)return;
   candidate.count=Math.max(0,candidate.count-1);
   if(!candidate.count){candidate.opacity=0;candidate.hiddenUntil=(s.worldTime||0)+40;}
 };
})();
