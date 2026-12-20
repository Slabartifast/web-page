import test from 'node:test';
import assert from 'node:assert/strict';
import {TRACKS,pointAt,nearestPoint,wallEdges,angleDelta} from './tracks.mjs';
import {defaultSettings,validStats,carSpecs,PROFILES,sanitizeSettings,randomStats,CPU_LEVELS} from './config.mjs';
import {createRace,stepRace,STEP,resolveCarCollision,resolveWallCollision,updateProgress,aiSteering} from './simulation.mjs';
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
test('player lines around both sides of twist hairpins count every lap and rank correctly',()=>{
  const t=TRACKS[2];
  for(const lane of [-38,-25,0,25,38]){
    const r=createRace({...defaultSettings(),track:'twist',count:2,laps:3}),c=r.cars[0];
    for(let s=-40;s<t.length*3+5;s+=2){const p=pointAt(t,s);c.x=p.x-p.ty*lane;c.y=p.y+p.tx*lane;updateProgress(c,t,s/200,3);}
    assert.equal(c.lap,3,`lane ${lane}`);assert.ok(c.finished);
    assert.ok(c.progress>r.cars[1].progress);
  }
});
test('the marked twist apex has no wall inside the visible asphalt union',()=>{
  const track=TRACKS[2],car={x:944,y:372,vx:140,vy:80,angle:0,spin:0,wallCooldown:0};
  assert.ok(nearestPoint(track,car.x,car.y).distance>track.width/2-12,'reproduces the old false collision');
  for(let i=0;i<128;i++){const a=i*Math.PI/64;assert.ok(nearestPoint(track,car.x+12*Math.cos(a),car.y+12*Math.sin(a)).distance<=track.width/2);}
  const before={...car};assert.equal(resolveWallCollision(car,track),false);assert.deepEqual(car,before);
});

