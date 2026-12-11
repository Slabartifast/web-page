// Optional browser integration suite: npm install --no-save playwright, then run this file.
// TD_PLAYWRIGHT_MODULE and TD_CHROME may point to an existing local installation.
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.TD_PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const entry = 'tower_defense_demo_codex.html';
const errors = [], failures = [];
let server, browser;
async function main() {
  server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      let body = await fs.readFile(file);
      if (file === path.join(root, entry)) {
        body = body.toString().replace('      registerButtons();', `
          window.__TD_TEST = { spawnEnemy, get tickEnemy() { return updateEnemyBehavior; },
            // Map selection is hidden from players; retain explicit theme coverage here.
            initTheme: theme => { state.phase = 'mapselect'; state.selectedMapKey = theme; beginRunFromMapSelectPublicV79(); },
            draw: () => draw(), update: dt => update(dt), updateUI: () => updateUI(),
            rebuild: () => CORE_RUNTIME_V6.rebuildRuntimeMap(true),
            open: (...args) => CORE_RUNTIME_V6.isOpenPosition(...args),
            types: ENEMY_TYPES, geometry: window.TowerDefenseNavigationGeometry };
          registerButtons();`);
      }
      res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.png') ? 'image/png' : 'application/octet-stream');
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/${entry}`;
  browser = await chromium.launch({ headless: true, ...(process.env.TD_CHROME ? { executablePath: process.env.TD_CHROME } : {}) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', error => { errors.push(error.message); console.error('Game runtime error:', error.message); });
  page.on('response', response => { if (response.status() >= 400 && !response.url().endsWith('favicon.ico')) errors.push(`${response.status()} ${response.url()}`); });
  await page.addInitScript(() => {
    let seed = 81273;
    Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    window.requestAnimationFrame = cb => { window.__drawFrame = cb; return 1; };
  });
  await page.goto(url);
  await page.waitForFunction(() => !!window.__mountedVillageDefense);
  console.log('page', await page.title(), 'canvas', await page.locator('canvas').count());
  assert.ok(await page.locator('canvas').evaluate(c => c.width > 300 && c.height > 300));
  await page.evaluate(() => window.__TD_TEST.draw());
  const out = process.env.TD_SCREENSHOT_DIR;
  if (out) { await fs.mkdir(out, { recursive: true }); await page.screenshot({ path: path.join(out, 'tower-defense-start.png') }); }
  await page.keyboard.press('Enter');
  const interaction = await page.evaluate(() => ({ phase: window.__mountedVillageDefense.getState().phase }));
  assert.notEqual(interaction.phase, 'start', 'Enter did not leave start screen');
  console.log('keyboard interaction', interaction);
  const smoke = await page.evaluate(() => window.__mountedVillageDefense.dev.runBasicSmokeCheck());
  assert.equal(smoke.ok, true); assert.equal(smoke.phase, 'build');
  console.log('smoke', smoke);
  const results = process.argv.includes('--ui-only') ? [] : await page.evaluate(() => {
    const api = window.__mountedVillageDefense, test = window.__TD_TEST, core = window.__mountedVillageDefenseV6Scope;
    const result = [];
    function run(theme) {
      core.selectedMapKey = theme;
      api.dev.runBasicSmokeCheck();
      test.initTheme(theme);
      const s = api.getState();
      if (s.selectedMapKey !== theme) throw Error('Requested runtime theme was not initialized: ' + theme);
      s.phase = 'wave'; s.player.alive = false; s.base.hp = s.base.maxHp = 1e9;
      s.activeWave = null; s.audio.enabled = false;
      return s;
    }
    // Real generated maps, actual spawn positions, actual raider AI and collision.
    for (const theme of Object.keys(core.mapThemeConfig)) {
      for (let seed = 0; seed < 3; seed++) {
        const s = run(theme);
        for (const spawn of s.map.spawnPoints) {
          s.enemies = [];
          const enemy = test.spawnEnemy('raider', { position: spawn, quiet: true, waveNumber: 1 });
          const before = s.base.hp;
          let steps = 0;
          for (; steps < 9000 && s.base.hp === before; steps++) test.tickEnemy(enemy, 1/30);
          result.push({ scenario: 'generated-map-town-arrival', theme, seed, spawn: [spawn.x, spawn.y], ok: s.base.hp < before,
            seconds: steps/30, position: [enemy.x,enemy.y], status: enemy._pathingNav?.status,
            ...(s.base.hp === before ? {radius:enemy.radius,nav:enemy._pathingNav,open:test.open(enemy.x,enemy.y,enemy.radius,{mode:'unit'}),openPadded:test.open(enemy.x,enemy.y,enemy.radius+1,{mode:'unit'}),lastValid:[enemy._lastValidX,enemy._lastValidY]} : {}) });
        }
      }
    }
    function emptyMap() {
      const s = run('forest');
      s.map.naturalWalls = [];
      s.barriers=[]; s.towers=[]; s.houses=[]; s.stablesBuildings=[];s.archeryRangeBuildings=[];s.university=null;
      s.base.x=400;s.base.y=900;s.base.hp=s.base.maxHp=1e9;
      s.map.base.x=400;s.map.base.y=900;
      test.rebuild();
      return s;
    }
    function wall(c,r,kind='wall',w=1,h=1) { return { id:`test-${c}-${r}`,kind,gridCol:c,gridRow:r,footprintCols:w,footprintRows:h,x:(c+w/2)*40,y:(r+h/2)*40,w:w*40,h:h*40,hp:1,maxHp:1,blockRadius:18,radius:18 }; }
    // Real building destruction must rebuild the map and resume the town attack.
    {
      const s=emptyMap();s.barriers=Array.from({length:45},(_,r)=>wall(25,r));test.rebuild();
      const e=test.spawnEnemy('raider',{position:{x:1700,y:900},quiet:true});const before=s.base.hp;
      for(let i=0;i<6000 && s.base.hp===before;i++) test.tickEnemy(e,1/30);
      result.push({scenario:'sealed-wall-breach-town-attack',ok:s.base.hp<before && s.barriers.length<45,remainingWalls:s.barriers.length,status:e._pathingNav?.status,position:[e.x,e.y]});
    }
    // Same production collision query: friendly gate rules must survive rebuilds.
    {
      const s=emptyMap();s.barriers=[wall(25,22,'gate')];test.rebuild();
      result.push({scenario:'gate-collision',ok:test.open(1020,900,12,{friendly:true,mode:'unit'}) && !test.open(1020,900,12,{mode:'unit'})});
    }
    // Target priorities are exercised through the real behavior wrappers.
    for(const type of ['raider','wolf','brute','splitter','rat']) {
      const s=emptyMap();s.player.alive=true;s.player.x=1600;s.player.y=820;s.player.hp=s.player.maxHp=1e9;s.player.invuln=0;
      const house=wall(38,24,'house',2,2);s.houses=[house];test.rebuild();
      const e=test.spawnEnemy(type,{position:{x:1600,y:900},quiet:true});
      test.tickEnemy(e,1/30);
      const target=e._pathingNav?.target;
      const mode=e.routeKey||'';
      const ok=type==='raider'?mode.includes('raider-base')&&target?.x===s.base.x:
        type==='wolf'?mode.includes('wolf')&&target?.x===s.player.x:
        type==='brute'||type==='splitter'?mode.includes('closest'):mode.includes('rat-random');
      result.push({scenario:'priority-'+type,ok,mode,target});
    }
    // Brutes must be able to reach and attack a multi-tile house footprint.
    {
      const s=emptyMap(),house=wall(35,20,'house',2,3);s.houses=[house];test.rebuild();
      const e=test.spawnEnemy('brute',{position:{x:1800,y:860},quiet:true});
      for(let i=0;i<3000&&house.hp>0;i++) test.tickEnemy(e,1/30);
      result.push({scenario:'house-footprint-attack',ok:house.hp<=0,hp:house.hp,position:[e.x,e.y],status:e._pathingNav?.status});
    }
    {
      const s=emptyMap();s.player.alive=false;s.player.respawnTimer=9999;s.base.cooldown=9999;
      s.barriers=Array.from({length:45},(_,r)=>wall(25,r));test.rebuild();
      const e=test.spawnEnemy('raider',{position:{x:1500,y:900},quiet:true});const before=s.base.hp;
      for(let i=0;i<6000 && s.base.hp===before;i++) test.update(1/30);
      result.push({scenario:'full-update-loop-breach-town-attack',ok:s.base.hp<before,remainingWalls:s.barriers.length,status:e._pathingNav?.status});
    }
    core.selectedMapKey='forest';api.dev.runBasicSmokeCheck();
    const s=api.getState();s.camera.x=s.base.x-500;s.camera.y=s.base.y-350;
    test.draw();test.updateUI();
    return result;
  });
  for (const r of results) { if (!r.ok) failures.push(r); }
  console.log('runtime results', JSON.stringify({ total:results.length, passed:results.length-failures.length, failures:failures.slice(0,12), maxArrivalSeconds:Math.max(...results.filter(r=>r.seconds).map(r=>r.seconds)) }, null, 2));
  if (out) await page.screenshot({path:path.join(out,'tower-defense-build.png')});
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().townOpen),true,'first preview should open the mandatory town review');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().townOpen),false);
  await page.keyboard.press('Space');
  const idleButton = await page.evaluate(() => {
    const s=window.__mountedVillageDefense.getState();
    if(!s.v33IdlePrompt)return null;
    window.__TD_TEST.draw();
    const b=s.v33.ui.idleButtons.cont,c=document.querySelector('canvas'),r=c.getBoundingClientRect();
    return {x:r.x+(b.x+b.w/2)/c.width*r.width,y:r.y+(b.y+b.h/2)/c.height*r.height};
  });
  if(idleButton) await page.mouse.click(idleButton.x,idleButton.y);
  console.log('wave preview state',await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return {phase:s.phase,townOpen:s.townOpen,idle:s.v33IdlePrompt,reviewed:s.townReviewedWave,confirmed:s.v33IdleConfirmedWave,jobs:s.jobs,villagers:s.villagers,buttons:s.v33?.ui?.idleButtons};}));
  if(out) {await page.evaluate(()=>window.__TD_TEST.draw());await page.screenshot({path:path.join(out,'tower-defense-wave-preview.png')});}
  assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().phase),'briefing');
  // The game deliberately guards the first 1100 ms against double-triggered input.
  await page.waitForTimeout(1200);
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().phase),'wave');
  await page.evaluate(()=>{const t=window.__TD_TEST,s=window.__mountedVillageDefense.getState();t.spawnEnemy('raider',{position:{x:s.base.x+340,y:s.base.y-130},quiet:true});for(let i=0;i<100;i++)t.update(1/30);t.draw();t.updateUI();});
  if(out) await page.screenshot({path:path.join(out,'tower-defense-wave.png')});
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.__TD_TEST.draw());
  if(out) await page.screenshot({path:path.join(out,'tower-defense-mobile.png')});
  console.log('console errors', errors);
  assert.deepEqual(errors, []);
  assert.equal(failures.length, 0, `${failures.length} runtime scenarios failed`);
}
main().catch(error => { console.error(error); process.exitCode=1; }).finally(async()=>{ await browser?.close(); await new Promise(resolve=>server?server.close(resolve):resolve()); });
