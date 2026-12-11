// Browser plugin not available; use the established local Playwright/Chrome setup.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');let server,browser;
async function main(){
  server=http.createServer(async(req,res)=>{try{
    const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    let body=await fs.readFile(file);
    if(file.endsWith('.html'))body=body.toString().replace('      registerButtons();',`window.__RELIABILITY={
      draw:()=>draw(),update:dt=>update(dt),shots:dt=>updateProjectiles(dt),
      rebuild:()=>CORE_RUNTIME_V6.rebuildRuntimeMap(true),
      spawn:(type,x,y)=>spawnEnemy(type,{position:{x,y},waveNumber:12,quiet:true}),
      support:dt=>CORE_RUNTIME_V6.updateSupportUnits(dt),
      guards:()=>SUPPORT_AI_DEPS.patrolNodes(),
      world:(x,y)=>worldToScreen(x,y),zoom:value=>viewControls.setZoom(value),menu:()=>window.__mountedVillageDefenseV88.menuButton,
      banner:()=>window.__mountedVillageDefenseV33Scope.drawTopBanner(),
      setup:()=>{window.__mountedVillageDefense.dev.runBasicSmokeCheck();window.__mountedVillageDefenseV65Scope.ensureState();
        state.phase='wave';state.townOpen=false;state.v33ResearchOpen=false;state.v33IdlePrompt=false;
        state.v67.tutorialOpen=false;state.v67.tutorialClickBlockUntil=0;state.v88.menuOpen=false;
        state.map.naturalWalls=[];state.map.scenery=[];state.towers=[];state.houses=[];state.barriers=[];
        state.university=null;state.stablesBuildings=[];state.archeryRangeBuildings=[];state.torches=[];state.camps=[];
        state.enemies=[];state.projectiles=[];state.supportUnits=[];state.research={};state.logs=[];
        state.base.x=1200;state.base.y=900;state.base.hp=state.base.maxHp=1e9;
        state.player.x=1400;state.player.y=900;state.player.vx=state.player.vy=0;
        state.activeWave={waveNumber:12,queue:[{delay:999,type:'raider'}],elapsed:0};
        CORE_RUNTIME_V6.rebuildRuntimeMap(true);}
    };registerButtons();`);
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'image/png');res.end(body);
  }catch{res.writeHead(404).end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const errors=[],out=process.env.TD_SCREENSHOT_DIR;if(out)await fs.mkdir(out,{recursive:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.clear();window.requestAnimationFrame=()=>1;window.__trace=[];
    const proto=CanvasRenderingContext2D.prototype,fill=proto.fillText,image=proto.drawImage;
    proto.fillText=function(t,x,y,...args){if(window.__capture){const m=this.getTransform();window.__trace.push({kind:'text',text:String(t),x:m.a*x+m.e,y:m.d*y+m.f,w:this.measureText(String(t)).width*m.a,color:this.fillStyle});}return fill.call(this,t,x,y,...args);};
    proto.drawImage=function(...args){if(window.__capture&&args[0]?.tagName==='CANVAS')window.__trace.push({kind:'layer'});return image.apply(this,args);};
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);
  await page.waitForFunction(()=>window.__RELIABILITY,null,{polling:50});
  assert.match(await page.title(),/Village|Defense|defense/);
  // Run reset: dirty every gameplay category, save old-format progression, restart and reload.
  const reset=await page.evaluate(()=>{
    const api=window.__mountedVillageDefense,log=window.__mountedVillageDefenseV100.log;
    function snapshot(){const s=api.getState();window.__mountedVillageDefenseV65Scope.ensureState();return JSON.parse(JSON.stringify({
      gold:s.gold,wood:s.wood,stone:s.stone,food:s.food,villagers:s.villagers,jobs:s.jobs,research:s.research,
      levels:s.v65.researchLevels,repeat:s.v64.researchRepeat,upgrades:s.upgrades,damageCurrent:s.v65.damageCurrent,damageLast:s.v65.damageLast,
      units:s.supportUnits,towers:s.towers,houses:s.houses,enemies:s.enemies,shots:s.projectiles,nextWave:s.nextWave,researchResource:s.researchResource
    }));}
    api.resetGame();const baseline=snapshot(),s=api.getState();
    for(const k of Object.keys(s.research))s.research[k]=true;
    s.research.cartography=s.research.damageReport=s.research.towerLanterns=true;
    for(const k of Object.keys(s.v65.researchLevels))s.v65.researchLevels[k]=3;
    s.v64.researchRepeat.logistics=5;s.villagers=80;s.gold=9999;s.researchResource=700;s.nextWave=14;
    s.upgrades.player.speed=3;s.upgrades.village.walls=5;s.v65.damageCurrent={knight:999};s.v65.damageLast={knight:888};
    s.supportUnits=[{id:'old',type:'archer',x:1200,y:900}];log.event('old-run-marker');
    window.__mountedVillageDefenseV88.saveProgress();api.resetGame();const after=snapshot();
    return {baseline,after,hasOldEvent:!!log.snapshot()?.events.some(e=>e.kind==='old-run-marker')};
  });assert.deepEqual(reset.after,reset.baseline,'gameplay leaked across restart');assert.equal(reset.hasOldEvent,false);
  await page.reload();await page.waitForFunction(()=>window.__RELIABILITY,null,{polling:50});
  const reloaded=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();window.__mountedVillageDefenseV65Scope.ensureState();return {unlocks:Object.values(s.research).some(Boolean),levels:Object.values(s.v65.researchLevels).some(Number),wave:s.nextWave,units:s.supportUnits.length};});
  assert.deepEqual(reloaded,{unlocks:false,levels:false,wave:0,units:0});
  // Actual local binding, actual projectiles/damage: both units detour around live buildings.
  const soldiers=await page.evaluate(()=>{
    const api=window.__RELIABILITY;api.setup();const s=window.__mountedVillageDefense.getState();
    const results=[];
    for(const type of ['archer','swordsman']){
      s.houses=[{id:'blocking-house',kind:'house',x:1320,y:900,gridCol:32,gridRow:21,footprintCols:2,footprintRows:3,hp:1000,maxHp:1000}];
      s.supportUnits=[{id:type,type,x:1240,y:900,radius:type==='archer'?10:12,cooldown:0,vx:0,vy:0}];
      s.enemies=[];s.projectiles=[];api.rebuild();const enemy=api.spawn('raider',1430,900);enemy.hp=enemy.maxHp=10000;
      let maxY=0,maxStep=0;const unit=s.supportUnits[0];
      for(let i=0;i<600;i++){const x=unit.x,y=unit.y;api.support(1/60);api.shots(1/60);maxY=Math.max(maxY,Math.abs(unit.y-900));maxStep=Math.max(maxStep,Math.hypot(unit.x-x,unit.y-y));}
      results.push({type,damage:10000-enemy.hp,maxY,maxStep,x:unit.x,route:unit._pathingNav?.status});
    }
    return results;
  });for(const r of soldiers){assert.ok(r.damage>0,`${r.type} never attacked: ${JSON.stringify(r)}`);assert.ok(r.maxY>50,`${r.type} did not detour`);assert.ok(r.maxStep<=286/60+.1,`${r.type} teleported`);}
  // Exercise the full update path too: no second guard update can clear routes/cooldown.
  const dispatch=await page.evaluate(()=>{const t=window.__RELIABILITY;t.setup();const s=window.__mountedVillageDefense.getState();s.player.alive=false;s.player.respawnTimer=9999;s.supportUnits=[{id:'guard-dispatch',type:'swordsman',x:1330,y:900,radius:12,cooldown:0,vx:0,vy:0}];const e=t.spawn('raider',1440,900);e.hp=e.maxHp=10000;e.speed=0;for(let i=0;i<180;i++)t.update(1/60);return {damage:10000-e.hp,actor:window.__mountedVillageDefenseV100.log.snapshot().actors['unit#guard-dispatch']};});assert.ok(dispatch.damage>0);assert.ok(dispatch.actor.damage>0);
  // Real steering input: reverse and stop at maximum training; no diagonal speed gain.
  await page.evaluate(()=>{window.__RELIABILITY.setup();const s=window.__mountedVillageDefense.getState();s.phase='build';s.upgrades.player.speed=3;});
  await page.keyboard.down('d');await page.evaluate(()=>{for(let i=0;i<120;i++)window.__RELIABILITY.update(1/60);});await page.keyboard.up('d');await page.keyboard.down('a');
  const reverse=await page.evaluate(()=>{for(let i=0;i<9;i++)window.__RELIABILITY.update(1/60);return window.__mountedVillageDefense.getState().player.vx;});assert.ok(reverse<-400,'high-speed reversal is sluggish');
  await page.keyboard.up('a');const stopped=await page.evaluate(()=>{for(let i=0;i<12;i++)window.__RELIABILITY.update(1/60);return Math.hypot(window.__mountedVillageDefense.getState().player.vx,window.__mountedVillageDefense.getState().player.vy);});assert.ok(stopped<5,'knight drifts after release');
  // Preview geometry and one owner: all cards and buttons remain inside for 20 waves.
  const previews=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState(),view=window.__mountedVillageDefenseV101.waveScreen,result=[];s.phase='briefing';for(let n=0;n<20;n++){s.nextWave=s.briefingWave=n;const l=view.layout();result.push(l);window.__RELIABILITY.draw();}return result;});
  for(const l of previews){assert.ok(l.y>=72&&l.y+l.h<=480);for(const c of [...l.cards,l.back,l.begin])assert.ok(c.x>=l.x&&c.x+c.w<=l.x+l.w+.01&&c.y>=l.y&&c.y+c.h<=l.y+l.h+.01);for(const c of l.cards)assert.ok(c.y+c.h<l.back.y);}
  // The Run log DOM button is inside the upper-right corner of the actual summary.
  await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='summary';s.raidSummary={wave:1};window.__RELIABILITY.draw();});
  const report=await page.getByRole('button',{name:'Open run log',exact:true}).boundingBox(),canvas=await page.locator('canvas').boundingBox();
  const panel=await page.evaluate(()=>window.__mountedVillageDefenseV101.waveScreen.summary());
  assert.ok(report.x>=canvas.x+(panel.x+panel.w-120)/1120*canvas.width&&report.y<canvas.y+(panel.y+60)/480*canvas.height);
  if(out)await page.screenshot({path:path.join(out,'v101-summary-desktop.png')});
  // Pixel proof of a real hole in the night mask, plus battle log after that mask.
  const lights=await page.evaluate(()=>{
    const t=window.__RELIABILITY;t.setup();const s=window.__mountedVillageDefense.getState();s.player.alive=false;s.camera.x=950;s.camera.y=660;
    s.towers=[{id:'light-test',type:'archer',x:1800,y:900,radius:19,hp:300,maxHp:300,upgrades:{damage:0,range:0,rate:0},cooldown:999}];
    s.logs=[{text:'Readable battle log',color:'#ffffff'}];t.rebuild();const c=document.querySelector('canvas'),ctx=c.getContext('2d'),result=[];
    for(const zoom of [.5,1,1.6]){t.zoom(zoom);s.camera.x=1800-560/zoom;s.camera.y=900-240/zoom;
      const p=t.world(1850,920);s.research.towerLanterns=false;t.draw();const before=Array.from(ctx.getImageData(Math.round(p.x),Math.round(p.y),1,1).data);
      s.research.towerLanterns=true;window.__trace=[];window.__capture=true;t.draw();window.__capture=false;const after=Array.from(ctx.getImageData(Math.round(p.x),Math.round(p.y),1,1).data),trace=window.__trace;
      result.push({zoom,before,after,mask:trace.findIndex(e=>e.kind==='layer'),log:trace.findIndex(e=>e.text==='Battle log'),count:trace.filter(e=>e.text==='Battle log').length});
    }return result;
  });for(const r of lights){assert.ok(r.after[0]+r.after[1]+r.after[2]>r.before[0]+r.before[1]+r.before[2]+20,'tower research did not reveal terrain');assert.ok(r.log>r.mask&&r.mask>=0,'night mask covers battle log');assert.equal(r.count,1);}
  // Measured text positions: four/five-digit fields cannot overlap the next icon.
  const banner=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='build';s.nextWave=99;s.gold=12345;s.wood=23456;s.stone=34567;s.food=45678;s.researchResource=56789;window.__trace=[];window.__capture=true;window.__RELIABILITY.banner();window.__capture=false;return {texts:window.__trace.filter(e=>e.kind==='text'),menu:window.__RELIABILITY.menu()};});
  const fields=banner.texts.filter(t=>['12345','23456','34567','45678','56789'].includes(t.text));assert.equal(fields.length,5);
  for(let i=1;i<fields.length;i++)assert.ok(fields[i-1].x+fields[i-1].w+32<fields[i].x,'resource number reaches next icon');
  const wave=banner.texts.find(t=>t.text==='Next wave 100');assert.ok(banner.menu.x+banner.menu.w<wave.x-wave.w,'menu covers wave number');
  if(out){await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='wave';window.__RELIABILITY.draw();});await page.screenshot({path:path.join(out,'v101-night-desktop.png')});}
  await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='briefing';s.nextWave=s.briefingWave=11;window.__RELIABILITY.draw();});
  if(out)await page.screenshot({path:path.join(out,'v101-preview-mobile.png')});
  const back=await page.evaluate(()=>{const r=window.__mountedVillageDefenseV101.waveScreen.layout().back,c=document.querySelector('canvas'),b=c.getBoundingClientRect();return {x:b.x+(r.x+r.w/2)/c.width*b.width,y:b.y+(r.y+r.h/2)/c.height*b.height};});
  await page.mouse.click(back.x,back.y);assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().phase),'build');
  assert.deepEqual(errors,[]);console.log('PASS reliability: fresh restart/reload, both soldier attacks/detours, full guard dispatch, real reversal/braking, 20 preview layouts, summary log, night illumination/HUD and adaptive resource spacing');
  await context.close();
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
