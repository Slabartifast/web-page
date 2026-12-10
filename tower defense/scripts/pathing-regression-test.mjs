import assert from 'node:assert/strict';
import test from 'node:test';
import './navigation-geometry.js';
await import(process.env.TD_ROUTER_MODULE || './tower-defense-pathing.js');

const GRID = 40, WIDTH = 600, HEIGHT = 480;
const geometry = globalThis.TowerDefenseNavigationGeometry;
function harness(terrain = [], buildings = []) {
  let state = { base: { x: 100, y: 100, radius: 30 }, mapMeta: { cols: WIDTH / GRID, rows: HEIGHT / GRID } };
  const blocks = terrain.map(([c, r]) => ({ x: c * GRID, y: r * GRID, w: GRID, h: GRID }));
  const intersects = (x, y, radius, rect) => Math.hypot(x - Math.max(rect.x, Math.min(rect.x + rect.w, x)), y - Math.max(rect.y, Math.min(rect.y + rect.h, y))) < radius - 1e-7;
  function open(x, y, radius, opts = {}) {
    if (x < radius || y < radius || x > WIDTH - radius || y > HEIGHT - radius) return false;
    if (blocks.some(rect => intersects(x, y, radius, rect))) return false;
    return opts.ignoreBuildables || !buildings.some(item => item.hp > 0 && !(opts.friendly && item.kind === 'gate') && intersects(x, y, radius, geometry.obstacleRect(item, GRID)));
  }
  const router = globalThis.TowerDefensePathing.createRouter({
    getState: () => state, gridSize: GRID, worldWidth: WIDTH, worldHeight: HEIGHT,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), distance: (a,b,c,d) => Math.hypot(c-a,d-b),
    normalize: (x,y) => ({x:x/(Math.hypot(x,y)||1),y:y/(Math.hypot(x,y)||1)}),
    getGridCellAtWorld: (x,y) => ({col:Math.floor(x/GRID),row:Math.floor(y/GRID)}),
    getGridCellCenter: (col,row) => ({x:col*GRID+GRID/2,y:row*GRID+GRID/2}),
    isOpenPosition: open, getObstacles: () => buildings,
    isSegmentOpen: (a,b,radius,opts={}) => geometry.isSegmentOpen(a,b,radius,GRID,WIDTH,HEIGHT,(c,r) =>
      terrain.some(([col,row])=>col===c&&row===r) || (!opts.ignoreBuildables && buildings.some(item=>item.hp>0 && !(opts.friendly&&item.kind==='gate') &&
        c>=item.gridCol && c<item.gridCol+item.footprintCols && r>=item.gridRow && r<item.gridRow+item.footprintRows))),
    damageObstacle: (item, amount) => { item.hp -= amount; if (item.hp <= 0) router.invalidate('destroyed'); },
    moveEntityWithTileSlide: (unit, dx, dy, opts) => {
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
      for (let i=0; i<n; i++) {
        if (open(unit.x+dx/n,unit.y,unit.radius,opts)) unit.x+=dx/n;
        if (open(unit.x,unit.y+dy/n,unit.radius,opts)) unit.y+=dy/n;
      }
      return true;
    }
  });
  function walk(unit, target, opts = {}, seconds = 40) {
    const dt = opts.dt || 1/30;
    for (let i=0; i<seconds/dt; i++) {
      const before = { x:unit.x, y:unit.y };
      unit.attackCooldown = Math.max(0,(unit.attackCooldown||0)-dt);
      if (opts.friendly) router.moveFriendly(unit,target.x,target.y,dt,unit.speed,opts);
      else router.moveEnemy(unit,target.x,target.y,dt,1,{...opts,targetRadius:target.radius||0,targetRef:target.ref});
      assert.ok(open(unit.x,unit.y,unit.radius,opts),'unit intersects an obstacle');
      assert.ok(Math.hypot(unit.x-before.x,unit.y-before.y)<=unit.speed*dt+0.02,'unit teleported or exceeded its movement budget');
      const reach=opts.friendly?0:(opts.stopDistance??unit.radius+2);
      if (geometry.targetDistance(unit.x,unit.y,target,GRID)<=reach+0.02) return true;
    }
    return false;
  }
  return { router, open, walk, state, buildings, setState: value => { state=value; } };
}
const enemy = (x=500,y=380,radius=12,speed=95) => ({x,y,radius,speed,hp:100,damage:20,attackRate:0.3,attackCooldown:0});
const building = (col,row,kind='wall',w=1,h=1) => ({id:`${col}:${row}`,x:(col+w/2)*GRID,y:(row+h/2)*GRID,gridCol:col,gridRow:row,footprintCols:w,footprintRows:h,kind,hp:40});

