const assert=require('node:assert/strict');
require('./navigation-geometry.js');require('./tower-defense-pathing.js');require('./tower-defense-economy.js');
const g=globalThis.TowerDefenseNavigationGeometry;
function harness(buildings=[]){
  const W=800,H=600,G=40,s={phase:'wave',base:{x:680,y:300,radius:30},enemies:[],supportUnits:[],pathing:{mapVersion:1}};
  const blocked=(c,r,o)=>buildings.some(b=>b.hp>0&&!(o.ignoreBuildables||o.friendly&&b.kind==='gate')&&c>=b.gridCol&&c<b.gridCol+b.footprintCols&&r>=b.gridRow&&r<b.gridRow+b.footprintRows);
  const segment=(a,b,r,o)=>g.isSegmentOpen(a,b,r,G,W,H,(c,row)=>blocked(c,row,o));
  const open=(x,y,r,o={})=>segment({x,y},{x,y},r,o);
  let clock=0;
  const router=globalThis.TowerDefensePathing.createRouter({getState:()=>s,gridSize:G,worldWidth:W,worldHeight:H,
    now:()=>clock+=.01,frameBudgetMs:2,maxWorkPerFrame:60,isOpenPosition:open,isSegmentOpen:segment,
    segmentOpenSteps:(a,b,r,o)=>g.segmentOpenSteps(a,b,r,G,W,H,(c,row)=>blocked(c,row,o)),getObstacles:()=>buildings,
    damageObstacle:(b,n)=>{b.hp-=n;if(b.hp<=0)router.invalidate('destroyed');},
    moveEntityWithTileSlide:(u,dx,dy,o)=>{if(open(u.x+dx,u.y+dy,u.radius,o)){u.x+=dx;u.y+=dy;}}
  });
  function tick(target=s.base){router.beginFrame();for(const u of s.enemies){u.attackCooldown=Math.max(0,(u.attackCooldown||0)-1/60);router.moveEnemy(u,target.x,target.y,1/60,1,{targetRadius:target.radius||0});assert.ok(open(u.x,u.y,u.radius));}const stats=router.endFrame();assert.ok(stats.work<=60);return stats;}
  return {s,router,tick,open};
}
const wall=(c,r,w=1,h=1,kind='wall')=>({id:`${c}:${r}`,kind,x:(c+w/2)*40,y:(r+h/2)*40,gridCol:c,gridRow:r,footprintCols:w,footprintRows:h,hp:40});
const unit=(y=300)=>({x:100,y,radius:10,speed:110,hp:100,damage:20,attackRate:.1});
{
  const h=harness([wall(8,3,1,8)]);h.s.enemies=[unit(260),unit(300),unit(340)];let deferred=0,completed=0;
  for(let i=0;i<2400;i++){const f=h.tick();if(f.pending)deferred++;completed+=f.completed;}
  assert.ok(deferred>2&&completed>=3,'searches did not resume across frames');
  for(const u of h.s.enemies)assert.ok(Math.hypot(u.x-680,u.y-300)<=44.1,'queued enemy never reached attack range');
}
{
  const h=harness([wall(8,0,1,15)]),u=unit();h.s.enemies=[u];let first;
  h.router.beginFrame();first=h.router.getDistanceValue(u.x,u.y,u.radius);assert.equal(h.router.isReachableEnemyPosition(u.x,u.y,u.radius),null);h.router.endFrame();assert.ok(Number.isNaN(first),'pending field masquerades as unreachable');
  for(let i=0;i<3000;i++)h.tick();
  assert.ok(Math.hypot(u.x-680,u.y-300)<=44.1,'enemy never breached and completed its route');
}
{
  const buildings=[wall(8,2,1,10)],h=harness(buildings),u=unit();h.s.enemies=[u];h.tick();
  buildings.push(wall(13,2,1,10));h.router.invalidate('built during queued search');
  for(let i=0;i<3000;i++)h.tick();assert.ok(Math.hypot(u.x-680,u.y-300)<=44.1,'stale job prevented arrival after construction');
  const old=u._pathingNav.key;h.s.pathing.mapVersion++;h.router.invalidate('new map');h.tick();assert.ok(!u._pathingNav||u._pathingNav.key!==old);
}
// Casualties are distributed across jobs and idle people; no phantom workers.
{
  const h=harness([wall(8,3,1,8)]),u=unit(),target={x:650,y:180,radius:12};h.s.enemies=[u];
  for(let i=0;i<2200;i++){
    if(i<400)target.y=180+(i%120);else target.y=380;
    const before={x:u.x,y:u.y};h.tick(target);
    assert.ok(Math.hypot(u.x-before.x,u.y-before.y)<=u.speed/60+.001,'moving target caused teleportation');
  }
  assert.ok(Math.hypot(u.x-target.x,u.y-target.y)<=26.1,'moving target starved its queued route');
  h.router.clearRouteState(u);u.x=100;u.y=300;h.tick();h.s.enemies=[];h.tick();h.s.enemies=[u];
  for(let i=0;i<1800;i++)h.tick();assert.ok(Math.hypot(u.x-680,u.y-300)<=44.1,'cancelled request could not be replaced');
}
// Casualties are distributed across jobs and idle people; no phantom workers.
{
  let s={villagers:10,jobs:{farmers:2,lumberjacks:2,quarryers:1,builders:1,researchers:0}},events=[];
  const pop=globalThis.TowerDefenseEconomy.createPopulation({getState:()=>s,onLoss:e=>events.push(e)});
  assert.equal(pop.lose(5,'knight-death'),5);assert.equal(s.villagers,5);assert.equal(Object.values(s.jobs).reduce((a,b)=>a+b,0),3);assert.equal(events[0].count,5);
  s={villagers:18,jobs:{farmers:6,lumberjacks:5,quarryers:3,builders:2,researchers:2},houses:[{hp:0},{hp:260}]};
  assert.equal(pop.destroyHouse(s.houses[0]),4);assert.equal(s.villagers,14);assert.equal(Object.values(s.jobs).reduce((a,b)=>a+b,0),14);
  assert.equal(pop.lose(99,'knight-death'),14);assert.equal(s.villagers,0);assert.equal(Object.values(s.jobs).reduce((a,b)=>a+b,0),0);
  s={villagers:10,jobs:{farmers:4,lumberjacks:4,builders:4},houses:[{hp:0}]};pop.normalize();assert.equal(Object.values(s.jobs).reduce((a,b)=>a+b,0),10);assert.equal(pop.destroyHouse(s.houses[0]),0,'empty housing must not kill people');
}
// Both segment APIs must return exactly the same geometry result.
for(let i=0;i<100;i++){
  const a={x:30+(i*31)%700,y:30+(i*47)%500},b={x:30+(i*13)%700,y:30+(i*19)%500},blocked=(c,r)=>c===8&&r>2&&r<10;
  const expected=g.isSegmentOpen(a,b,12,40,800,600,blocked),iterator=g.segmentOpenSteps(a,b,12,40,800,600,blocked);let result;do{result=iterator.next();}while(!result.done);assert.equal(result.value,expected);
}
console.log('PASS budgeted navigation: resumed searches, fair queue, actual arrival/breach, queued invalidation, pending fields, 100 geometry comparisons and population casualties');
