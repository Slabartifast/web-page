const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const {chromium}=require(process.env.FISH_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../..'),gameRoot=path.join(root,'fiskespill'),results=path.join(gameRoot,'test-results/story');
fs.mkdirSync(results,{recursive:true});
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');res.setHeader('Cache-Control','no-store');
 if(url.pathname==='/fiskespill/__story_test'){
  let html=fs.readFileSync(path.join(gameRoot,'index.html'),'utf8').replace(/<script type="module" src="\.\/src\/leaderboard\.mjs[^>]*><\/script>/,'');
  html=html.replace(/<script src="\.\/src\/main\.js[^>]*><\/script>/,'<script src="/fiskespill/__story_main.js"></script>');res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(html);
 }
 if(url.pathname==='/fiskespill/__story_main.js'){
  res.setHeader('Content-Type','text/javascript; charset=utf-8');return res.end(fs.readFileSync(path.join(gameRoot,'src/main.js'),'utf8').replace('installInput(game);','installInput(game);window.__storyGame=game;'));
 }
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)){res.statusCode=403;return res.end();}
 fs.readFile(file,(err,data)=>{if(err){res.statusCode=404;return res.end('Not found');}res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(data);});
});
async function image(page,name){const buffer=await page.screenshot({type:'jpeg',quality:64});fs.writeFileSync(path.join(results,name+'.jpg'),buffer);console.log('STORY_IMAGE '+name+' '+buffer.toString('base64'));}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({headless:true});
 try{
  for(const [name,viewport]of [['desktop',{width:1280,height:820}],['mobile',{width:390,height:844}]]){
   const context=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/fiskespill/__story_test');await page.waitForFunction(()=>window.__storyGame?.refs);
   await page.evaluate(()=>{const A=window.FjordFritert,g=window.__storyGame,s=A.createInitialState();A.beginCareer(s);s.day=30;s.xp=6000;s.level=A.getLevelFromXp(s.xp);s.phase='day';s.dayTimeRemaining=120;s.player.x=2430;s.player.y=3060;for(const r of s.residents)r.hidden=r.id!=='mina';Object.assign(s.residents.find(r=>r.id==='mina'),{x:2400,y:3060,hidden:false,opacity:1});g.state=s;g.hasSavedCareer=true;g.actions.talkNearResident();});
   await page.getByRole('group',{name:'Hva vil du si?'}).waitFor();assert.equal(await page.locator('[data-dialogue-topic]').count(),6);
   assert.equal(await page.evaluate(()=>window.FjordFritert.hasDiscoveredProject(window.__storyGame.state,'atlas')),false);
   const clock=await page.evaluate(()=>window.__storyGame.state.dayTimeRemaining);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.__storyGame.state.dayTimeRemaining),clock,'Conversations pause the fishing day');
   await page.getByRole('button',{name:'Har du et fisketips?',exact:true}).click();await page.getByRole('button',{name:'Hvordan fisker jeg i ferskvann?',exact:true}).click();
   await page.getByRole('button',{name:'Kan du en fiskevits?',exact:true}).click();const joke=await page.locator('.dialogue-response').innerText();await page.getByRole('button',{name:'Kan du en fiskevits?',exact:true}).click();assert.notEqual(await page.locator('.dialogue-response').innerText(),joke);
   await page.getByRole('button',{name:'Hva er Fjordatlaset?',exact:true}).click();assert.equal(await page.evaluate(()=>window.FjordFritert.hasDiscoveredProject(window.__storyGame.state,'atlas')),true);
   await page.reload();await page.getByRole('button',{name:'Fortsett',exact:true}).click();await page.getByRole('button',{name:'Minn meg på Fjordatlaset.',exact:true}).waitFor();
   await page.evaluate(()=>{const A=window.FjordFritert,g=window.__storyGame,s=g.state;s.ui.activePanel=null;for(const r of s.residents)r.hidden=r.id!=='mina';Object.assign(s.residents.find(r=>r.id==='mina'),{x:2400,y:3060,hidden:false,opacity:1});s.player.x=2430;s.player.y=3060;for(const weightKg of [.4,2.3])A.recordCatchInJournal(s,{fishId:'abbor',name:'Abbor',weightKg,qualityRank:2,qualityLabel:'Fin'});g.actions.talkNearResident();});
   assert.ok((await page.locator('.dialogue-response').innerText()).includes('2.3 kg'));
   await page.evaluate(()=>{const g=window.__storyGame;g.state.ui.activePanel=null;g.state.legacy.projects.atlas.level=1;g.actions.talkNearResident();});await page.waitForFunction(()=>document.querySelector('.dialogue-response')?.textContent.includes('Kartverkstedet'));
   await page.getByRole('button',{name:'Har du et fisketips?',exact:true}).click();await image(page,name+'-dialogue');
   await page.evaluate(()=>{const A=window.FjordFritert,g=window.__storyGame,s=g.state;s.ui.activePanel=null;s.dialogue=null;s.phase='day';s.money=200000;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.residents=[];
    const l=A.ensureLegacyState(s);l.projects.feast.level=3;l.projects.lighthouse.level=3;l.projects.atlas.level=2;l.projects.atlas.paid=0;l.ending=null;
    s.journal=Object.fromEntries(Object.keys(A.FISH).map(id=>[id,{count:1,bestWeight:id==='abbor'?2.3:1}]));l.landmarks=Object.fromEntries(A.LEGACY_LANDMARKS.map(p=>[p.id,{day:25,days:Array.from({length:10},(_,i)=>i+20)}]));
    l.projects.atlas.specimens=[...Object.values(A.FISH).filter(f=>f.waterType==='saltvann').slice(0,5),...Object.values(A.FISH).filter(f=>f.waterType!=='saltvann').slice(0,7)].map(f=>({fishId:f.id,weightKg:.5,day:s.day}));
    Object.assign(s.stats,{totalCaught:81,totalWeight:172.8,totalServed:490,bestDayRevenue:12440});const p=A.LEGACY_PLAQUES.find(p=>p.projectId==='atlas');Object.assign(s.player,{x:p.x,y:p.y+42});g.actions.worldInteract();});
   await page.getByRole('button',{name:'Finansier resten',exact:true}).click();assert.equal(await page.evaluate(()=>window.__storyGame.state.money),60000);assert.equal(await page.evaluate(()=>window.__storyGame.state.ui.endingOpen||false),false,'Finale waits until the plaque closes');
   await page.locator('#closePanelButton').click();await page.getByRole('dialog',{name:'Et sted å høre til',exact:true}).waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('#careerEndingContent img')].every(i=>i.complete&&i.naturalWidth));
   assert.equal(await page.locator('#gameSurface').evaluate(el=>el.inert),true);const point=await page.evaluate(()=>({...window.__storyGame.state.player}));await page.keyboard.press('w');assert.deepEqual(await page.evaluate(()=>({...window.__storyGame.state.player})),point,'Ending blocks world input');
   const bounds=await page.locator('#careerEndingContinue').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};});assert.ok(bounds.left>=0&&bounds.right<=viewport.width&&bounds.top>=0&&bounds.bottom<=viewport.height,'Continue remains on screen');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,'No horizontal overflow');await image(page,name+'-ending');
   await page.getByRole('button',{name:'Fortsett karrieren',exact:true}).click();await page.getByRole('dialog',{name:'Et sted å høre til',exact:true}).waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__storyGame.state.phase),'day');assert.equal(await page.evaluate(()=>window.__storyGame.state.money),60000);
   await page.reload();await page.getByRole('button',{name:'Fortsett',exact:true}).click();await page.waitForTimeout(200);assert.equal(await page.locator('#careerEndingOverlay').isVisible(),false,'Acknowledged ending does not repeat after loading');
   await page.getByRole('button',{name:'Meny',exact:true}).click();await page.getByRole('button',{name:'Se avslutningen igjen',exact:true}).click();await page.getByRole('dialog',{name:'Et sted å høre til',exact:true}).waitFor();await page.keyboard.press('Escape');await page.locator('#careerEndingOverlay').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.__storyGame.state.legacy.ending.seen),true);assert.equal(await page.locator('#gameSurface').evaluate(el=>el.inert),false);
   assert.deepEqual(errors,[],name+' has no browser runtime errors');console.log(name+': real dialogue choices, pause, project discovery, record/progress reactions, saves, final plaque funding, ending, free play and replay passed');await context.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
