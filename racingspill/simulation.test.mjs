import test from 'node:test';
import assert from 'node:assert/strict';
import {TRACKS,pointAt,nearestPoint,wallEdges,angleDelta} from './tracks.mjs';
import {defaultSettings,validStats,carSpecs,PROFILES,sanitizeSettings} from './config.mjs';
import {createRace,stepRace,STEP,resolveCarCollision,updateProgress,recoverCar} from './simulation.mjs';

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
test('reverse crossings, crossing branches and recovery never award a lap',()=>{
  for(const track of TRACKS) {
    const r=createRace({...defaultSettings(),track:track.id,count:2});const c=r.cars[0];
    c.progress=1;let p=pointAt(track,-1);c.x=p.x;c.y=p.y;
    updateProgress(c,track,1,3);assert.equal(c.lap,0);
    const gate=c.checkpoint,progress=c.progress;recoverCar(c,track);
    assert.equal(c.checkpoint,gate);assert.equal(c.progress,progress);
    if(track.id==='eight') {
      c.progress=track.length/2-2;c.checkpoint=1;p=pointAt(track,track.length/2+2);c.x=p.x;c.y=p.y;
      updateProgress(c,track,1,3);assert.ok(Math.abs(c.progress-(track.length/2+2))<1);assert.equal(c.lap,0);
    }
  }
});
test('eight CPU cars finish three laps on every track without invalid physics',()=>{
  for(const track of TRACKS) {
    const r=createRace({...defaultSettings(),track:track.id,count:8,laps:3,players:1},{allCPU:true});
    for(let i=0;i<120*240&&r.phase!=='finished';i++) stepRace(r,[],STEP);
    const finished=r.cars.filter(c=>c.finished).length;
    console.log(track.name, {time:Math.round(r.time),finished,recoveries:r.cars.map(c=>c.recoveries)});
    for(const c of r.cars) {
      assert.ok(Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.vx)&&Number.isFinite(c.vy));
      assert.ok(nearestPoint(track,c.x,c.y).distance<track.width/2);
    }
    assert.equal(finished,8,`${track.name}: all CPUs must finish`);
  }
});
