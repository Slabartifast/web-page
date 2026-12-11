const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');let server,browser;
async function main(){
  server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      if(url.pathname==='/host'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end('<script>window.scoreMessages=[];addEventListener("message",e=>{if(e.data?.type==="community-tower-score")scoreMessages.push(e.data)})</script><iframe title="Game" src="/tower_defense_demo_codex.html" style="border:0;width:100%;height:900px"></iframe>');}
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
      let body=await fs.readFile(file);
      if(file.endsWith('tower_defense_demo_codex.html'))body=body.toString().replace('      registerButtons();',`
        window.__TD_UI_TEST={placement:PLACEMENT_RUNTIME,view:()=>viewControls,
          draw:()=>draw(),update:dt=>update(dt),rebuild:()=>CORE_RUNTIME_V6.rebuildRuntimeMap(true),
          worldToScreen,screenToWorld,width:WIDTH,height:HEIGHT,
          select:(key,x,y)=>{const option=CORE_RUNTIME_V6.buildMenuOptionFromKey(key,x,y);state.menu={kind:'build',anchorX:x,anchorY:y,buildLayer:'support',options:[option]};handleMenuSelection(option);return option;}};
        registerButtons();`);
      res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'image/png');res.end(body);
    }catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.addInitScript(()=>{
    // Keep viewport tests independent of asynchronous OS fullscreen resizing.
    // Production fullscreen remains unchanged and is exercised in live smoke QA.
    Element.prototype.requestFullscreen=()=>Promise.resolve();
    window.requestAnimationFrame=()=>1;
    window.__uiClock=5000;Object.defineProperty(performance,'now',{value:()=>window.__uiClock});
    window.__uiTexts=[];const fill=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){window.__uiTexts.push(String(text));return fill.call(this,text,...args);};
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/host`);
  let frame=page.frames().find(f=>f.url().includes('tower_defense_demo_codex'));
  await frame.waitForFunction(()=>window.__TD_UI_TEST);
  const out=process.env.TD_SCREENSHOT_DIR;if(out)await fs.mkdir(out,{recursive:true});
  const texts=await frame.evaluate(()=>{window.__uiTexts=[];window.__TD_UI_TEST.draw();return window.__uiTexts;});
  assert.ok(texts.includes('Achievements'));assert.ok(texts.includes('Choose difficulty'));
  assert.ok(!texts.some(t=>/high score board|no scores for|ranked by furthest/i.test(t)),'local leaderboard still renders');
  if(out)await page.screenshot({path:path.join(out,'tower-defense-new-start.png')});
  // Let the new automatic guide's existing input guard expire after smoke setup.
  await frame.evaluate(()=>{window.__mountedVillageDefense.dev.runBasicSmokeCheck();window.__uiClock+=2000;window.__TD_UI_TEST.draw();});
  const menuPoint=await frame.evaluate(()=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect(),b=window.__mountedVillageDefenseV88.menuButton;return{x:(b.x+b.w/2)/c.width*r.width,y:(b.y+b.h/2)/c.height*r.height};});
  await frame.locator('canvas').click({position:menuPoint});await frame.evaluate(()=>window.__TD_UI_TEST.draw());
  await frame.getByRole('button',{name:'Zoom out',exact:true}).click();
  assert.equal(await frame.evaluate(()=>window.__TD_UI_TEST.view().getZoom()),0.9);
  const coordinates=await frame.evaluate(()=>{const t=window.__TD_UI_TEST,p=t.worldToScreen(1137,827),q=t.screenToWorld(p.x,p.y);return q;});
  assert.ok(Math.abs(coordinates.x-1137)<1e-6&&Math.abs(coordinates.y-827)<1e-6);
  await frame.evaluate(()=>window.__TD_UI_TEST.draw());
  if(out)await page.screenshot({path:path.join(out,'tower-defense-zoom-menu.png')});
  for(let i=0;i<4;i++)await frame.getByRole('button',{name:'Zoom out',exact:true}).click();
  assert.equal(await frame.evaluate(()=>window.__TD_UI_TEST.view().getZoom()),0.5);
  assert.equal(await frame.getByRole('button',{name:'Zoom out',exact:true}).isDisabled(),true);
  for(let i=0;i<11;i++)await frame.getByRole('button',{name:'Zoom in',exact:true}).click();
  assert.equal(await frame.evaluate(()=>window.__TD_UI_TEST.view().getZoom()),1.6);
  assert.equal(await frame.getByRole('button',{name:'Zoom in',exact:true}).isDisabled(),true);
  await frame.getByRole('button',{name:'Reset map zoom',exact:true}).click();
  assert.equal(await frame.evaluate(()=>window.__TD_UI_TEST.view().getZoom()),1);
  await page.keyboard.press('-');assert.equal(await frame.evaluate(()=>window.__TD_UI_TEST.view().getZoom()),0.9);
  await page.reload();frame=page.frames().find(f=>f.url().includes('tower_defense_demo_codex'));await frame.waitForFunction(()=>window.__TD_UI_TEST);
  assert.equal(await frame.evaluate(()=>window.__TD_UI_TEST.view().getZoom()),0.9,'zoom preference not restored');
  const cases=await frame.evaluate(()=>{
    const api=window.__mountedVillageDefense,t=window.__TD_UI_TEST,results=[];
    function reset(){window.__uiClock+=2000;api.dev.runBasicSmokeCheck();window.__uiClock+=2000;const s=api.getState();s.map.naturalWalls=[];s.houses=[];s.towers=[];s.barriers=[];s.torches=[];s.stablesBuildings=[];s.archeryRangeBuildings=[];s.university=null;
      s.player.x=600;s.player.y=900;s.base.x=s.map.base.x=600;s.base.y=s.map.base.y=900;s.wood=108;s.stone=112;s.researchResource=3;s.gold=592;t.rebuild();return s;}
    const house={id:'neighbour',kind:'house',gridCol:30,gridRow:20,footprintCols:2,footprintRows:2,x:1240,y:840,w:80,h:80,radius:18,hp:260,maxHp:260};
    for(const key of ['university','torch'])for(const [col,row] of (key==='university'?[[30,22],[28,20],[32,20],[30,17]]:[[30,22],[29,20],[32,20],[30,19]])){
      const s=reset();s.houses=[{...house}];t.rebuild();
      const x=col*40+20,y=row*40+20,check=t.placement.inspect(key,x,y),option=t.select(key,x,y);
      const item=key==='university'?s.university:s.torches[0];
      results.push({key,col,row,ok:check.ok&&!option.disabled&&!!item&&item.gridCol===col&&item.gridRow===row,
        reason:check.reason,disabled:option.disabled,logs:s.logs.slice(0,2).map(e=>e.text),wood:s.wood,stone:s.stone,research:s.researchResource});
    }
    {
      const s=reset();s.researchResource=2;const check=t.placement.inspect('university',1220,900);
      results.push({key:'missing-research',ok:!check.ok&&check.missing[0]?.key==='research'&&check.missing[0]?.amount===1,reason:check.reason});
    }
    {
      const s=reset();s.houses=[{...house}];t.rebuild();results.push({key:'overlap-rejected',ok:!t.placement.inspect('university',1220,820).ok&&!t.placement.inspect('torch',1220,820).ok});
      s.map.naturalWalls=[{x:1460,y:1060,radius:24}];t.rebuild();results.push({key:'terrain-rejected',ok:!t.placement.inspect('torch',1460,1060).ok});
      results.push({key:'edge-rejected',ok:!t.placement.inspect('university',2380,1780).ok});
    }
    reset();t.view().setZoom(1);t.draw();return results;
  });
  console.log('Placement scenarios',JSON.stringify(cases,null,2));assert.deepEqual(cases.filter(c=>!c.ok),[]);
  for(const c of cases.filter(c=>c.key==='university')){assert.equal(c.wood,23);assert.equal(c.stone,57);assert.equal(c.research,0);}
  for(const c of cases.filter(c=>c.key==='torch'))assert.equal(c.wood,94);
  for(const zoom of [0.5,1.6]){
    const point=await frame.evaluate(zoom=>{
      const t=window.__TD_UI_TEST,s=window.__mountedVillageDefense.getState();
      window.__uiClock+=2000;s.menu=null;s.v88.menuOpen=false;t.view().setZoom(zoom);
      // Smoke setup generates a new map and camera. Keep the tested tile visible
      // at every zoom, independently of the random initial town position.
      s.camera.x=1100-t.width/(2*zoom);s.camera.y=1020-t.height/(2*zoom);t.draw();
      const p=t.worldToScreen(1100,1020),c=document.querySelector('canvas'),r=c.getBoundingClientRect();
      return{x:p.x/c.width*r.width,y:p.y/c.height*r.height};
    },zoom);
    await frame.locator('canvas').click({position:point});
    const anchor=await frame.evaluate(()=>{const m=window.__mountedVillageDefense.getState().menu;return m&&{col:Math.floor(m.anchorX/40),row:Math.floor(m.anchorY/40)};});
    assert.deepEqual(anchor,{col:27,row:25},`map picking changed at zoom ${zoom}`);
  }
  const stored=await frame.evaluate(()=>{
    const key='mountedVillageDefenseSurvivalHighScoresV41',data=JSON.stringify([{name:'OLD',wave:999,difficulty:'normal',date:1}]);localStorage.setItem(key,data);
    const s=window.__mountedVillageDefense.getState();s.phase='defeat';s.nextWave=3;s.highestWaveReached=3;s.v41Result={wave:3,name:'TEST',saved:false};
    window.__mountedVillageDefenseV41.submitHighScore();return {data,after:localStorage.getItem(key),message:s.v41Result.message};
  });
  assert.equal(stored.after,stored.data,'submission wrote a local leaderboard');
  // RAF is frozen to make the game deterministic. Poll parent messages with a timer,
  // so a message arriving after the first check cannot stall the test indefinitely.
  await page.waitForFunction(()=>window.scoreMessages.length>=1,null,{polling:50});
  assert.equal(await page.evaluate(()=>window.scoreMessages.length),1);
  assert.equal((await page.evaluate(()=>window.scoreMessages[0])).name,'TEST');
  const resultTexts=await frame.evaluate(()=>{window.__uiTexts=[];window.__TD_UI_TEST.draw();return window.__uiTexts;});
  assert.ok(resultTexts.includes('Submit your result'));
  assert.ok(!resultTexts.some(t=>/saved locally|high score board/i.test(t)));
  if(out)await page.screenshot({path:path.join(out,'tower-defense-server-result.png')});
  await frame.evaluate(()=>window.__mountedVillageDefenseV41.submitHighScore());
  assert.equal(await page.evaluate(()=>window.scoreMessages.length),1,'duplicate result submission');
  // The game's existing first-click fullscreen behavior can put headless Chromium
  // in a window mode that cannot be resized. Leave that mode before mobile QA.
  await frame.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});
  await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});
  await page.setViewportSize({width:390,height:844});await frame.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.phase='build';s.v88.menuOpen=true;window.__TD_UI_TEST.draw();});
  assert.equal(await frame.getByRole('button',{name:'Zoom in',exact:true}).isVisible(),true);
  if(out)await page.screenshot({path:path.join(out,'tower-defense-zoom-mobile.png')});
  assert.deepEqual(errors,[]);console.log('PASS: leaderboard removal, server message, placement, resources, zoom controls, bounds, persistence and coordinate mapping.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
