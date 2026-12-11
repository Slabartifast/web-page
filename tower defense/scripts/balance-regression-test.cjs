// Approved v99 changes are explicit; the measured v98 reference is never rewritten.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const reference=require('./balance-v98-fixture.json'),root=path.resolve(__dirname,'..');let server,browser;
async function main(){
  server=http.createServer(async(req,res)=>{try{
    const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    let body=await fs.readFile(file);
    if(file.endsWith('.html'))body=body.toString().replace('      registerButtons();',`window.__BAL99={
      types:ENEMY_TYPES,towers:TOWER_TYPES,costs:BUILD_COSTS,tuning:ECONOMY_TUNING,
      next:()=>getNextWave(),launch:w=>launchWave(w-1),tick:(e,dt)=>updateEnemyBehavior(e,dt),
      damage:(e,n)=>damageEnemy(e,n,{source:'balance-test',fromX:1200,fromY:900}),update:dt=>update(dt),
      spawn:(type,w)=>spawnEnemy(type,{waveNumber:w,position:{x:1440,y:900},quiet:true}),
      build:(key,x,y)=>buildTowerAt(key,x,y),canPlace:(key,x,y)=>canPlaceTower(x,y,key),built:()=>buildRadialMenu(state.menu),menu:(key,x,y)=>CORE_RUNTIME_V6.buildMenuOptionFromKey(key,x,y),
      select:o=>handleMenuSelection(o),draw:()=>draw(),
      rebuild:()=>CORE_RUNTIME_V6.rebuildRuntimeMap(true)};registerButtons();`);
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'image/png');res.end(body);
  }catch(e){res.writeHead(404).end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{let seed=17;window.__seedBalance=()=>{seed=17;};Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};window.requestAnimationFrame=()=>1;Element.prototype.requestFullscreen=()=>Promise.resolve();window.__balanceClock=5000;Object.defineProperty(performance,'now',{value:()=>window.__balanceClock});});
  await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);await page.waitForFunction(()=>window.__BAL99);
  const measured=await page.evaluate(()=>{
    const api=window.__mountedVillageDefense,b=window.__BAL99;
    function reset(){localStorage.clear();window.__seedBalance();api.dev.runBasicSmokeCheck();const s=api.getState();s.phase='build';s.audio.enabled=false;s.townOpen=false;s.v33ResearchOpen=false;s.v67.tutorialOpen=false;s.v67.tutorialClickBlockUntil=0;s.map.naturalWalls=[];s.towers=[];s.barriers=[];s.houses=[];s.archeryRangeBuildings=[];s.stablesBuildings=[];s.university=null;s.player.x=s.base.x;s.player.y=s.base.y;s.enemies=[];s.logs=[];window.__balanceClock+=2000;b.rebuild();return s;}
    const waves=[],transactions=[],summons=[];
    let s=reset();
    const defs=JSON.parse(JSON.stringify({types:b.types,towerDefs:b.towers,buildCosts:b.costs,tuning:b.tuning}));
    for(let w=1;w<=20;w++){
      s.phase='build';s.activeWave=null;s.nextWave=w-1;b.next();b.launch(w);
      if(s.activeWave?.waveNumber!==w)throw Error('Wave launch mismatch '+w);
      waves.push({wave:w,entries:JSON.parse(JSON.stringify(s.activeWave.blueprint.entries))});
    }
    for(const key of Object.keys(b.towers))for(const wave of [1,4,5,10,15])for(const wealth of ['exact','wood-short','stone-short','empty','blocked','stale-menu']){
      s=reset();s.nextWave=wave-1;s.gold=0;if(b.towers[key].researchKey)s.research[b.towers[key].researchKey]=true;
      const cost=b.costs.tower[key];s.wood=cost.wood;s.stone=cost.stone;
      if(wealth==='wood-short')s.wood--;if(wealth==='stone-short')s.stone--;if(wealth==='empty')s.wood=s.stone=0;
      let point;for(let dy=-400;dy<=400&&!point;dy+=80)for(let dx=-400;dx<=400&&!point;dx+=80)if(b.canPlace(key,s.base.x+dx,s.base.y+dy))point={x:s.base.x+dx,y:s.base.y+dy};
      if(!point)throw Error('No open test footprint: '+key);
      const x=wealth==='blocked'?s.base.x:point.x,y=wealth==='blocked'?s.base.y:point.y,option=b.menu(key,x,y);
      if(wealth==='stale-menu')s.stone=0;
      const before=[s.gold,s.wood,s.stone];
      if(wealth==='stale-menu'){s.menu={kind:'build',anchorX:x,anchorY:y,options:[option]};b.select(option);}else b.build(key,x,y);
      const built=s.towers.length,after=[s.gold,s.wood,s.stone];
      // A repeat call on the occupied tile must never charge or create another tower.
      b.build(key,x,y);if(s.towers.length!==built||JSON.stringify(after)!==JSON.stringify([s.gold,s.wood,s.stone]))throw Error('Duplicate construction charged or built');
      transactions.push({key,wave,wealth,cost,built,before,after});
    }
    for(const diff of ['easy','normal','hard']){
      s=reset();s.difficultyKey=diff;s.phase='wave';s.player.alive=false;s.base.hp=s.base.maxHp=1e9;
      const random=Math.random;Math.random=()=>.5;
      const boss=b.spawn('warlord',5),hp=boss.maxHp,initial=boss.summonCooldown;boss.x=s.base.x+220;boss.y=s.base.y;
      let first=null,second=null,previous=0,at30=null,at11=null;
      for(let i=1;i<=4800;i++){
        b.tick(boss,1/30);const cycles=boss.summonCycles||0;
        if(cycles>previous){if(first===null)first=i/30;else if(second===null)second=i/30;previous=cycles;}
        if(i===330)at11=cycles;if(i===900)at30=cycles;
      }
      summons.push({diff,hp,initial,at11,at30,first,second,cycles:boss.summonCycles,children:s.enemies.length-1});
      Math.random=random;
      s.enemies=[];const king=b.spawn('siegeking',10);if(king.summonCooldown!==8.4)throw Error('Siege King initial cooldown changed');
    }
    // Boss death must not end the wave while its summoned units remain alive.
    s=reset();s.nextWave=4;b.next();b.launch(5);s.activeWave.queue=[];
    const boss=b.spawn('warlord',5);for(let i=0;i<365;i++)b.tick(boss,1/30);
    if(s.enemies.length!==4)throw Error('Expected boss and one reinforcement pack');
    b.damage(boss,boss.hp);b.update(1/30);
    if(s.phase!=='wave'||!s.enemies.length)throw Error('Boss death ended wave before reinforcements died');
    for(const enemy of s.enemies.slice())b.damage(enemy,enemy.hp);
    b.update(1/30);
    if(s.phase!=='summary'||s.nextWave!==5||s.activeWave||s.raidSummary?.wave!==5)throw Error('Cleared first-boss wave did not reach its summary');
    // Leave a representative wave-5 view for visual inspection.
    s=reset();s.wood=52;s.stone=32;b.build('archer',s.base.x+240,s.base.y+80);b.build('archer',s.base.x-240,s.base.y+80);s.nextWave=4;b.next();b.launch(5);b.spawn('warlord',5);b.draw();
    return {defs,waves,transactions,summons};
  });
  const expectedTypes=structuredClone(reference.types);
  Object.assign(expectedTypes.warlord,{hp:800,summonCooldown:9,initialSummonCooldown:12});
  assert.deepEqual(measured.defs,{types:expectedTypes,towerDefs:reference.towerDefs,buildCosts:reference.buildCosts,tuning:reference.tuning},'Unapproved definition/economy change');
  for(const old of reference.waves){
    const actual=measured.waves.find(w=>w.wave===old.wave),expected=structuredClone(old.entries);
    if(old.wave===5)for(const entry of expected)entry.delay*=1.2;
    if(old.wave===10){
      // The old 42-entry crowd copy included the boss at index 102.
      assert.equal(expected[102].type,'siegeking');assert.equal(expected[103].type,'wolf');
      expected[102]={...expected[103]};
    }
    assert.deepEqual(actual.entries,expected,'Unapproved wave queue change: '+old.wave);
    if(old.wave===5||old.wave===10)assert.equal(actual.entries.filter(e=>measured.defs.types[e.type].boss).length,1);
  }
  for(const t of measured.transactions){
    const accepted=t.wealth==='exact';assert.equal(t.built,accepted?1:0,JSON.stringify(t));
    assert.deepEqual(t.after,accepted?[0,0,0]:t.before,'Payment is not atomic: '+JSON.stringify(t));
  }
  for(const t of measured.summons){
    const scale={easy:.7,normal:1,hard:1.3}[t.diff];assert.ok(Math.abs(t.hp-800*1.096*scale)<1e-8);
    assert.equal(t.initial,12);assert.equal(t.at11,0);assert.equal(t.at30,2);
    assert.ok(Math.abs(t.first-12)<.04);assert.ok(Math.abs(t.second-t.first-9)<.04);
    assert.equal(t.cycles,15);assert.equal(t.children,45);
  }
  // A real pointer-driven build goes through the shared menu/input path too.
  await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='build';s.activeWave=null;s.enemies=[];s.gold=0;s.wood=26;s.stone=16;s.menu=null;window.__balanceClock+=2000;window.__BAL99.draw();});
  const countBeforeClick=await page.evaluate(()=>window.__mountedVillageDefense.getState().towers.length);
  const point=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState(),b=window.__BAL99,x=s.base.x+320,y=s.base.y-160,o=b.menu('archer',x,y);s.menu={kind:'build',anchorX:x,anchorY:y,options:[o]};b.draw();const c=document.querySelector('canvas'),r=c.getBoundingClientRect(),p=b.built().options.find(o=>o.key==='archer');return {x:r.x+p.x/c.width*r.width,y:r.y+p.y/c.height*r.height};});
  await page.mouse.click(point.x,point.y);
  let clicked=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return [s.towers.length,s.wood,s.stone];});
  // Touch focus may require a confirmation tap; an extra tap must never double-buy.
  if(clicked[0]===countBeforeClick){await page.mouse.click(point.x,point.y);clicked=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return [s.towers.length,s.wood,s.stone];});}
  assert.deepEqual(clicked,[countBeforeClick+1,0,0],'Real menu construction must pay once');
  if(process.env.TD_SCREENSHOT_DIR){await page.evaluate(()=>{window.__mountedVillageDefense.getState().banners=[];window.__BAL99.draw();});await fs.mkdir(process.env.TD_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.TD_SCREENSHOT_DIR,'v99-balance-build.png')});}
  assert.deepEqual(errors,[]);console.log(`PASS balance: ${measured.transactions.length} construction transactions, real menu payment, 20 exact wave queues, unchanged other definitions, Warlord timing/cap on three difficulties and wave completion after reinforcement deaths`);
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
