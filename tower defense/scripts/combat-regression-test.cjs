// Frozen v91 behavior traces protect the rules while combat moves out of the HTML.
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.TD_PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const fixturePath = path.join(__dirname, 'combat-v91-fixtures.json');
let browser, server;
async function main() {
  server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
      let body = await fs.readFile(file);
      if (file.endsWith('tower_defense_demo_codex.html')) {
        if (process.env.TD_BASELINE_HTML) body = await fs.readFile(process.env.TD_BASELINE_HTML);
        body = (process.env.TD_BASELINE_HTML?body.toString():require('./frozen-gameplay-setup.cjs')(body.toString())).replace('      registerButtons();', `
          window.__TD_COMBAT_TEST = {
            spawn: (...a) => spawnEnemy(...a), tick: (...a) => updateEnemyBehavior(...a),
            projectiles: dt => updateProjectiles(dt), towers: dt => updateTowers(dt),
            damageEnemy: (...a) => damageEnemy(...a), damagePlayer: a => damagePlayer(a),
            damageBase: a => damageBase(a), fire: a => fireProjectile(a),
            rebuild: () => CORE_RUNTIME_V6.rebuildRuntimeMap(true), types: ENEMY_TYPES,
            setTheme: key => { CORE_RUNTIME_V6.selectedMapKey = key; }
          };
          registerButtons();`);
      }
      // Explicit v103 geometry exception: replay the historical centre-distance university
      // branch only in this frozen v91 harness. The six shipping edge-distance attackers
      // are exercised through the real main loop in v103-regression-test.cjs.
      if(!process.env.TD_BASELINE_HTML&&file.endsWith('tower-defense-enemy-combat.js'))body=body.toString().replace(
        /const u = university.ref, reach = \(enemy.radius \|\| 12\) \+ 2;[\s\S]*?(?=        } else if \(enemy.attackCooldown <= 0\))/,
        `const u = university.ref, attackRadius = (enemy.radius || 12) + 54;
        enemy.attackCooldown = Math.max(0, (enemy.attackCooldown || 0) - dt);
        if (university.dist > attackRadius + 2) {
          const dir = normalize(u.x - enemy.x, u.y - enemy.y);
          enemy.facing = Math.atan2(dir.y, dir.x);
          moveByDirection(enemy, dir, dt, enemy.type === 'brute' ? 0.95 : 1);
`);
      res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript' : 'text/css');
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await chromium.launch({headless:true,...(process.env.TD_CHROME ? {executablePath:process.env.TD_CHROME} : {})});
  const page = await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    let seed=81723;
    window.__seedCombat = value => {seed=value;};
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    window.__combatTime=5000;
    Object.defineProperty(performance,'now',{value:()=>window.__combatTime});
    Date.now=()=>1700000000000+window.__combatTime;
    window.requestAnimationFrame=()=>1;
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);
  await page.waitForFunction(()=>window.__TD_COMBAT_TEST);
  // User-approved v99 Warlord tuning has its own shipping-rules tests.
  // Retain v91 Warlord settings here to detect changes to all other combat rules.
  if(!process.env.TD_BASELINE_HTML)await page.evaluate(()=>{
    window.TowerDefenseBalance.hpVariation=(_boss,draw)=>draw; // v104 fixed boss HP has independent shipping tests.
    const type=window.__TD_COMBAT_TEST.types.warlord;
    Object.assign(type,{hp:940,summonCooldown:6.5});delete type.initialSummonCooldown;
  });
  const actual=await page.evaluate(()=>{
    const api=window.__mountedVillageDefense,t=window.__TD_COMBAT_TEST,result={};
    function reset(seed=17){
      window.__seedCombat(seed);window.__combatTime=5000;t.setTheme('forest');api.dev.runBasicSmokeCheck();
      const s=api.getState();s.phase='wave';s.activeWave=null;s.audio.enabled=false;
      s.map.naturalWalls=[];s.map.base.x=s.base.x=600;s.map.base.y=s.base.y=900;
      s.base.hp=s.base.maxHp=100000;s.player.x=1200;s.player.y=800;s.player.alive=true;
      s.player.hp=s.player.maxHp=10000;s.player.invuln=0;
      s.barriers=[];s.towers=[];s.houses=[];s.torches=[];s.stablesBuildings=[];s.archeryRangeBuildings=[];s.university=null;
      s.heroAbilities={slow:{active:0,cooldown:0},rally:{active:0,cooldown:0}};
      s.enemies=[];s.projectiles=[];s.logs=[];s.floaters=[];t.rebuild();return s;
    }
    function building(kind,c,r,w=1,h=1){return {id:`${kind}-${c}-${r}`,kind,gridCol:c,gridRow:r,footprintCols:w,footprintRows:h,x:(c+w/2)*40,y:(r+h/2)*40,w:w*40,h:h*40,radius:18,blockRadius:18,hp:10000,maxHp:10000};}
    const round = value => Number.isFinite(value) ? Math.round(value*1e6)/1e6 : value;
    const pick=(item,keys)=>Object.fromEntries(keys.filter(k=>item[k]!==undefined).map(k=>[k,typeof item[k]==='number'?round(item[k]):item[k]]));
    function snapshot(s){return {
      phase:s.phase,base:pick(s.base,['hp','maxHp']),player:pick(s.player,['x','y','hp','alive','invuln','respawnTimer']),
      buildings:[...s.barriers,...s.towers,...s.houses,...s.torches,...s.stablesBuildings,...s.archeryRangeBuildings,...(s.university?[s.university]:[])].map(b=>pick(b,['id','hp','maxHp','cooldown','flash','lastTargetKind'])),
      enemies:s.enemies.map(e=>({...pick(e,['type','x','y','hp','attackCooldown','facing','telegraph','summonCooldown','summonCycles','hunterLeapCooldown','_v85TargetUntil']),target:e._v85Target?{kind:e._v85Target.kind,ref:e._v85Target.ref?.id}:null,mode:e.routeKey?.split(':').slice(4,5)[0]||null})),
      shots:s.projectiles.map(p=>pick(p,['x','y','vx','vy','life','damage','radius','kind','source','targetKind','canHitPlayer','canHitBase','arcingStructureShot','impactX','impactY','pierce'])),
      logs:s.logs.map(e=>e.text),floaters:s.floaters?.map(f=>f.text)
    };}
    for(const type of Object.keys(t.types))for(const scenario of ['distant','touch-player','touch-base','dead-player','structures','torch','university','blocked-sight','slow','summon-cap']){
      const s=reset();
      let position={x:1400,y:900};
      if(scenario==='touch-player')position={x:1225,y:800};
      if(scenario==='touch-base')position={x:690,y:900};
      if(scenario==='dead-player')s.player.alive=false;
      if(scenario==='structures'){
        s.houses=[building('house',31,23,2,2)];s.barriers=[building('wall',32,19)];
        s.stablesBuildings=[building('stables',30,18,3,2)];
      }
      if(scenario==='torch'){s.torches=[building('torch',34,22)];s.torches[0].x=position.x+25;s.torches[0].y=position.y;}
      if(scenario==='university'){s.university=building('university',36,22,2,3);s.university.x=position.x+80;s.university.y=position.y;}
      if(scenario==='blocked-sight')s.barriers=Array.from({length:12},(_,i)=>building('wall',32,i+14));
      if(scenario==='slow'){s.player.x=1390;s.player.y=850;s.heroAbilities.slow.active=10;}
      t.rebuild();
      const e=t.spawn(type,{position,waveNumber:1,quiet:true});
      if(scenario==='summon-cap'){e.summonCooldown=0;e.summonCycles=15;}
      e.attackCooldown=0;
      const traces=[];
      for(let i=0;i<48;i++){
        window.__combatTime+=100;
        t.tick(e,0.1);
        if([0,7,23,47].includes(i))traces.push(snapshot(s));
      }
      result[`${type}/${scenario}`]=traces;
    }
    for(const towerType of ['archer','ballista','sniper','bombard'])for(const priority of ['closest','strongest','boss','lowest']){
      const s=reset();const tower={...building('tower',25,22),type:towerType,priority,upgrades:{damage:0,range:0,rate:0},cooldown:0};
      s.towers=[tower];
      for(const [type,x,hp] of [['raider',1060,12],['brute',1100,200],['wolf',1080,3]]){
        const e=t.spawn(type,{position:{x,y:900},quiet:true});e.hp=hp;e.maxHp=hp;
      }
      t.towers(0.1);result[towerType==='archer'?`tower/${priority}`:`tower/${towerType}/${priority}`]=snapshot(s);
    }
    for(const scenario of ['player-hit','player-invulnerable','player-death','base-defeat','enemy-knockback','splitter-death','friendly-projectile','enemy-projectile']){
      const s=reset();
      if(scenario==='player-hit')t.damagePlayer(19);
      if(scenario==='player-invulnerable'){s.player.invuln=1;t.damagePlayer(19);}
      if(scenario==='player-death'){s.player.hp=1;t.damagePlayer(100);}
      if(scenario==='base-defeat'){s.base.hp=1;t.damageBase(100);}
      if(scenario==='enemy-knockback'||scenario==='splitter-death'){
        const e=t.spawn(scenario==='splitter-death'?'splitter':'raider',{position:{x:1000,y:900},quiet:true});
        t.damageEnemy(e,scenario==='splitter-death'?100000:5,{source:'player',knockback:10,fromX:980,fromY:900});
      }
      if(scenario==='friendly-projectile'){
        t.spawn('raider',{position:{x:1000,y:900},quiet:true});
        t.fire({x:950,y:900,targetX:1000,targetY:900,speed:500,damage:5,radius:4,life:2,kind:'arrow',team:'friendly',source:'player'});t.projectiles(0.1);
      }
      if(scenario==='enemy-projectile'){
        t.fire({x:1150,y:800,targetX:1200,targetY:800,speed:500,damage:5,radius:4,life:2,kind:'enemyArrow',team:'enemy',canHitPlayer:true,source:'hunter'});t.projectiles(0.1);
      }
      result[scenario]=snapshot(s);
    }
    for(const scenario of ['friendly-splash','friendly-pierce','enemy-barrier','enemy-tower','enemy-base','artillery-impact']){
      const s=reset();
      if(scenario.startsWith('friendly-')){
        for(const [x,y] of [[1000,900],[1020,920],[1100,900]])t.spawn('raider',{position:{x,y},quiet:true});
        t.fire({x:950,y:900,targetX:1100,targetY:900,speed:500,damage:5,radius:6,life:2,team:'friendly',source:'tower:ballista',kind:scenario==='friendly-splash'?'boulder':'bolt',splashRadius:scenario==='friendly-splash'?60:0,pierce:scenario==='friendly-pierce'?2:0,knockback:4,blockedByWalls:false});
      }else if(scenario==='enemy-base'){
        t.fire({x:450,y:900,targetX:600,targetY:900,speed:500,damage:5,radius:4,life:2,kind:'enemyArrow',team:'enemy',source:'hunter',canHitBase:true,blockedByWalls:false});
      }else if(scenario==='artillery-impact'){
        s.houses=[building('house',30,20,2,2)];s.torches=[building('torch',31,21)];s.stablesBuildings=[building('stables',32,20,3,2)];s.barriers=[building('wall',30,21)];s.towers=[{...building('tower',30,20),type:'archer'}];s.university=building('university',31,20,2,3);s.base.x=1200;s.base.y=900;t.rebuild();
        t.fire({x:1000,y:840,targetX:1240,targetY:840,impactX:1240,impactY:840,speed:500,damage:40,radius:8,life:2,kind:'boulder',team:'enemy',source:'trebuchet',canHitBase:true,blockedByWalls:false,arcingStructureShot:true,impactRadius:66,structureSplashRadius:80});
      }else{
        const item=building(scenario==='enemy-barrier'?'wall':'tower',24,22);if(scenario==='enemy-barrier')s.barriers=[item];else s.towers=[{...item,type:'archer'}];t.rebuild();
        t.fire({x:920,y:900,targetX:980,targetY:900,speed:600,damage:5,radius:4,life:2,kind:'enemyArrow',team:'enemy',source:'hunter',blockedByWalls:false});
      }
      const traces=[];for(let i=0;i<8;i++){t.projectiles(0.1);if([0,3,7].includes(i))traces.push(snapshot(s));}result[scenario]=traces;
    }
    return result;
  });
  assert.deepEqual(errors,[],'Game runtime errors');
  if(process.argv.includes('--record')){
    assert.ok(process.env.TD_BASELINE_HTML,'Recording requires the unchanged baseline HTML');
    try{
      const previous=JSON.parse(await fs.readFile(fixturePath,'utf8')),normalized=JSON.parse(JSON.stringify(actual));
      for(const key of Object.keys(previous))assert.deepEqual(normalized[key],previous[key],`Existing reference changed: ${key}`);
    }catch(error){if(error.code!=='ENOENT')throw error;}
    await fs.writeFile(fixturePath,JSON.stringify(actual));
    console.log(`Recorded ${Object.keys(actual).length} baseline combat scenarios.`);
  }else{
    const expected=JSON.parse(await fs.readFile(fixturePath,'utf8'));
    const comparable=JSON.parse(JSON.stringify(actual));
    const differences=[];
    for(const key of new Set([...Object.keys(expected),...Object.keys(actual)])){
      try{assert.deepEqual(comparable[key],expected[key]);}catch(error){differences.push(key);if(differences.length<=3)console.error(key,error.message.slice(0,5000));}
    }
    assert.deepEqual(differences,[],'Combat behavior changed from v91');
    console.log(`PASS: ${Object.keys(actual).length} legacy combat scenarios match v91 settings; shipping v99 Warlord rules verified separately.`);
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(resolve=>server?server.close(resolve):resolve());});
