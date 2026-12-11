// Requested presentation changes; existing frozen gameplay fixtures remain untouched.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');let server,browser;
async function main(){
  server=http.createServer(async(req,res)=>{try{
    const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    let body=await fs.readFile(file);
    if(file.endsWith('.html'))body=body.toString()
      .replace('      registerButtons();',`window.__V98={types:TOWER_TYPES,draw:()=>draw(),update:dt=>update(dt),start:()=>beginRunFromStartScreen(),player:()=>makePlayerMenu(),tower:t=>makeTowerMenu(t),village:()=>makeVillageMenu(),select:o=>handleMenuSelection(o)};registerButtons();`)
      .replace('        function tutorialLayoutV67()',`window.__V98Tutorial={layout:()=>tutorialLayoutV67(),draw:()=>drawTutorialOverlayV67(),pages:V67.tutorialPages};function tutorialLayoutV67()`)
      .replace('        function buildPlayerUpgradeRowsV65(',`window.__V98Rows={player:o=>buildPlayerUpgradeRowsV65(o),tower:(m,o)=>buildTowerUpgradeRowsV65(m,o)};function buildPlayerUpgradeRowsV65(`);
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'image/png');res.end(body);
  }catch{res.writeHead(404).end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.requestAnimationFrame=()=>1;Element.prototype.requestFullscreen=()=>Promise.resolve();
    window.__paint=[];const fill=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){window.__paint.push({text:String(text),x,y,color:this.fillStyle});return fill.call(this,text,x,y,...rest);};
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);
  await page.waitForFunction(()=>window.__V98);
  // Real keyboard start skips selection, retains difficulty/progress and opens the guide.
  await page.evaluate(()=>{window.__mountedVillageDefense.getState().difficultyKey='hard';});
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();return [s.phase,s.selectedMapKey,s.difficultyKey,s.v67.tutorialOpen];}),['townPlacement','forest','hard',true]);
  const out=process.env.TD_SCREENSHOT_DIR;if(out)await fs.mkdir(out,{recursive:true});
  let tutorialCases=0;
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
    await page.setViewportSize(viewport);
    for(const town of [false,true])for(let index=0;index<3;index++){
      const result=await page.evaluate(({town,index})=>{
        const s=window.__mountedVillageDefense.getState(),t=window.__V98Tutorial;
        s.phase=town?'build':'townPlacement';s.townOpen=town;s.v33ResearchOpen=false;s.v67.tutorialOpen=true;s.v67.tutorialPage=index;
        window.__paint=[];t.draw();const paints=window.__paint,layout=t.layout();
        const body=paints.filter(p=>p.color==='#d7dfcc');
        return {body,footer:layout.prev.y,sections:t.pages[index].sections};
      },{town,index});
      assert.ok(result.body.length>0);
      assert.ok(result.body.every(p=>p.y<result.footer-4),`guide overlaps footer: ${viewport.width}/${town}/${index}`);
      assert.equal(result.body.map(p=>p.text).join(' '),result.sections.map(s=>s.text).join(' '),'guide text was truncated');
      if(out&&index===1){await page.evaluate(()=>window.__V98.draw());await page.screenshot({path:path.join(out,`v98-guide-${viewport.width}-${town?'town':'placement'}.png`)});}
      tutorialCases++;
    }
  }
  // Exercise navigation through the installed pointer handlers.
  async function guideClick(key){
    const point=await page.evaluate(key=>{const s=window.__mountedVillageDefense.getState();s.v67.tutorialClickBlockUntil=0;const l=window.__V98Tutorial.layout(),b=key==='growth'?l.tabs[2].rect:l[key],c=document.querySelector('canvas'),r=c.getBoundingClientRect();return {x:r.x+(b.x+b.w/2)/c.width*r.width,y:r.y+(b.y+b.h/2)/c.height*r.height};},key);
    await page.mouse.click(point.x,point.y);
  }
  await page.evaluate(()=>{const s=window.__mountedVillageDefense.getState();s.v67.tutorialPage=0;});
  await guideClick('next');assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().v67.tutorialPage),1);
  await guideClick('prev');assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().v67.tutorialPage),0);
  await guideClick('growth');assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().v67.tutorialPage),2);
  await guideClick('close');assert.equal(await page.evaluate(()=>window.__mountedVillageDefense.getState().v67.tutorialOpen),false);
  await page.setViewportSize({width:1440,height:1000});
  const maxed=await page.evaluate(()=>{
    const api=window.__mountedVillageDefense,t=window.__V98;api.dev.runBasicSmokeCheck();
    const s=api.getState();s.v67.tutorialOpen=false;s.townOpen=false;s.v33ResearchOpen=false;s.gold=100000;
    s.archeryRangeBuildings=[{id:'range',hp:400,maxHp:400,x:1800,y:1000}];s.stablesBuildings=[{id:'stables',hp:400,maxHp:400,x:2000,y:1000}];
    const checks=[];
    for(const [kind,cap,keys] of [['player',3,['damage','rate','range','speed','armor']],['tower',5,['damage','range','rate']],['village',5,['walls','archers','market','workshop']]]){
      for(const type of kind==='tower'?Object.keys(t.types):['archer'])for(const key of keys){
        const tower={id:'max-tower',type,x:s.base.x+200,y:s.base.y,hp:100,maxHp:100,upgrades:{damage:0,range:0,rate:0}};s.towers=[tower];
        const levels=kind==='tower'?tower.upgrades:s.upgrades[kind];levels[key]=cap-1;
        const menu=()=>kind==='tower'?t.tower(tower):t[kind]();
        const before=menu().options.find(o=>o.key===key);
        if(before.disabled)throw Error(`${kind}/${key}: level below cap incorrectly blocked`);
        levels[key]=cap;s.menu=menu();const option=s.menu.options.find(o=>o.key===key);
        if(!option.disabled)throw Error(`${kind}/${key}: cap not enforced`);
        const rows=kind==='village'?[]:window.__V98Rows[kind](...(kind==='tower'?[s.menu,option]:[option]));
        if(rows.some(row=>row.change!=='MAX'))throw Error(`${kind}/${key}: fictitious next level`);
        window.__paint=[];t.draw();
        if(!window.__paint.some(p=>p.text==='MAX'&&p.color==='#ef6b63'))throw Error(`${kind}/${key}: red MAX missing`);
        const gold=s.gold;t.select(option);if(s.gold!==gold||levels[key]!==cap)throw Error('Maxed purchase mutated resources/level');
        checks.push(`${kind}/${type}/${key}`);levels[key]=0;
      }
    }
    // Repeatable repairs, reinforcement and logistics are not capped by presentation.
    const content=window.TowerDefenseContent;
    for(const [kind,key] of [['village','repair'],['barrier','reinforce'],['research','logistics']])if(content.isUpgradeMaxed(kind,key,999))throw Error('Repeatable action marked MAX');
    s.townOpen=true;s.menu=null;for(const key of ['walls','archers','market','workshop'])s.upgrades.village[key]=5;
    window.__paint=[];t.draw();
    if(window.__paint.filter(p=>p.text==='MAX'&&p.color==='#ef6b63').length<4)throw Error('Town MAX labels missing');
    return checks;
  });
  if(out)await page.screenshot({path:path.join(out,'v98-town-max.png')});
  assert.deepEqual(errors,[]);console.log(`PASS interface: direct startup, ${tutorialCases} complete guide layouts, ${maxed.length} capped upgrade paths, red town MAX and repeatable actions`);
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
