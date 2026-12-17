(function(){
 const App=window.FjordFritert,clamp=App.utils.clamp;
 // 0 is the surface, 1 is the bottom of the vertical fight track.
 App.FISH_FIGHTS={
   sild:{style:"settle",start:.92,range:.03,speed:.075,rest:2.6},
   hvitting:{style:"settle",start:.87,range:.065,speed:.115,rest:2.3},
   laue:{style:"settle",start:.9,range:.025,speed:.065,rest:2.8},
   mort:{style:"settle",start:.84,range:.055,speed:.095,rest:2.1},
   abbor:{style:"perch",start:.79,range:.1,speed:.22,rest:1.6},
   orret:{style:"dart",start:.6,range:.34,speed:.58,rest:.8},
   harr:{style:"hover",start:.44,range:.23,speed:.38,rest:1.15},
   gjedde:{style:"ambush",start:.78,range:.58,speed:.78,rest:2.2},
   roye:{style:"dive",start:.72,range:.48,speed:.73,rest:1.1},
   laks:{style:"leap",start:.58,range:.72,speed:1.05,rest:.6},
   makrell:{style:"school",start:.52,range:.4,speed:.52,rest:.95},
   sei:{style:"pulse",start:.55,range:.5,speed:.68,rest:.8},
   torsk:{style:"bottom",start:.82,range:.16,speed:.3,rest:1.8},
   lyr:{style:"climb",start:.68,range:.55,speed:.74,rest:.75},
   steinbit:{style:"stubborn",start:.86,range:.64,speed:.83,rest:1.8},
   brosme:{style:"drag",start:.87,range:.53,speed:.65,rest:1.3},
   lange:{style:"serpentine",start:.62,range:.34,speed:.8,rest:.7},
   uer:{style:"zigzag",start:.58,range:.7,speed:1.12,rest:.5},
   breiflabb:{style:"ambush",start:.89,range:.76,speed:1.1,rest:1.4},
   kveite:{style:"surge",start:.68,range:.84,speed:1.1,rest:.42},
 };
 App.startFishFight=function(f,id){
   const p=App.FISH_FIGHTS[id]||App.FISH_FIGHTS.abbor;
   f.fightActivity=Number.isFinite(f.expectedSaleValue)?clamp(.55+Math.log2(1+f.expectedSaleValue/10)*.2,.58,1.55):1;
   f.fishPosition=p.start;f.fishDestination=p.start;f.fishSpeed=p.speed*f.fightActivity;
   f.fishMoveTimer=p.rest;f.swimVelocity=0;f.fightStep=0;f.movementPhase="rest";
 };
 App.updateFishFight=function(f,dt){
   const p=App.FISH_FIGHTS[f.hookedFishId]||App.FISH_FIGHTS.abbor;
   if(f.fishSpeed===0)return;
   f.fishMoveTimer-=dt;
   f.fightStep=f.fightStep||0;
   if(f.fishMoveTimer<=0){
     f.fightStep++;
     const n=f.fightStep;
     let target=p.start,wait=p.rest,sprint=false;
     switch(p.style){
       case "settle": target=p.start+(Math.random()-.5)*p.range*2;break;
       case "perch": target=n%4===0?.56:p.start+(Math.random()-.5)*.16;wait=n%4===0?.7:p.rest;break;
       case "hover":target=.44+Math.sin(n*1.8)*p.range;break;
       case "bottom":target=n%4===0?.93:.78+Math.sin(n)*.1;break;
       case "school":target=n%2?.29:.73;wait=p.rest;break;
       case "dart":target=.12+Math.random()*.74;wait=.65+Math.random()*.65;sprint=true;break;
       case "ambush":target=n%2?.12+Math.random()*.2:p.start;wait=n%2?.8:p.rest;sprint=n%2===1;break;
       case "dive":target=n%3===0?.18:.64+Math.random()*.24;wait=n%3===0?.75:p.rest;sprint=n%3===0;break;
       case "leap":target=n%2?.1:.86;wait=.65+Math.random()*.4;sprint=true;break;
       case "pulse":target=n%3===0?.8:n%3===1?.23:.5;wait=n%3===2?1.2:.65;sprint=n%3!==2;break;
       case "climb":target=n%4===0?.85:Math.max(.12,.72-(n%4)*.21);wait=.65;sprint=n%4===0;break;
       case "stubborn":target=n%3===0?.14:.78+Math.random()*.12;wait=n%3===0?.8:p.rest;sprint=n%3===0;break;
       case "drag":target=n%2?.35:.9;wait=1.2+Math.random()*.5;break;
       case "serpentine":target=.5+Math.sin(n*1.9)*p.range;wait=.5+Math.random()*.35;break;
       case "zigzag":target=n%2?.08+Math.random()*.22:.7+Math.random()*.22;wait=.5+Math.random()*.25;sprint=true;break;
       case "surge":target=n%4===0?.48:n%2?.07:.92;wait=n%4===0?.32:.7+Math.random()*.25;sprint=true;break;
     }
     const activity=f.fightActivity||1;
     f.fishDestination=clamp(p.start+(target-p.start)*activity,.06,.94);
     // Let each chosen run finish: fast fish still travel continuously, never teleport.
     f.fishMoveTimer=Math.max(wait/activity,Math.abs(f.fishDestination-f.fishPosition)/f.fishSpeed+.12);
     f.movementPhase=sprint?"burst":p.style==="settle"?"rest":"swim";
   }
   const distance=f.fishDestination-f.fishPosition;
   const desired=Math.sign(distance)*Math.min(f.fishSpeed,Math.abs(distance)*7);
   f.swimVelocity=(f.swimVelocity||0)+(desired-(f.swimVelocity||0))*(1-Math.exp(-dt*10));
   const step=f.swimVelocity*dt;
   if(Math.abs(step)>Math.abs(distance)){f.fishPosition=f.fishDestination;f.swimVelocity=0;}
   else f.fishPosition=clamp(f.fishPosition+step,.06,.94);
 };
})();
