const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const c=vm.createContext({window:{},Math,Date,console,Image:class{constructor(){this.complete=true;this.naturalWidth=96;this.naturalHeight=112;}}});
for(const name of ['gameState','spriteData','fishData','maps','worldGeometry','world','shop','player','fishBehavior','fishing','restaurant','worldArtData','worldArt','residentArtData','calmWaterArt','residents'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
const A=c.window.FjordFritert;
assert.equal(A.VILLAGE_RESIDENTS.length,3);assert.equal(A.VILLAGE_ROUTINES.length,5);
assert.equal(new Set(A.VILLAGE_RESIDENTS.map(r=>r.homeId)).size,3);
let frameCount=0;
for(const person of A.VILLAGE_RESIDENTS)for(const direction of ['down','right','up','left']){
 const frames=A.RESIDENT_ART[person.id][direction];assert.equal(frames.length,4);assert.ok(new Set(frames).size>=3);
 for(const src of frames){const b=Buffer.from(src.split(',')[1],'base64');assert.equal(b.readUInt32BE(16),96);assert.equal(b.readUInt32BE(20),112);frameCount++;}
}
let samples=0,homeLatest=0;const routines=new Set(),visits=new Set(),astridStops=new Set();
for(let day=1;day<=3;day++){
 const s=A.createInitialState();s.day=day;A.beginCareer(s);assert.equal(s.residents.length,3);
 const observed=new Map(s.residents.map(r=>[r.id,0]));
 for(const def of A.VILLAGE_RESIDENTS)routines.add(A.getResidentRoutine(s,def).id);
 for(let t=0;t<180;t+=.1){
  s.dayTimeRemaining=Math.max(0,180-t);const before=s.residents.map(r=>({x:r.x,y:r.y}));A.updateResidents(s,.1);
  for(let i=0;i<s.residents.length;i++){
   const r=s.residents[i],definition=A.VILLAGE_RESIDENTS.find(d=>d.id===r.id),distance=Math.hypot(r.x-before[i].x,r.y-before[i].y);
   assert.ok(distance<=definition.speed*.1+.001,'Residents walk rather than teleport');
   assert.ok(A.canOccupyPoint(A.WORLD,{onBoat:false},r.x,r.y),`${r.id} stays on land and out of buildings at ${r.x},${r.y}`);
   if(!r.hidden)observed.set(r.id,observed.get(r.id)+1);
   for(const visit of r.visits)visits.add(visit);
   if(r.id==='astrid'&&r.arrived)astridStops.add(r.destination);
   if(t>=165)assert.equal(r.destination,'home','At 17:00 the destination becomes home');
   if(t>165&&r.hidden&&r.destination==='home')homeLatest=Math.max(homeLatest,A.getVillageClockMinutes(s));
   samples++;
  }
  if(Math.abs(t-70)<.05){const saved=A.hydrateState(JSON.parse(JSON.stringify(s)));assert.equal(JSON.stringify(saved.residents),JSON.stringify(s.residents),'Routes and positions survive saving');}
 }
 for(const r of s.residents){assert.ok(r.hidden&&r.destination==='home',r.id+' gets inside before 18');assert.ok(observed.get(r.id)>200,'Resident spends meaningful time in the world');assert.ok(r.visits.length>=(r.id==='mina'?2:3),'Resident visits shops and home');}
 const oldPositions=s.residents.map(r=>[r.x,r.y]);s.phase='summary';A.updateResidents(s,5);assert.equal(JSON.stringify(s.residents.map(r=>[r.x,r.y])),JSON.stringify(oldPositions),'Paused/outside-day simulation stays still');
}
assert.equal(routines.size,5);for(const id of ['tackle','bait','builder','workshop'])assert.ok(visits.has(id),'A resident visits '+id);
for(const stop of ['pondLookout','benchEast','benchVillage'])assert.ok(astridStops.has(stop),'Astrid reaches '+stop+' for a proper pause');
for(const def of A.VILLAGE_RESIDENTS)for(const [x,y,expected] of [[0,1,'down'],[1,0,'right'],[0,-1,'up'],[-1,0,'left']])assert.equal(A.getResidentFrame({id:def.id,facingX:x,facingY:y,walking:true,walkDistance:10}).direction,expected);
assert.ok(A.getResidentNavigationInfo().cachedRoutes<=64);
assert.equal(Object.keys(A.CALM_WATER_ART).length,6);for(const src of Object.values(A.CALM_WATER_ART)){const b=Buffer.from(src.split(',')[1],'base64');assert.equal(b.readUInt32BE(16),64);assert.equal(b.readUInt32BE(20),64);}
for(const kind of ['pond','river','sea']){
 const settings=A.WATER_MOTION[kind];assert.ok(settings.period>=8);assert.ok(settings.opacity<=.22);
 const sample=time=>{const values=[0,0,0,0];for(const layer of A.getWaterMotionLayers(kind,time,.37))values[layer.frame.index]+=layer.alpha;return values;};
 let previous=sample(0),largestDelta=0;
 for(let i=1;i<1200;i++){
  const current=sample(i/60);assert.ok(Math.abs(current.reduce((n,v)=>n+v,0)-1)<1e-9,'Water brightness does not pulse at transitions');
  const delta=current.reduce((n,v,j)=>n+Math.abs(v-previous[j]),0);largestDelta=Math.max(largestDelta,delta);previous=current;
 }
 assert.ok(largestDelta<.03,'No hard frame cuts at 60fps');assert.equal(JSON.stringify(sample(3.21)),JSON.stringify(sample(3.21)),'Paused water is deterministic');
}
// An evening is still one seating; walking villagers do not add service waves.
const dinner=A.createInitialState();A.beginCareer(dinner);dinner.phase='restaurant';dinner.equipment.chairsLevel=1;dinner.customerMix=Array(12).fill('lokale');
dinner.inventory=[{id:'meal',fishId:'abbor',name:'Abbor',weightKg:5,quality:55,taste:50,baseSaleValue:120}];dinner.restaurantPlan={meal:'kaker'};A.runRestaurantService(dinner);
assert.equal(dinner.lastDaySummary.served,4);assert.equal(dinner.lastDaySummary.turnedAway,8);const money=dinner.money;assert.equal(A.runRestaurantService(dinner),false);assert.equal(dinner.money,money);
console.log(JSON.stringify({residentFrames:frameCount,simulationSamples:samples,routines:routines.size,visitedBuildings:[...visits],navigation:A.getResidentNavigationInfo()}));
console.log('Five daily routines, actual shop entries, 17:00 homebound routes, collision, save continuity, calm blended water and one evening seating passed');