test('three points, including extreme builds, are required',()=>{
  for(const stats of PROFILES) assert.ok(validStats(stats));
  assert.ok(!validStats({turn:2,acceleration:2,speed:2}));
  assert.ok(!validStats({turn:-1,acceleration:1,speed:3}));
  assert.throws(()=>carSpecs({turn:0,acceleration:0,speed:0}));
  assert.ok(carSpecs(PROFILES[0]).turnRate>carSpecs(PROFILES[2]).turnRate);
  assert.ok(carSpecs(PROFILES[1]).acceleration>carSpecs(PROFILES[0]).acceleration);
  assert.ok(carSpecs(PROFILES[2]).maxSpeed>carSpecs(PROFILES[1]).maxSpeed);
});
test('malformed saved settings fall back safely and colours remain unique',()=>{
  const s=sanitizeSettings({players:8,count:99,laps:-1,cars:[{color:2,stats:null},{color:2,stats:PROFILES[0]}]});
  assert.equal(s.players,1);assert.equal(s.count,6);assert.equal(s.laps,5);assert.notEqual(s.cars[0].color,s.cars[1].color);
  assert.ok(s.cars.every(c=>validStats(c.stats)));
  assert.equal(s.difficulty,'normal');
  assert.equal(sanitizeSettings({...defaultSettings(),difficulty:'invalid'}).difficulty,'normal');
  for(const difficulty of Object.keys(CPU_LEVELS))assert.equal(sanitizeSettings({...defaultSettings(),difficulty}).difficulty,difficulty);
});
test('wall glancing blows preserve along-wall speed through repeated collision passes',()=>{
  const track=TRACKS[0],p=pointAt(track,track.length*.12345),offset=track.width/2-12+.5;
  const x=p.x-p.ty*offset,y=p.y+p.tx*offset,near=nearestPoint(track,x,y);
  const nx=(x-near.x)/near.distance,ny=(y-near.y)/near.distance,tx=-ny,ty=nx;
  const car={x,y,vx:tx*200+nx*50,vy:ty*200+ny*50,angle:p.angle,spin:0,wallCooldown:0};
  assert.ok(resolveWallCollision(car,track));
  assert.ok(Math.abs(car.vx*tx+car.vy*ty-200)<1e-8,'a brush must retain tangent speed');
  assert.ok(car.vx*nx+car.vy*ny<0,'the car must bounce away from the wall');
  const velocity={x:car.vx,y:car.vy};
  for(let i=0;i<6;i++)resolveWallCollision(car,track);
  assert.ok(Math.abs(car.vx-velocity.x)<1e-8&&Math.abs(car.vy-velocity.y)<1e-8);
});
test('a head-on wall hit rebounds without adding energy',()=>{
  const track=TRACKS[0],p=pointAt(track,0),x=p.x+track.width/2-12+1,y=p.y;
  const near=nearestPoint(track,x,y),nx=(x-near.x)/near.distance,ny=(y-near.y)/near.distance;
  const car={x,y,vx:nx*200,vy:ny*200,angle:0,spin:0,wallCooldown:0};
  resolveWallCollision(car,track);
  assert.ok(car.vx*nx+car.vy*ny< -90);
  assert.ok(Math.hypot(car.vx,car.vy)<200);
});
test('difficulty changes CPU driving with substantial variation even on hard',()=>{
  const races=Object.keys(CPU_LEVELS).map(difficulty=>createRace({...defaultSettings(),count:8,difficulty},{random:seeded(18)}));
  const [easy,normal,hard]=races;
  for(const race of races){assert.ok(race.cars.every(c=>validStats(c.stats)));assert.deepEqual(race.cars[0].specs,easy.cars[0].specs);}
  for(let i=1;i<8;i++){
    assert.deepEqual(easy.cars[i].stats,hard.cars[i].stats);
    assert.ok(easy.cars[i].driver.pace<normal.cars[i].driver.pace);
    assert.ok(normal.cars[i].driver.pace<hard.cars[i].driver.pace);
    assert.ok(easy.cars[i].driver.reaction>normal.cars[i].driver.reaction);
    assert.ok(normal.cars[i].driver.reaction>hard.cars[i].driver.reaction);
  }
  const drivers=hard.cars.slice(1).map(c=>c.driver),paces=drivers.map(d=>d.pace);
  assert.ok(Math.max(...paces)-Math.min(...paces)>.12);
  assert.ok(drivers.every(d=>d.mistakeStrength>.6&&d.reaction>.09&&d.pace<=1));
});
test('all 2–8 car grids fit inside each track without overlap',()=>{
  for(const track of TRACKS) for(let count=2;count<=8;count++) {
    const r=createRace({...defaultSettings(),track:track.id,count,players:2});
    assert.equal(new Set(r.cars.map(c=>c.color)).size,count);
    for(const c of r.cars) assert.ok(nearestPoint(track,c.x,c.y).distance<track.width/2-12);
    for(const a of r.cars) for(const b of r.cars) if(a.id!==b.id) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=24);
  }
});
test('eight has an open, collidable crossing with independent progress branches',()=>{
  const track=TRACKS[1];
  assert.ok(nearestPoint(track,600,400).distance<.01);
  for(const s of [0,track.length/2]) assert.ok(Math.abs(nearestPoint(track,600,400,s,80).s-s)<1);
  const a={x:590,y:400,vx:120,vy:0,angle:0,spin:0,hitCooldown:0};
  const b={x:610,y:400,vx:-120,vy:0,angle:Math.PI,spin:0,hitCooldown:0};
  assert.ok(resolveCarCollision(a,b));assert.ok(a.vx<0&&b.vx>0);
  assert.ok(wallEdges(track).length>100);
});
test('countdown, pause and human steering are independent',()=>{
  const r=createRace({...defaultSettings(),players:2,count:2});
  const x=r.cars[0].x;
  stepRace(r,[1,-1],1);assert.equal(r.cars[0].x,x);
  r.phase='paused';stepRace(r,[1,-1],1);assert.equal(r.countdown,2);
  r.phase='racing';const angles=r.cars.map(c=>c.angle);
  stepRace(r,[1,-1]);assert.ok(angleDelta(r.cars[0].angle-angles[0])>0);assert.ok(angleDelta(r.cars[1].angle-angles[1])<0);
});
test('reverse crossings and crossing branches never award a lap',()=>{
  for(const track of TRACKS) {
    const r=createRace({...defaultSettings(),track:track.id,count:2});const c=r.cars[0];
    c.progress=1;let p=pointAt(track,-1);c.x=p.x;c.y=p.y;
    updateProgress(c,track,1,3);assert.equal(c.lap,0);
    if(track.id==='eight') {
      c.progress=track.length/2-2;c.checkpoint=1;p=pointAt(track,track.length/2+2);c.x=p.x;c.y=p.y;
      updateProgress(c,track,1,3);assert.ok(Math.abs(c.progress-(track.length/2+2))<1);assert.equal(c.lap,0);
    }
  }
});
test('CPU builds are random, can use every three-point allocation and retain player choices',()=>{
  const builds=new Set(Array.from({length:200},()=>JSON.stringify(randomStats(seeded(1)))));
  assert.equal(builds.size,1);
  const rng=seeded(19),all=new Set(Array.from({length:500},()=>JSON.stringify(randomStats(rng))));
  assert.equal(all.size,10);
  const r=createRace({...defaultSettings(),count:8},{random:seeded(3)}),s=createRace({...defaultSettings(),count:8},{random:seeded(93)});
  assert.ok(r.cars.every(c=>validStats(c.stats)));
  assert.deepEqual(r.cars[0].stats,defaultSettings().cars[0].stats);
  assert.notDeepEqual(r.cars.slice(1).map(c=>c.stats),s.cars.slice(1).map(c=>c.stats));
});
test('being stuck or facing backwards never teleports a player back onto the route',()=>{
  const r=createRace({...defaultSettings(),count:2});r.phase='racing';const c=r.cars[0],p=pointAt(r.track,400);
  Object.assign(c,{x:p.x-p.ty*25,y:p.y+p.tx*25,angle:p.angle+Math.PI,progress:400,noProgress:20});
  const before={x:c.x,y:c.y};stepRace(r,[0]);
  assert.ok(Math.hypot(c.x-before.x,c.y-before.y)<1);
  for(let i=0;i<120*8;i++){const last={x:c.x,y:c.y};stepRace(r,[0]);assert.ok(Math.hypot(c.x-last.x,c.y-last.y)<15);assert.ok(r.events.every(e=>e.type!=='recover'));}
});
test('CPU steering has reaction delay, changing lines and bounded mistakes',()=>{
  const r=createRace({...defaultSettings(),count:2},{random:seeded(14)}),c=r.cars[1];
  const start=aiSteering(c,r.track,0,r.random);assert.equal(aiSteering(c,r.track,.01,r.random),start);
  const oldTarget=c.driver.laneTarget;aiSteering(c,r.track,20,r.random);
  assert.notEqual(c.driver.laneTarget,oldTarget);assert.ok(c.driver.mistakeUntil>20);
  assert.ok(Math.abs(c.driver.command)<=1);assert.ok(c.driver.reaction>.1);
  c.noProgress=5;c.angle=pointAt(r.track,c.progress).angle+Math.PI;c.driver.nextThink=0;
  const position={x:c.x,y:c.y};aiSteering(c,r.track,21,r.random);
  assert.equal(c.driver.throttle,0,'a stuck CPU should lift the throttle while turning out');
  assert.deepEqual({x:c.x,y:c.y},position,'self-extraction must not move or teleport the car');
});
test('varied CPU races finish safely at every level and all drivers can complete the route',()=>{
  const cases=[['normal',7],['normal',87],['normal',190],['easy',87],['hard',87]];
  for(const [difficulty,seed] of cases) for(const track of TRACKS) {
    const r=createRace({...defaultSettings(),track:track.id,count:8,laps:3,players:1,difficulty},{allCPU:true,random:seeded(seed)});
    let regulation=null;
    for(let i=0;i<120*240;i++) {
      stepRace(r,[],STEP);
      if(r.phase==='finished') {
        regulation??={time:r.time,finished:r.cars.filter(c=>c.finished).length};
        if(r.cars.every(c=>c.finished))break;
        // A broad field may legitimately miss the existing 60-second cut-off.
        // Separately verify that those drivers can finish without any position reset.
        r.phase='racing';
      }
    }
    const finished=r.cars.filter(c=>c.finished).length;
    console.log(track.name, {difficulty,seed,atCutOff:regulation?.finished,allFinishedAt:Math.round(r.time)});
    assert.ok(regulation,'the race must terminate within its time limit');
    assert.ok(regulation.finished>=6,'the majority of the CPU field should finish before the cut-off');
    assert.ok(regulation.time-r.finishClock<=60+STEP*2);
    for(const c of r.cars) {
      assert.ok(Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.vx)&&Number.isFinite(c.vy));
      assert.ok(nearestPoint(track,c.x,c.y).distance<track.width/2);
    }
    assert.equal(finished,8,`${track.name}: all CPUs must finish`);
  }
});
