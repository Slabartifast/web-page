// Frozen v92 traces protect construction, resource transactions, input and saves.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),referenceRoot=process.env.TD_SYSTEMS_REFERENCE_ROOT;
const fixture=path.join(__dirname,'systems-v92-fixtures.json');let browser,server;
async function main(){
  const recording=process.argv.includes('--record');
  if(recording&&!referenceRoot)throw Error('Recording requires the unchanged v92 reference directory.');
  const servedRoot=recording?path.resolve(referenceRoot):root;
  server=http.createServer(async(req,res)=>{try{
    const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(servedRoot,'.'+name);if(!file.startsWith(servedRoot+path.sep))return res.writeHead(403).end();
    let body=await fs.readFile(file);
    if(file.endsWith('.html'))body=(recording?body.toString():require('./frozen-gameplay-setup.cjs')(body.toString()))
      .replace('      registerButtons();',`window.__TD_SYSTEMS_TEST={
        menu:(x,y,layer)=>makeBuildMenu(x,y,layer),player:()=>makePlayerMenu(),village:()=>makeVillageMenu(),
        tower:t=>makeTowerMenu(t),select:o=>handleMenuSelection(o),rebuild:()=>CORE_RUNTIME_V6.rebuildRuntimeMap(true),
        build:(key,x,y)=>{const o=CORE_RUNTIME_V6.buildMenuOptionFromKey(key,x,y);state.menu={kind:'build',anchorX:x,anchorY:y,buildLayer:'support',options:[o]};handleMenuSelection(o);},
        context:(x,y)=>openMenuForContext(x,y),keys:()=>[...keys].sort(),draw:()=>draw()};registerButtons();`)
      .replace('        window.__mountedVillageDefenseV88 = {',`window.__TD_PROGRESS_TEST={load:()=>loadStoredProgressV88(),save:()=>saveProgressV88(),apply:(...a)=>applyProgressV88(...a),clear:()=>clearProgressV88(),serialize:()=>serializeProgressV88()};
        window.__mountedVillageDefenseV88 = {`);
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'text/css');res.end(body);
  }catch{res.writeHead(404).end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  await page.addInitScript(()=>{
    let seed=17;window.__systemsSeed=v=>{seed=v;};
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    window.__systemsClock=5000;Object.defineProperty(performance,'now',{value:()=>window.__systemsClock});
    Date.now=()=>1700000000000+window.__systemsClock;window.requestAnimationFrame=()=>1;
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);
  assert.deepEqual(errors,[],'startup errors');
  const readiness=await page.evaluate(()=>({systems:!!window.__TD_SYSTEMS_TEST,progress:!!window.__TD_PROGRESS_TEST,game:!!window.__mountedVillageDefense,error:document.querySelector('#codexStartupError')?.textContent}));
  assert.equal(readiness.systems&&readiness.progress,true,JSON.stringify(readiness));
  const actual=await page.evaluate(()=>{
    const api=window.__mountedVillageDefense,t=window.__TD_SYSTEMS_TEST,p=window.__TD_PROGRESS_TEST,out={};
    function reset(){
      localStorage.clear();window.__systemsSeed(17);window.__systemsClock+=2000;api.dev.runBasicSmokeCheck();
      const s=api.getState();s.audio.enabled=false;s.map.naturalWalls=[];s.base.x=s.map.base.x=600;s.base.y=s.map.base.y=900;
      s.player.x=600;s.player.y=800;s.towers=[];s.barriers=[];s.houses=[];s.torches=[];s.stablesBuildings=[];s.archeryRangeBuildings=[];s.university=null;
      s.logs=[];s.gold=10000;s.wood=10000;s.stone=10000;s.food=10000;s.researchResource=10000;s.menu=null;s.townOpen=false;s.v33ResearchOpen=false;
      s.v88.menuOpen=false;s.research={};s.v65=s.v65||{};s.v65.researchLevels={};t.rebuild();return s;
    }
    function snapshot(s){return {gold:s.gold,wood:s.wood,stone:s.stone,food:s.food,researchResource:s.researchResource,
      phase:s.phase,townOpen:s.townOpen,researchOpen:s.v33ResearchOpen,menuOpen:s.v88.menuOpen,
      buildings:[...s.towers,...s.barriers,...s.houses,...s.torches,...s.stablesBuildings,...s.archeryRangeBuildings,...(s.university?[s.university]:[])].map(b=>Object.fromEntries(['type','kind','gridCol','gridRow','hp','maxHp','footprintCols','footprintRows','reinforceLevel','priority'].filter(k=>b[k]!==undefined).map(k=>[k,b[k]]))),
      research:s.research,researchLevels:s.v65.researchLevels,logs:s.logs.map(e=>e.text),keys:t.keys(),upgrades:s.upgrades};}
    function cleanMenu(menu){return menu&&{kind:menu.kind,title:menu.title,subtitle:menu.subtitle,buildLayer:menu.buildLayer,options:menu.options};}
    for(const wealth of ['rich','poor','researched'])for(const layer of [null,'towers','support']){
      const s=reset();if(wealth==='poor')s.gold=s.wood=s.stone=s.food=s.researchResource=0;
      if(wealth==='researched')for(const key of ['basic','rapid','bombard','sniper','towerRapid','towerBombard','towerSniper','deconstruction','engineering','masonry'])s.research[key]=true;
      out[`menu-${wealth}-${layer}`]=cleanMenu(t.menu(1260,820,layer));
    }
    for(const key of ['basic','rapid','bombard','sniper','wall','gate','house','torch','university','stables','archeryRange'])for(const wealth of ['rich','poor']){
      const s=reset();if(wealth==='poor')s.gold=s.wood=s.stone=s.food=s.researchResource=0;
      const option=window.__mountedVillageDefenseV6Scope.buildMenuOptionFromKey(key,1260,820);
      if(!option){out[`build-${key}-${wealth}`]={missing:true};continue;}
      t.build(key,1260,820);out[`build-${key}-${wealth}`]=snapshot(s);
    }
    for(const type of ['basic','rapid','bombard','sniper']){
      const s=reset();s.research.towerRapid=s.research.towerBombard=s.research.towerSniper=true;
      t.build(type,1260,820);const tower=s.towers[0];out[`tower-menu-${type}`]=tower?cleanMenu(t.tower(tower)):null;
    }
    for(const key of ['archer','ballista','sniper','bombard','wall','gate','house','torch','university','stables','archeryRange']){
      const s=reset();s.research.ballistaUnlock=s.research.sniperUnlock=s.research.bombardUnlock=true;
      t.build(key,1260,820);out[`unlocked-build-${key}`]=snapshot(s);
      const tower=s.towers[0];if(tower)out[`unlocked-tower-menu-${key}`]=cleanMenu(t.tower(tower));
    }
    for(const kind of ['wall','gate','archer','house','stables','archeryRange','university'])for(const action of ['repair','reinforce','demolish']){
      const s=reset();t.build(kind,1260,820);
      const b=[...s.towers,...s.barriers,...s.houses,...s.stablesBuildings,...s.archeryRangeBuildings,...(s.university?[s.university]:[])][0];
      if(!b)throw Error('Fixture setup did not construct '+kind);
      b.hp=Math.max(1,b.hp-100);t.context(b.x,b.y);const option=s.menu?.options.find(o=>o.key===action);
      out[`maintenance-menu-${kind}-${action}`]=cleanMenu(s.menu);
      if(option)t.select(option);out[`maintenance-action-${kind}-${action}`]=snapshot(s);
    }
    for(const research of ['logistics','cartography','fletching','farming','bookkeeping','ballistaUnlock']){
      const s=reset();t.build('university',1260,820);window.__mountedVillageDefenseV65.applyResearch(research);
      out[`research-${research}`]=snapshot(s);
    }
    for(const kind of ['stables','archeryRange']){
      const s=reset();t.build(kind,1260,820);const b=[...s.stablesBuildings,...s.archeryRangeBuildings][0];
      t.context(b.x,b.y);const option=s.menu?.options.find(o=>o.key==='remove');
      if(!option)throw Error('Fixture setup did not offer support removal');
      t.select(option);out[`support-removal-${kind}`]=snapshot(s);
    }
    for(const which of ['player','village']){
      reset();out[`${which}-menu`]=cleanMenu(t[which]());
      for(const key of (out[`${which}-menu`]?.options||[]).map(o=>o.key)){
        const s=reset(),menu=t[which]();s.menu=menu;t.select(menu.options.find(o=>o.key===key));out[`${which}-upgrade-${key}`]=snapshot(s);
      }
    }
    for(const key of ['w','ArrowLeft','Escape',' ','i','m']){
      const s=reset();window.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));out[`key-down-${key}`]=snapshot(s);
      window.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true,cancelable:true}));out[`key-up-${key}`]=snapshot(s);
    }
    {
      const s=reset();s.research.cartography=true;s.v65.researchLevels.farming=2;s.highestWaveReached=7;s.nextWave=5;s.score.best=240;
      localStorage.setItem('mountedVillageDefenseHighScores','opaque-old-best');
      localStorage.setItem('mountedVillageDefenseSurvivalHighScoresV41','opaque-old-survival');
      p.save();out['progress-save']=p.serialize();
      s.research={};s.v65.researchLevels={};s.v88.records={};p.apply(p.load());
      out['progress-restore']={research:s.research,levels:s.v65.researchLevels,records:s.v88.records,status:s.v88.progressStatus};
      p.clear();out['progress-clear']={loaded:p.load(),research:s.research,levels:s.v65.researchLevels,records:s.v88.records,status:s.v88.progressStatus,legacy:localStorage.getItem('mountedVillageDefenseSurvivalHighScoresV41')};
    }
    return JSON.parse(JSON.stringify(out));
  });
  // Time is deterministic per scenario but irrelevant to persisted compatibility.
  for(const value of Object.values(actual))if(value&&typeof value==='object'){
    if('savedAt' in value)delete value.savedAt;
    for(const record of Object.values(value.difficultyRecords||value.records||{}))delete record.updatedAt;
  }
  assert.deepEqual(errors,[],'runtime errors during systems regression');
  if(recording){
    try{const previous=JSON.parse(await fs.readFile(fixture,'utf8'));for(const [key,value] of Object.entries(previous))assert.deepEqual(actual[key],value,`Existing v92 reference changed: ${key}`);}catch(e){if(e.code!=='ENOENT')throw e;}
    await fs.writeFile(fixture,JSON.stringify(actual,null,2)+'\n');console.log('Recorded unchanged v92 system scenarios:',Object.keys(actual).length);
  }else{
    const expected=JSON.parse(await fs.readFile(fixture,'utf8'));assert.deepEqual(Object.keys(actual),Object.keys(expected));
    // v99 explicitly charges four tower types (also affecting three later
    // maintenance snapshots after construction). Preserve every
    // other field and scenario; the frozen v92 fixture itself remains untouched.
    for(const [type,cost] of Object.entries(require('./balance-v98-fixture.json').buildCosts.tower)){
      const value=expected[`unlocked-build-${type}`];
      assert.equal(value.wood,10000);assert.equal(value.stone,10000);
      value.wood-=cost.wood;value.stone-=cost.stone;
    }
    for(const action of ['repair','reinforce','demolish']){
      const value=expected[`maintenance-action-archer-${action}`];
      value.wood-=26;value.stone-=16;
    }
    // Approved v103 maintenance: house repairs consume four stone; the University
    // now opens repair/salvage instead of research. All other snapshot fields remain frozen.
    for(const action of ['repair','reinforce','demolish']){
      const menu=expected[`maintenance-menu-house-${action}`];menu.options[0].cost='12w + 4s';menu.options[0].disabledReason='Need 12w + 4s.';
      const value=expected[`maintenance-action-university-${action}`];value.researchOpen=false;
      expected[`maintenance-menu-university-${action}`]={kind:'university',title:'University',subtitle:'HP 320 / 420',options:[
        {key:'repair',label:'Repair',cost:'18w 12s',costs:{wood:18,stone:12},detail:'Restore 120 HP.',disabled:false,disabledReason:'Need 18 wood and 12 stone.'},
        {key:'demolish',label:'Salvage',cost:'+43w 28s',detail:'Remove the University. Research can still be opened from Town, but purchases need a University.',disabled:false}]};
      if(action==='repair'){value.wood-=18;value.stone-=12;value.buildings[0].hp=420;value.logs.unshift('University repaired.');}
      if(action==='demolish'){value.wood+=43;value.stone+=28;value.buildings=[];value.logs.unshift('University salvaged. Researchers return to idle work.');}
    }
    expected['maintenance-action-house-repair'].stone-=4;
    // v101: historical records load; gameplay research stays in its current run.
    for(const key of ['progress-restore','progress-clear']){
      expected[key].research={};expected[key].levels={};
    }
    for(const [key,value] of Object.entries(expected))assert.deepEqual(actual[key],value,`v92 behavior changed: ${key}`);
    console.log('PASS: v92 systems with approved construction costs in seven outcomes:',Object.keys(actual).length,'scenarios.');
    assert.equal(await page.evaluate(()=>{
      const api=window.__mountedVillageDefenseV93,original=api.input.listenerCount;
      for(let i=0;i<3;i++)window.__mountedVillageDefense.resetGame();
      return api.input.listenerCount===original;
    }),true,'resetting a run registered duplicate listeners');
  }
  await page.evaluate(()=>{
    const s=window.__mountedVillageDefense.getState();s.research.cartography=true;s.v65.researchLevels.farming=2;
    window.__mountedVillageDefenseV88.saveProgress();
  });
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>{
    const s=window.__mountedVillageDefense.getState();return {map:!!s.research.cartography,farming:s.v65.researchLevels.farming||0};
  }),{map:false,farming:0},'old research leaked into a fresh run after reload');
  await page.evaluate(()=>{
    for(const key of ['mountedVillageDefenseProgressV88','mountedVillageDefenseAchievementsV70','mountedVillageDefenseHighScoreV5','mountedVillageDefenseSurvivalHighScoresV41'])localStorage.setItem(key,'{broken JSON');
  });
  await page.reload();assert.equal(await page.evaluate(()=>!!window.__mountedVillageDefense),true,'corrupt saves blocked startup');
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage denied','SecurityError');}}));
  await page.reload();
  assert.equal(await page.evaluate(()=>{
    window.__mountedVillageDefenseV88.saveProgress();return window.__mountedVillageDefense.getState().v88.progressStatus;
  }),'Could not save progression.','denied storage lost its existing failure behavior');
  assert.deepEqual(errors,[],'runtime errors with corrupt or denied storage');
  console.log('PASS: actual reload restores progression; corrupt and denied storage leave the game usable.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
