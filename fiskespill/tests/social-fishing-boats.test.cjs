const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const c=vm.createContext({window:{},Math,Date,console,Image:class{constructor(){this.complete=true;this.naturalWidth=160;this.naturalHeight=160;}}});
for(const name of ['gameState','spriteData','fishData','maps','worldGeometry','world','shop','legacy','player','fishBehavior','fisherArtData','fisherAnimator','fishing','restaurant','residentArtData','residents','residentDialogueData','residentDialogue','boatArtData','boats'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
const A=c.window.FjordFritert,s=A.createInitialState();A.beginCareer(s);
s.onBoat=true;s.player.x=4300;s.player.y=3800;
for(const [x,y] of [[0,1],[0,-1],[1,0],[-1,0]])for(const aim of [0,.25,.5,.75,1]){
 s.player.facingX=x;s.player.facingY=y;s.fishing.mode='aiming';s.fishing.aim=aim;
 const context=A.getCastContext(s,A.WORLD,1,aim),rod=A.getRodPose(s);assert.ok(context.ok);
 const dx=context.castPoint.x-s.player.x,dy=context.castPoint.y-s.player.y;
 assert.ok(Math.abs(dx*Math.sin(rod.angle)-dy*Math.cos(rod.angle))<1e-7,'All four cardinal casts follow the displayed rod angle');
 s.fishing.castPower=1;s.fishing.inputLock=0;A.handleFishingInput(s,A.WORLD,{interactPressed:true});
 for(const time of [0,.1,.3,.49]){s.fishing.timer=time;assert.ok(Math.abs(A.getRodPose(s).angle-rod.angle)<1e-9,'Release animation preserves the selected angle');}
 s.fishing=A.createEmptyFishingState();
}
assert.ok(Math.abs(A.getCastAngle(s,1)-A.getCastAngle(s,0)-Math.PI)<1e-10);
const locked=A.createInitialState();locked.phase='day';locked.fishing.mode='aiming';locked.fishing.inputLock=.22;A.updateFishing(locked,{},.1,A.WORLD);assert.equal(locked.fishing.aim,.5,'Aim stays centered during the input cooldown');
function waiting(bait){const r=A.createInitialState();A.beginCareer(r);r.activeBaitId=bait;r.player.x=2890;r.player.y=3315;r.fishing.mode='waiting';r.fishing.castPoint={x:2890,y:3415};r.fishing.waterDepth=25;r.fishing.waitTime=.1;return r;}
for(const bait of ['mark','sluk','spinner','pilk']){
 const r=waiting(bait);A.handleFishingInput(r,A.WORLD,{interactPressed:true,interactHeld:true});
 for(let i=0;i<179;i++)A.updateFishing(r,{interactHeld:true},1/60,A.WORLD);
 assert.equal(r.fishing.mode,'waiting','Holding to retrieve cannot accidentally start a fish fight');
 A.updateFishing(r,{interactHeld:true},1/60,A.WORLD);assert.equal(r.fishing.mode,'idle');assert.equal(r.fishing.castPoint,null);
}
const tap=waiting('sluk');tap.fishing.waitTime=100;const originalY=tap.fishing.castPoint.y;
A.handleFishingInput(tap,A.WORLD,{interactPressed:true,interactHeld:true});A.updateFishing(tap,{interactHeld:true},.1,A.WORLD);A.handleFishingInput(tap,A.WORLD,{interactReleased:true});
assert.equal(tap.fishing.jigCount,1);assert.ok(tap.fishing.castPoint.y<originalY);assert.equal(tap.fishing.mode,'waiting');assert.equal(tap.fishing.retrieveHold,0);
const interrupted=waiting('mark');A.handleFishingInput(interrupted,A.WORLD,{interactPressed:true,interactHeld:true});A.updateFishing(interrupted,{interactHeld:true},1,A.WORLD);A.updateFishing(interrupted,{},.01,A.WORLD);assert.equal(interrupted.fishing.retrieveHold,0);
const npc=A.createInitialState();A.beginCareer(npc);npc.dayTimeRemaining=90;
const astrid=npc.residents.find(r=>r.id==='astrid');Object.assign(astrid,{x:2300,y:3300,hidden:false,opacity:1});npc.player.x=2320;npc.player.y=3300;
assert.ok(A.startResidentConversation(npc,'astrid'));assert.equal(npc.ui.activePanel,'dialogue');const first=npc.dialogue.line;assert.ok(A.startResidentConversation(npc,'astrid'));assert.notEqual(npc.dialogue.line,first);
npc.dayTimeRemaining=10;assert.equal(A.getResidentDialogue(npc,'astrid').context,'home');
npc.player.x=2800;assert.equal(A.startResidentConversation(npc,'astrid'),false,'No conversations from across the map');
const minaDef=A.VILLAGE_RESIDENTS.find(r=>r.id==='mina');assert.equal(A.getResidentRoutine(npc,minaDef).id,'forest');
const legacy=A.createInitialState();A.beginCareer(legacy);legacy.residents=legacy.residents.slice(0,2);legacy.residents[0].x=2300;legacy.residents[0].y=3300;A.updateResidents(legacy,0);assert.equal(legacy.residents[0].x,2300);assert.equal(legacy.residents[0].y,3300);assert.equal(legacy.residents.length,3,'Adding Mina preserves existing resident positions');
let forestVisits=0;A.startResidentDay(npc);npc.phase='day';for(let i=0;i<1800;i++){npc.dayTimeRemaining=180-i*.1;A.updateResidents(npc,.1);const m=npc.residents.find(r=>r.id==='mina');if(m.y<2400&&m.x<1800&&!m.hidden)forestVisits++;}assert.ok(forestVisits>50,'Mina actually walks into the forest');
const layers=[];const ctx=new Proxy({}, {get:(o,k)=>o[k]||(k==='drawImage'?()=>layers.push('image'):()=>{}),set:(o,k,v)=>(o[k]=v,true)});
for(let level=1;level<=3;level++)for(const [x,y,d] of [[0,1,'down'],[1,0,'right'],[0,-1,'up'],[-1,0,'left']]){
 s.equipment.boatLevel=level;s.onBoat=true;s.player.facingX=x;s.player.facingY=y;const b=Buffer.from(A.BOAT_ART[level][d].split(',')[1],'base64');assert.equal(b.readUInt32BE(16),160);assert.equal(b.readUInt32BE(20),160);
 const box=A.getBoatLayout(s),seat=A.getBoatSeatOffset(s);assert.ok(Math.abs(seat.x)<box.width/2);assert.ok(box.rimY<s.player.y+seat.y);
 assert.ok(A.drawBoat(ctx,s));assert.ok(A.drawFisherman(ctx,s,true));assert.ok(A.drawBoat(ctx,s,true));
}
assert.ok(layers.length>=36);assert.ok(!fs.readFileSync('src/worldRender.js','utf8').includes('Havn og båter'));
const moored=A.createInitialState();A.beginCareer(moored);moored.player.x=3150;moored.player.y=3285;moored.ui.shopBuildingId='builder';
assert.equal(A.drawMooredBoat(ctx,moored),false,'No ghost boat before purchase');
moored.devFreeUpgrades=true;moored.level=20;
for(let level=1;level<=3;level++){
 assert.ok(A.purchaseItem(moored,'boat').ok);assert.equal(moored.onBoat,false);
 const position=JSON.stringify(moored.player),count=layers.length;
 assert.equal(A.drawMooredBoat(ctx,moored),true,'Purchased boat appears before boarding');
 assert.equal(layers.length,count+1);assert.equal(JSON.stringify(moored.player),position,'Drawing the moored boat does not move the player');
 const sail=A.createInitialState();A.beginCareer(sail);sail.equipment.boatLevel=level;sail.onBoat=true;Object.assign(sail.player,{x:4100,y:3800});
 for(let i=0;i<60;i++)A.updatePlayer(sail,{moveX:1,moveY:0},1/60);
 const distance=sail.player.x-4100;
 assert.ok(Math.abs(distance-A.getBoatSpeed(level))<.001,'Actual movement matches boat speed');
 assert.ok(distance>=[0,40,90,140][level],'All boat tiers have useful travel speed');
 if(level>1)assert.ok(A.getBoatSpeed(level)>A.getBoatSpeed(level-1)*1.4,'Boat upgrades remain meaningfully faster');
 Object.assign(sail.player,A.BOAT_LAUNCH);assert.ok(A.canOccupyPoint(A.WORLD,sail,sail.player.x,sail.player.y));
 assert.equal(A.getWorldInteraction(sail).action,'boat','The visible mooring is close enough to disembark');
 assert.equal(A.drawMooredBoat(ctx,sail),false,'No duplicate boat while sailing');
}
console.log('Purchased moored boats, all three travel speeds, safe launch and boarding radius passed');
console.log('Dialogue by time/place, forest walker, 180-degree cardinal aim, locked release angle, three-second retrieval, short jigs and twelve layered boats passed');
