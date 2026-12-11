const assert=require('node:assert/strict');
require('./navigation-geometry.js');require('./tower-defense-pathing.js');require('./tower-defense-motion.js');
let checks=0;const s={base:{x:1200,y:900,radius:95},pathing:{mapVersion:1}};
const router=globalThis.TowerDefensePathing.createRouter({getState:()=>s,gridSize:40,worldWidth:2400,worldHeight:1800,
  isOpenPosition:()=>{checks++;return true;},isSegmentOpen:()=>true,
  moveEntityWithTileSlide:(u,x,y)=>{u.x+=x;u.y+=y;}});
const u={x:500,y:500,radius:12,hp:100,speed:100};
for(let i=0;i<600;i++)router.moveEnemy(u,s.base.x,s.base.y,1/60,1,{targetRadius:s.base.radius});
assert.ok(Math.hypot(u.x-s.base.x,u.y-s.base.y)<=s.base.radius+14.1,'direct route never reaches attack range');
assert.ok(checks<1500,`direct routing eagerly sampled the entire map: ${checks}`);
for(const fps of [30,60,120]){
  const p={vx:0,vy:0,maxSpeed:506},step=globalThis.TowerDefenseMotion.steer;
  for(let i=0;i<fps;i++)step(p,1,1,1/fps);
  assert.ok(Math.abs(Math.hypot(p.vx,p.vy)-506)<.01,'diagonal changes top speed');
  for(let i=0;i<Math.ceil(fps*.15);i++)step(p,-1,0,1/fps);
  assert.ok(p.vx<-440,`slow reversal at ${fps}fps`);
  for(let i=0;i<Math.ceil(fps*.2);i++)step(p,0,0,1/fps);
  assert.ok(Math.hypot(p.vx,p.vy)<5,`slow braking at ${fps}fps`);
}
console.log(`PASS runtime cost: direct route arrives with ${checks} occupancy checks (no eager 11,011-cell grid); steering at 30/60/120fps`);
