const fs=require("fs"),vm=require("vm");
let seed=9231;const math=Object.create(Math);math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const c=vm.createContext({window:{},Image:class{},Math:math,Date,console});
for(const f of ["gameState","spriteData","fishData","maps","worldGeometry","world","shop","player","fishBehavior","fishing","restaurant","worldLife","fishSchools"])
vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert;
function run(id,gear=1,policy="tracking"){
 const times=[];let won=0,lost=0;
 for(let trial=0;trial<60;trial++){
  const s=A.createInitialState();s.phase="day";s.currentMapId="verden";
  s.equipment.rodLevel=gear;s.equipment.reelLevel=gear===1?1:3;
  s.fishing.castPoint=["laue","mort","abbor"].includes(id)?{x:800,y:2450}:id==="laks"?{x:1510,y:1690}:id==="torsk"?{x:2890,y:3380}:{x:3950,y:3650};
  s.fishing.waterDepth=A.getWaterDepth(A.WORLD,s.fishing.castPoint.x,s.fishing.castPoint.y);
  s.fishing.mode="hooking";s.fishing.hookedFishId=id;s.fishing.hookMarker=.5;s.fishing.hookCenter=.5;
  A.handleFishingInput(s,A.WORLD,{interactPressed:true});
  let held=false,t=0;
  while(t<40&&s.fishing.mode==="reeling"){
   const f=s.fishing;
   if(policy==="hold")held=true;
   else if(Math.round(t*60)%8===0) held=f.marker+f.markerVelocity*.18>f.fishPosition+Math.sin(t*2+trial)*.025;
   A.updateFishing(s,{interactHeld:held},1/60,A.WORLD);t+=1/60;
  }
  if(s.pendingCatch){won++;times.push(t);}else lost++;
 }
 times.sort((a,b)=>a-b);return {id,gear,policy,won,lost,medianSeconds:+(times[Math.floor(times.length/2)]||0).toFixed(1)};
}
function targeting(){
 const s=A.createInitialState();s.phase="day";s.fishing.castPoint={x:800,y:2450};s.fishing.waterDepth=250;
 const pct=()=>{const e=A.getCastFishChoices(s,A.WORLD),sum=e.reduce((n,f)=>n+f.weight,0);return +(e.find(f=>f.fish.id==="abbor").weight/sum*100).toFixed(1);};
 const far=pct();s.fishSchools=[{id:"abbor",seed:3,x:810,y:2450,opacity:.2,count:3}];const near=pct();return {farAbborPercent:far,nearAbborPercent:near};
}
console.log(JSON.stringify({targeting:targeting(),fights:[run("laue"),run("mort"),run("abbor"),run("torsk"),run("steinbit"),run("laks"),run("kveite"),run("kveite",3),run("kveite",1,"hold")]},null,2));
