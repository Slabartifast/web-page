const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'..');let server,browser;
async function main(){
  server=http.createServer(async(req,res)=>{try{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();let body=await fs.readFile(file);
    if(file.endsWith('.html'))body=body.toString().replace('      registerButtons();',`window.__INSIGHTS={draw:()=>draw(),update:dt=>update(dt),tower:dt=>updateTowers(dt),shots:dt=>updateProjectiles(dt),stats:t=>getTowerStats(t),rebuild:()=>CORE_RUNTIME_V6.rebuildRuntimeMap(true),spawn:(type,x,y)=>spawnEnemy(type,{position:{x,y},waveNumber:5,quiet:true}),damage:(e,n)=>damageEnemy(e,n,{source:'test'}),effects:()=>{createFloater('test',900,900,'white');createRing(900,900,'white',1,2,1);createSplat(900,900,'red',10);},preview:key=>{state.phase='build';state.v33ResearchOpen=false;state.townOpen=false;state.v67.tutorialOpen=false;const x=state.base.x+320,y=state.base.y+160,o=CORE_RUNTIME_V6.buildMenuOptionFromKey(key,x,y);state.menu={kind:'build',anchorX:x,anchorY:y,options:[o]};const built=buildRadialMenu(state.menu);pointer.screenX=built.options[0].x;pointer.screenY=built.options[0].y;window.__previewTexts=[];window.__capturePreview=true;draw();window.__capturePreview=false;return window.__previewTexts.join(' ');}};registerButtons();`);
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'image/png');res.end(body);
  }catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const errors=[],out=process.env.TD_SCREENSHOT_DIR;if(out)await fs.mkdir(out,{recursive:true});
  let clicks=0;
  for(const touch of [false,true]){
    const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1440,height:1000},hasTouch:touch,permissions:['clipboard-read','clipboard-write']});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{localStorage.clear();window.requestAnimationFrame=()=>1;window.__insightsClock=5000;Object.defineProperty(performance,'now',{value:()=>window.__insightsClock});Element.prototype.requestFullscreen=()=>Promise.resolve();const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(text,...args){if(window.__capturePreview)window.__previewTexts.push(String(text));return fill.call(this,text,...args);};});
    await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);await page.waitForFunction(()=>window.__INSIGHTS);
    await page.evaluate(()=>{const smoke=window.__mountedVillageDefense.dev.runBasicSmokeCheck();if(!smoke.ok)throw Error(JSON.stringify(smoke));window.__mountedVillageDefenseV65Scope.ensureState();const s=window.__mountedVillageDefense.getState();s.phase='build';s.townOpen=false;s.v67.tutorialOpen=false;s.v67.tutorialClickBlockUntil=0;s.v65.researchLevels={food:0,wood:0,stone:0,repair:0,research:0};s.research={};s.researchResource=1000;s.university={id:'uni',hp:420,maxHp:420,x:1500,y:900,gridCol:37,gridRow:22,footprintCols:2,footprintRows:3};s.v33ResearchOpen=true;s.v65.researchScroll=0;window.__insightsClock+=2000;window.__INSIGHTS.draw();});
    async function card(key){return page.evaluate(key=>{const s=window.__mountedVillageDefense.getState(),l=window.__mountedVillageDefenseV96.layouts.research(),entry=l.cards.find(c=>c.def.key===key);if(!entry)throw Error('Missing research '+key);s.v65.researchScroll=Math.max(0,Math.min(l.maxScroll,(s.v65.researchScroll||0)+entry.rect.y-l.viewport.y));window.__INSIGHTS.draw();const next=window.__mountedVillageDefenseV96.layouts.research().cards.find(c=>c.def.key===key),c=document.querySelector('canvas'),r=c.getBoundingClientRect();return {x:r.x+(next.rect.x+30)/c.width*r.width,y:r.y+(next.rect.y+25)/c.height*r.height};},key);}
    async function press(point){if(touch)await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);}
    for(const key of ['food','wood','stone','repair','research']){
      await page.evaluate(()=>{window.__insightsClock+=2000;});const point=await card(key);await press(point);
      assert.equal(await page.evaluate(k=>window.__mountedVillageDefense.getState().v65.researchLevels[k],key),1,`${key}: a single press bought multiple levels`);
      // Compatibility events and a repeated pointer within the existing guard window.
      await page.evaluate(p=>{window.__insightsClock+=700;const c=document.querySelector('canvas');for(const type of ['pointerdown','pointerup','click'])c.dispatchEvent(type.startsWith('pointer')?new PointerEvent(type,{bubbles:true,isPrimary:true,button:0,clientX:p.x,clientY:p.y}):new MouseEvent(type,{bubbles:true,clientX:p.x,clientY:p.y}));},point);
      assert.equal(await page.evaluate(k=>window.__mountedVillageDefense.getState().v65.researchLevels[k],key),1,'compatibility/repeated events bought an extra level');clicks++;
    }
    // A restored level 2 legitimately reaches MAX with one purchase; receipt records 2 -> 3.
    await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.v65.researchLevels.food=2;window.__mountedVillageDefenseV100.log.restored();window.__insightsClock+=2000;});
    await press(await card('food'));
    const receipt=await page.evaluate(()=>{const l=window.__mountedVillageDefenseV100.log.snapshot();return {restored:l.restoredResearch.levels.food,last:l.events.filter(e=>e.kind==='research'&&e.key==='food').at(-1)};});assert.equal(receipt.restored,2);assert.equal(receipt.last.before,2);assert.equal(receipt.last.after,3);
    // Real menu purchases: prices rise, cap is five, the sixth press cannot spend/grant.
    for(let n=0;n<6;n++){
      await page.evaluate(()=>{window.__insightsClock+=2000;});const before=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return {r:s.researchResource,w:s.wood};});await press(await card('logistics'));
      const after=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return {r:s.researchResource,w:s.wood,level:s.v64.researchRepeat.logistics};});assert.equal(after.level,Math.min(5,n+1));assert.equal(before.r-after.r,n<5?(n+1)*5:0);assert.equal(after.w-before.w,n<5?100:0);
    }
    if(out)await page.screenshot({path:path.join(out,`v100-research-${touch?'touch':'mouse'}.png`)});
    if(!touch){
      const speed=await page.evaluate(()=>{const a=window.__INSIGHTS,s=window.__mountedVillageDefense.getState();s.phase='build';s.v33ResearchOpen=false;s.map.naturalWalls=[];s.map.scenery=[];s.university=null;s.towers=[];s.houses=[];s.barriers=[];s.stablesBuildings=[{id:'stable',hp:360,x:2000,y:1500}];s.gold=10000;s.upgrades.player.speed=0;s.player.vx=s.player.vy=0;a.rebuild();return true;});assert.equal(speed,true);
      await page.keyboard.down('d');const speeds=[];
      for(let level=0;level<=3;level++){
        speeds.push(await page.evaluate(level=>{const s=window.__mountedVillageDefense.getState(),a=window.__INSIGHTS;if(level)window.__mountedVillageDefense.attemptPlayerUpgrade('speed');for(let i=0;i<180;i++){s.player.x=700;s.player.y=700;a.update(1/60);}return {level:s.upgrades.player.speed,actual:Math.hypot(s.player.vx,s.player.vy),max:s.player.maxSpeed};},level));
      }await page.keyboard.up('d');assert.deepEqual(speeds.map(s=>s.level),[0,1,2,3]);for(let n=0;n<4;n++){assert.equal(speeds[n].max,152+n*118);assert.ok(Math.abs(speeds[n].actual-speeds[n].max)<1,'training is overridden or drag-limited');}
      // Projectiles preserve per-tower attribution and exclude overkill from damage totals.
      const hit=await page.evaluate(()=>{const api=window.__mountedVillageDefense;localStorage.clear();api.dev.runBasicSmokeCheck();const s=api.getState(),a=window.__INSIGHTS;s.v67.tutorialOpen=false;s.phase='wave';s.activeWave={waveNumber:5,queue:[]};s.map.naturalWalls=[];s.map.scenery=[];s.base.x=600;s.base.y=900;s.player.alive=false;s.towers=[{id:123,type:'archer',x:900,y:900,radius:19,hp:300,maxHp:300,upgrades:{damage:0,range:0,rate:0},cooldown:0}];s.enemies=[];s.projectiles=[];s.research={towerLanterns:true};a.rebuild();const e=a.spawn('raider',1000,900);e.hp=e.maxHp=5;a.tower(.1);a.shots(.25);const log=window.__mountedVillageDefenseV100.log.snapshot();return {actor:log.actors['tower#123'],total:log.damage};});assert.equal(hit.actor.damage,5);assert.equal(hit.total,5);
      const combatLog=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState(),a=window.__INSIGHTS;s.phase='wave';s.activeWave={waveNumber:5,queue:[]};s.enemies=[];s.towers=[];s.player.alive=false;s.player.respawnTimer=9999;s.base.hp=s.base.maxHp=1e9;const boss=a.spawn('warlord',s.base.x+500,s.base.y+300);for(let i=0;i<780;i++)a.update(1/60);a.damage(boss,boss.hp+999);const d=window.__mountedVillageDefenseV100.log.snapshot();return {reinforcements:d.reinforcements,boss:d.bosses.at(-1)};});
      assert.equal(combatLog.reinforcements.count,3);assert.ok(combatLog.reinforcements.hp>100);assert.ok(Math.abs(combatLog.boss.lifetime-13)<.1);
      for(const key of ['archer','ballista','sniper','bombard']){
        const preview=await page.evaluate(key=>({text:window.__INSIGHTS.preview(key),description:window.TowerDefenseContent.TOWER_TYPES[key].description}),key);
        assert.ok(preview.text.includes(preview.description),`strength description not visible: ${key}`);assert.ok(preview.text.includes('Footprint'));
      }
      // Cosmetic caps never alter HP/units and remain bounded in large battles.
      const fx=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState(),hp=s.base.hp;for(let i=0;i<600;i++)window.__INSIGHTS.effects();return [s.floaters.length,s.rings.length,s.splats.length,s.base.hp===hp];});assert.deepEqual(fx,[160,120,100,true]);
    }
    await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='defeat';s.v33ResearchOpen=false;window.__INSIGHTS.draw();});
    await page.getByRole('button',{name:'Open run log',exact:true}).click();await page.getByRole('button',{name:'Copy log',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#td-run-log [role=status]').textContent==='Copied.',null,{polling:50});
    const copied=await page.evaluate(()=>navigator.clipboard.readText());assert.ok(copied.includes('FULL DATA'));assert.ok(copied.includes('"version": "100"'));
    if(out)await page.screenshot({path:path.join(out,`v100-run-log-${touch?'touch':'mouse'}.png`)});
    await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('denied'))}});document.execCommand=()=>false;});await page.getByRole('button',{name:'Copy log',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#td-run-log [role=status]').textContent.includes('Text selected'),null,{polling:50});
    await page.getByRole('button',{name:'Close log',exact:true}).click();assert.equal(await page.locator('#td-run-log').evaluate(d=>d.open),false);await context.close();
  }
  assert.deepEqual(errors,[]);console.log(`PASS run insights: ${clicks} single-level mouse/touch purchases, compatibility guards, restored crop 2→3, five rising logistics prices/cap, real speed levels, tower attribution/overkill, effect caps and copy/fallback on mouse/touch`);
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
