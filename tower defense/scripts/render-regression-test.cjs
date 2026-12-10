// Compare old v94 drawing functions and current renderers in the same browser.
// Keeping original function bodies as fixtures avoids OS-dependent font snapshots.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');let server,browser;
async function main(){
  const reference=JSON.parse(await fs.readFile(path.join(__dirname,'render-v94-fixtures.json'),'utf8'));
  server=http.createServer(async(req,res)=>{try{
    const url=new URL(req.url,'http://localhost'),baseline=url.pathname==='/baseline.html';
    if(url.pathname==='/favicon.ico')return res.writeHead(204).end();
    const file=path.resolve(root,'.'+(baseline?'/tower_defense_demo_codex.html':decodeURIComponent(url.pathname)));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();let body=await fs.readFile(file);
    if(file.endsWith('.html')){
      body=body.toString();
      for(const entry of reference){const wrapper=entry.wrapper;assert.equal(body.split(wrapper).length,2,'Missing renderer adapter: '+entry.name);if(baseline)body=body.replace(wrapper,entry.old);}
      body=body.replace('      registerButtons();','      window.__TD_RENDER={draw:()=>draw(),width:WIDTH,height:HEIGHT};registerButtons();');
      body=body.replace('        window.__mountedVillageDefenseV65 = {','        window.__TD_RENDER_RESEARCH={layout:()=>researchLayoutV65()};window.__mountedVillageDefenseV65 = {');
      body=body.replace(/function ((?:drawTown|drawResearch|drawIdle|getTownLayout|researchLayout)\w*)\([^\n]*\) \{/g,(m,n)=>m+`window.__renderCalls.push('${n}');`);
    }
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'application/octet-stream');res.end(body);
  }catch(e){console.error(e.message);res.writeHead(404).end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const origin=`http://127.0.0.1:${server.address().port}`,errors=[],outDir=process.env.TD_SCREENSHOT_DIR;
  if(outDir)await fs.mkdir(outDir,{recursive:true});
  const cases=['town','town-poor','town-range','town-full','town-info','town-notice','town-researchers','research-locked','research-poor','research-rich','research-maxed','research-scroll','research-info','idle'];
  const audit={};let compared=0;
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
    const pages=[];
    for(const baseline of [true,false]){
      const page=await browser.newPage({viewport});page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
      await page.addInitScript(()=>{
        let seed=17;window.__renderSeed=v=>{seed=v;};Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        window.__renderClock=5000;Date.now=()=>1700000000000+window.__renderClock;Object.defineProperty(performance,'now',{value:()=>window.__renderClock});window.requestAnimationFrame=()=>1;Element.prototype.requestFullscreen=()=>Promise.resolve();
        window.__renderCalls=[];let trace=[],ids=new WeakMap(),next=0;
        const value=v=>typeof v==='number'?Math.round(v*1e6)/1e6:!v||typeof v!=='object'?v:v instanceof HTMLImageElement?['image',v.getAttribute('src')]:v instanceof HTMLCanvasElement?['canvas',v.width,v.height]:['object',ids.has(v)?ids.get(v):(ids.set(v,++next),next)];
        window.__startRenderTrace=()=>{trace=[];ids=new WeakMap();next=0;};window.__getRenderTrace=()=>trace;
        const proto=CanvasRenderingContext2D.prototype;
        for(const key of Object.getOwnPropertyNames(proto)){
          const d=Object.getOwnPropertyDescriptor(proto,key);if(key==='constructor')continue;
          if(typeof d.value==='function'){const fn=d.value;Object.defineProperty(proto,key,{...d,value:function(...args){trace.push([key,...args.map(value)]);return fn.apply(this,args);}});}
          else if(d.set&&d.configurable){const setter=d.set;Object.defineProperty(proto,key,{...d,set:function(v){trace.push(['set',key,value(v)]);return setter.call(this,v);}});}
        }
      });
      await page.goto(origin+(baseline?'/baseline.html':'/tower_defense_demo_codex.html'),{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);pages.push(page);
    }
    for(const scenario of cases){
      const results=[];
      for(const page of pages)results.push(await page.evaluate(scenario=>{
        localStorage.clear();window.__renderSeed(17);window.__renderClock+=2000;window.__mountedVillageDefense.dev.runBasicSmokeCheck();
        const s=window.__mountedVillageDefense.getState();s.audio.enabled=false;s.v88.menuOpen=false;s.menu=null;s.logs=[];s.research={};s.v65=s.v65||{};s.v65.researchLevels={food:0,wood:0,stone:0,repair:0,research:0};
        window.__mountedVillageDefenseV64Scope.ensureState();window.__mountedVillageDefenseV65Scope.ensureState();s.v65.info.research=null;s.v65.researchScroll=0;s.v64.info.village=null;
        s.townOpen=scenario.startsWith('town');s.v33ResearchOpen=scenario.startsWith('research');s.v33IdlePrompt=scenario==='idle';
        s.gold=600;s.researchResource=100;s.villagers=10;s.jobs={farmers:2,lumberjacks:2,quarryers:1,builders:1,researchers:0};
        s.university=scenario==='research-locked'?null:{id:'uni',hp:420,maxHp:420,x:1500,y:900,gridCol:37,gridRow:22,footprintCols:2,footprintRows:3};
        s.archeryRangeBuildings=scenario==='town-range'?[{id:'range',hp:400,maxHp:400,x:1400,y:800,gridCol:35,gridRow:20,footprintCols:3,footprintRows:2}]:[];
        if(scenario.endsWith('poor'))s.gold=s.researchResource=0;
        if(scenario==='town-full')s.villagers=10,s.jobs.farmers=6;
        if(scenario==='town-researchers')s.jobs.researchers=2,s.villagers=12;
        if(scenario==='town-info')s.v64.info.village='archers';
        if(scenario==='town-notice'){s.v74=s.v74||{};s.v74.townNoticeText='Build an Archery range first.';s.v74.townNoticeUntil=1e9;}
        if(scenario==='research-maxed'){for(const key of ['food','wood','stone','repair','research'])s.v65.researchLevels[key]=3;for(const key of ['fletching','cavalry','masonry','cartography','bookkeeping','towerLanterns','ballistaUnlock','sniperUnlock','bombardUnlock','deconstruction'])s.research[key]=true;}
        if(scenario==='research-scroll')s.v65.researchScroll=1e6;
        if(scenario==='research-info')s.v65.info.research='food';
        window.__renderCalls=[];window.__startRenderTrace();window.__TD_RENDER.draw();
        return {trace:window.__getRenderTrace(),pixels:document.querySelector('canvas').toDataURL(),calls:window.__renderCalls,
          ui:JSON.parse(JSON.stringify({town:s.v33.ui.townButtons,research:s.v33.ui.researchButtons,idle:s.v33.ui.idleButtons,scroll:s.v65.researchScroll})),balances:[s.gold,s.wood,s.stone,s.food,s.researchResource]};
      },scenario));
      const [old,current]=results;
      if(JSON.stringify(old.trace)!==JSON.stringify(current.trace)){
        const i=old.trace.findIndex((v,i)=>JSON.stringify(v)!==JSON.stringify(current.trace[i]));throw Error(`${scenario}/${viewport.width}: canvas trace differs at ${i}: ${JSON.stringify(old.trace[i])} vs ${JSON.stringify(current.trace[i])}`);
      }
      assert.ok(current.pixels===old.pixels,`pixels changed: ${scenario}/${viewport.width}`);assert.deepEqual(current.ui,old.ui,`hit regions changed: ${scenario}`);assert.deepEqual(current.balances,old.balances);
      if(viewport.width===1440&&['town','research-rich','idle'].includes(scenario))audit[scenario]=current.calls;
      if(outDir&&['town','research-rich'].includes(scenario))await pages[1].screenshot({path:path.join(outDir,`v95-${scenario}-${viewport.width}.png`)});
      compared++;
    }
    // Exercise real canvas clicks against the freshly drawn hit regions.
    const page=pages[1];
    const click=async rect=>{const point=await page.locator('canvas').evaluate((c,r)=>({x:(r.x+r.w/2)/c.width*c.getBoundingClientRect().width,y:(r.y+r.h/2)/c.height*c.getBoundingClientRect().height}),rect);await page.locator('canvas').click({position:point});};
    const plus=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();window.__renderClock+=2000;s.v33IdlePrompt=false;s.v33ResearchOpen=false;s.townOpen=true;window.__TD_RENDER.draw();return s.v33.ui.townButtons.jobs.find(r=>r.key==='researchers').plus;});
    await click(plus);assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().jobs.researchers),1);
    const card=await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();window.__renderClock+=2000;s.townOpen=false;s.v33ResearchOpen=true;s.researchResource=100;s.v65.researchScroll=0;window.__TD_RENDER.draw();return window.__TD_RENDER_RESEARCH.layout().cards.find(c=>c.def.key==='food').rect;});
    await click(card);assert.deepEqual(await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return [s.v65.researchLevels.food,s.researchResource];}),[1,97]);
    await page.mouse.wheel(0,160);await page.waitForFunction(()=>window.__mountedVillageDefense.getState().v65.researchScroll>0,null,{polling:25});
    const close=await page.evaluate(()=>{window.__renderClock+=2000;window.__TD_RENDER.draw();return window.__TD_RENDER_RESEARCH.layout().close;});
    await click(close);assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().v33ResearchOpen),false);
    for(const page of pages)await page.close();
  }
  assert.deepEqual(errors,[]);console.log(`PASS render parity: ${compared} screens, identical pixels/canvas commands/hit regions, desktop+mobile jobs/research/scroll/close clicks.`);console.log('Active render adapters',JSON.stringify(audit));
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