test('arrives at the town instead of circling a zero-distance flow cell',()=>{
  const h=harness(), u=enemy();
  assert.ok(h.walk(u,h.state.base));
});
for (const radius of [8,12,18,26,31]) for (const dt of [1/60,0.1,0.23]) {
  test(`completes a U-shaped detour, radius=${radius}, dt=${dt}`,()=>{
    const cells=[];
    for(let r=2;r<=9;r++) cells.push([6,r]);
    for(let c=6;c<=11;c++) cells.push([c,2],[c,9]);
    const h=harness(cells),u=enemy(420,260,radius,130);
    assert.ok(h.walk(u,h.state.base,{dt},50),JSON.stringify({x:u.x,y:u.y,status:u._pathingNav?.status}));
  });
}
test('a disconnected town does not prevent reaching the selected player',()=>{
  const h=harness(Array.from({length:12},(_,r)=>[6,r])),u=enemy(500,380);
  assert.ok(h.walk(u,{x:400,y:100,radius:18}));
  assert.ok(u.x>280,'crossed the separating terrain wall');
});
test('retreat moves away from the player instead of falling back toward town',()=>{
  const h=harness(),u=enemy(220,180), before=Math.hypot(u.x-180,u.y-180);
  for(let i=0;i<20;i++) h.router.moveEnemyAway(u,180,180,0.05,1,84);
  assert.ok(Math.hypot(u.x-180,u.y-180)>before+40);
});
test('reaches the footprint of a large house from every side',()=>{
  const house=building(7,4,'house',2,3);
  for(const [x,y] of [[100,240],[520,240],[320,60],[320,430]]) {
    const h=harness([],[{...house}]),u=enemy(x,y);
    assert.ok(h.walk(u,{x:house.x,y:house.y,ref:house}));
  }
});
test('walks around built obstacles when a route exists without damaging them',()=>{
  const walls=Array.from({length:9},(_,r)=>building(7,r+1)),h=harness([],walls),u=enemy();
  assert.ok(h.walk(u,h.state.base));
  assert.ok(walls.every(w=>w.hp===40));
});
test('breaches a completely sealed route and continues to the original town target',()=>{
  const walls=Array.from({length:12},(_,r)=>building(7,r)),h=harness([],walls),u=enemy();
  assert.ok(h.walk(u,h.state.base));
  assert.ok(walls.some(w=>w.hp<=0));
});
test('handles multiple layers of blocking buildings',()=>{
  const walls=[6,8].flatMap(c=>Array.from({length:12},(_,r)=>building(c,r))),h=harness([],walls),u=enemy();
  assert.ok(h.walk(u,h.state.base,{},70));
  assert.ok(walls.filter(w=>w.hp<=0).length>=2);
});
test('new construction and demolition invalidate an existing route',()=>{
  const walls=[],h=harness([],walls),u=enemy();
  h.router.moveEnemy(u,100,100,0.1);
  walls.push(...Array.from({length:9},(_,r)=>building(7,r+1)));
  h.router.invalidate('built');
  assert.ok(h.walk(u,h.state.base));
  walls.forEach(w=>w.hp=0); h.router.invalidate('demolished');
  assert.ok(h.walk(enemy(),h.state.base));
});
test('friendly units pass through gates, enemies must breach them',()=>{
  const terrain=Array.from({length:12},(_,r)=>[7,r]).filter(([,r])=>r!==6);
  const gate=building(7,6,'gate'),h=harness(terrain,[gate]);
  assert.ok(h.walk(enemy(500,260),{x:120,y:260},{friendly:true}));
  assert.equal(gate.hp,40);
  assert.ok(h.walk(enemy(500,260),{x:120,y:260}));
  assert.ok(gate.hp<=0);
});
test('permanently unreachable terrain never causes teleportation',()=>{
  const h=harness(Array.from({length:12},(_,r)=>[6,r])),u=enemy();
  assert.equal(h.walk(u,h.state.base,{},8),false);
  assert.equal(u.x,500); assert.equal(u.y,380);
});
test('state replacement cannot reuse stale obstacle graphs',()=>{
  const h=harness(),u=enemy();
  h.router.getDistanceValue(500,380);
  h.buildings.push(...Array.from({length:12},(_,r)=>building(7,r)));
  h.setState({...h.state,pathing:{mapVersion:1}});
  assert.ok(h.walk(u,h.state.base));
  assert.ok(h.buildings.some(w=>w.hp<=0));
});

test('swept collision catches a grazing corner between point samples',()=>{
  const a={x:94,y:82},b={x:82,y:94},rect={x:40,y:40,w:40,h:40};
  assert.ok(Math.abs(geometry.segmentRectDistance(a,b,rect)-Math.sqrt(128))<1e-9);
  assert.equal(geometry.isSegmentOpen(a,b,11.32,40,600,480,(c,r)=>c===1&&r===1),false);
});
test('a moving player can be pursued around obstacles without reversing at each replan',()=>{
  const h=harness(Array.from({length:8},(_,r)=>[7,r+2])),u=enemy(500,380),target={x:100,y:100,radius:18};
  let reached=false;
  for(let i=0;i<2400;i++) {
    target.x=100+Math.sin(i/90)*35;
    h.router.moveEnemy(u,target.x,target.y,1/30,1,{targetRadius:18,routeMode:'wolf'});
    assert.ok(h.open(u.x,u.y,u.radius));
    if(geometry.targetDistance(u.x,u.y,target,GRID)<=u.radius+2.01){reached=true;break;}
  }
  assert.ok(reached);
});
test('friendly followers reach the exact commanded position',()=>{
  const h=harness([[7,4],[7,5],[7,6],[7,7]]),u=enemy();
  assert.ok(h.walk(u,{x:123,y:117},{friendly:true},40));
  assert.ok(Math.hypot(u.x-123,u.y-117)<0.02);
});
