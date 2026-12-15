// v93 references are recorded only from an explicitly supplied unchanged checkout.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.TD_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),fixture=path.join(__dirname,'economy-v93-fixtures.json');let server,browser;
async function main(){
  const recording=process.argv.includes('--record');if(recording&&!process.env.TD_ECONOMY_REFERENCE_ROOT)throw Error('Supply unchanged v93 reference root to record.');
  const served=recording?path.resolve(process.env.TD_ECONOMY_REFERENCE_ROOT):root;
  server=http.createServer(async(req,res)=>{try{
    const file=path.resolve(served,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(served+path.sep))return res.writeHead(403).end();
    let body=await fs.readFile(file);
    if(file.endsWith('.html'))body=(recording?body.toString():require('./frozen-gameplay-setup.cjs')(body.toString()))
      .replace('        function applyTownProductionCoreV79()',`window.__TD_DAWN={produce:()=>applyTownProduction(),finish:()=>finishWave()};\n        function applyTownProductionCoreV79()`)
      .replace('        window.__mountedVillageDefenseV33 = {',`window.__TD_TOWN={assign:(...a)=>adjustJobV33(...a),hire:(...a)=>hireSupportV33(...a),forecast:()=>forecastV33()};\n        window.__mountedVillageDefenseV33 = {`)
      .replace('        window.__mountedVillageDefenseV65 = {',`window.__TD_RESEARCH={defs:()=>researchDefsV65(),cost:d=>researchCostV65(d),progress:()=>researchProgressV65()};\n        window.__mountedVillageDefenseV65 = {`)
      .replace(/function (applyTownProduction\w*)\([^\n]*\) \{/g,(match,name)=>match+`window.__productionCalls.push('${name}');`);
    res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':'text/css');res.end(body);
  }catch{res.writeHead(404).end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true,...(process.env.TD_CHROME?{executablePath:process.env.TD_CHROME}:{})});
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  await page.addInitScript(()=>{let seed=17;window.__productionCalls=[];window.__seed=v=>{seed=v;};Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};window.__clock=5000;Date.now=()=>1700000000000+window.__clock;Object.defineProperty(performance,'now',{value:()=>window.__clock});window.requestAnimationFrame=()=>1;});
  await page.goto(`http://127.0.0.1:${server.address().port}/tower_defense_demo_codex.html`);assert.deepEqual(errors,[],'startup errors');
  const result=await page.evaluate(()=>{
    const api=window.__mountedVillageDefense,d=window.__TD_DAWN,t=window.__TD_TOWN,r=window.__TD_RESEARCH,out={};
    function reset(){localStorage.clear();window.__seed(17);window.__clock+=2000;api.dev.runBasicSmokeCheck();const s=api.getState();s.audio.enabled=false;s.logs=[];s.gold=1000;s.wood=100;s.stone=100;s.food=44;s.researchResource=100;s.research={};s.v65=s.v65||{};s.v65.researchLevels={food:0,wood:0,stone:0,repair:0,research:0};s.jobs={farmers:2,lumberjacks:2,quarryers:1,builders:1,researchers:0};s.villagers=8;s.towers=[];s.barriers=[];s.houses=[];s.stablesBuildings=[];s.archeryRangeBuildings=[];s.torches=[];s.university=null;window.__mountedVillageDefenseV65Scope.ensureState();return s;}
    function structure(kind,hp=50,maxHp=260){return {id:kind,kind,x:1200,y:800,gridCol:30,gridRow:20,footprintCols:2,footprintRows:2,hp,maxHp};}
    function snap(s){return JSON.parse(JSON.stringify({gold:s.gold,wood:s.wood,stone:s.stone,food:s.food,researchResource:s.researchResource,villagers:s.villagers,jobs:s.jobs,research:s.research,levels:s.v65.researchLevels,repeat:s.v64?.researchRepeat,base:s.base,player:{maxSpeed:s.player.maxSpeed,accel:s.player.accel},support:s.supportUnits,report:s.lastTownProductionReport,summary:s.raidSummary,log:s.logs.map(x=>x.text),minimapCollapsed:s.minimapCollapsed,buildings:[...s.barriers,...s.towers,...s.houses,...s.stablesBuildings,...s.archeryRangeBuildings,...s.torches,...(s.university?[s.university]:[])].map(b=>({kind:b.kind,hp:b.hp,maxHp:b.maxHp})),progress:r.progress()}));}
    for(const food of [0,59,60,119,120,600])for(const population of [8,10,14])for(const houses of [0,1]){
      const s=reset();s.food=food;s.villagers=population;if(houses)s.houses=[structure('house')];
      s.base.hp-=180;s.barriers=[structure('wall',20,200),structure('gate',0,200)];s.towers=[{...structure('archer',10,200),type:'archer'}];s.torches=[structure('torch',5,70)];
      out[`forecast-${food}-${population}-${houses}`]=t.forecast();d.produce();out[`dawn-${food}-${population}-${houses}`]=snap(s);
    }
    reset();const defs=r.defs().filter(d=>d.key!=='townHealing'); // v103 healing is tested in its shipping-runtime suite.
    for(const def of defs)for(const access of ['none','poor','funded','repeat']){
      const s=reset();if(access!=='none')s.university={...structure('university',420,420),footprintRows:3};if(access==='poor')s.researchResource=0;
      const beforeCost=r.cost(def),returns=[];returns.push(window.__mountedVillageDefenseV65.applyResearch(def.key));
      if(access==='repeat')for(let n=0;n<4;n++)returns.push(window.__mountedVillageDefenseV65.applyResearch(def.key));
      out[`research-${def.key}-${access}`]={beforeCost,afterCost:r.cost(def),returns,state:snap(s)};
    }
    for(const job of ['farmers','lumberjacks','quarryers','builders','researchers','unknown'])for(const delta of [-1,1]){
      const s=reset();t.assign(job,delta);out[`job-${job}-${delta}`]=snap(s);
    }
    for(const type of ['archer','swordsman','unknown'])for(const condition of ['normal','poor','no-idle','range']){
      const s=reset();if(condition==='poor')s.gold=0;if(condition==='no-idle')s.villagers=6;if(condition==='range')s.archeryRangeBuildings=[structure('archeryRange')];t.hire(type);out[`hire-${type}-${condition}`]=snap(s);
    }
    for(const level of [0,1,2,3])for(const researchers of [0,1,3]){
      const s=reset();s.nextWave=2;s.phase='wave';s.activeWave={waveNumber:2,queue:[]};s.jobs={farmers:0,lumberjacks:0,quarryers:0,builders:2,researchers};s.villagers=8;s.v65.researchLevels={food:level,wood:level,stone:level,repair:level,research:level};s.base.hp=200;s.barriers=[structure('wall',10,200),structure('gate',150,200)];s.university={...structure('university',200,420),footprintRows:3};window.__mountedVillageDefenseV65Scope.ensureState();d.finish();out[`finish-${level}-${researchers}`]=snap(s);
    }
    for(const difficulty of ['easy','normal','hard'])for(const market of [0,1,3])for(const wave of [1,5]){
      const s=reset();api.setDifficulty(difficulty);s.base.marketLevel=market;s.nextWave=wave;s.phase='wave';s.activeWave={waveNumber:wave,queue:[]};d.finish();out[`income-${difficulty}-${market}-${wave}`]=snap(s);
    }
    reset();window.__productionCalls=[];d.produce();const direct=window.__productionCalls.slice();
    const waveState=reset();waveState.nextWave=2;waveState.phase='wave';waveState.activeWave={waveNumber:2,queue:[]};
    window.__productionCalls=[];d.finish();const wave=window.__productionCalls.slice();
    const globalProduction=window.applyTownProduction;
    try {
      window.applyTownProduction=()=>{throw Error('Wave completion incorrectly used the standalone production API');};
      const isolated=reset();isolated.nextWave=2;isolated.phase='wave';isolated.activeWave={waveNumber:2,queue:[]};
      window.__productionCalls=[];d.finish();
      if(JSON.stringify(window.__productionCalls)!==JSON.stringify(['applyTownProductionV11']))throw Error('Local wave production route changed');
    } finally {window.applyTownProduction=globalProduction;}
    return {scenarios:out,routes:{direct,wave}};
  });
  const actual=result.scenarios;
  assert.deepEqual(result.routes.direct,['applyTownProductionConsolidatedV79','applyTownProductionCoreV79'],'standalone production route changed');
  assert.deepEqual(result.routes.wave,['applyTownProductionV11'],'wave completion must retain the V6-local V11 rules');
  console.log('Production routes:',JSON.stringify(result.routes));
  assert.deepEqual(errors,[],'economy runtime errors');
  // Only values meaningful to the rules are retained; clock/IDs are deterministic.
  if(recording){try{const prior=JSON.parse(await fs.readFile(fixture,'utf8'));for(const [k,v]of Object.entries(prior))assert.deepEqual(actual[k],v,'Existing reference changed: '+k);}catch(e){if(e.code!=='ENOENT')throw e;}await fs.writeFile(fixture,JSON.stringify(actual,null,2)+'\n');console.log('Recorded unchanged v93 economy/research scenarios:',Object.keys(actual).length);}
  else{const expected=JSON.parse(await fs.readFile(fixture,'utf8'));
    // Approved v100 logistics escalation: first purchase unchanged, repeat run pays 75 instead of 25.
    expected['research-logistics-funded'].afterCost=10;
    expected['research-logistics-repeat'].afterCost=null;
    expected['research-logistics-repeat'].state.researchResource-=50;
    // v103 adds three independently tested healing levels to the visible progress total.
    for(const value of Object.values(expected)){const p=value.state?.progress||value.progress;if(p){p.total+=3;p.pct=Math.round(p.completed/p.total*100);}}
    assert.deepEqual(Object.keys(actual),Object.keys(expected));for(const [k,v]of Object.entries(expected))assert.deepEqual(actual[k],v,'v93 behavior changed: '+k);console.log('PASS economy/research:',Object.keys(actual).length,'unchanged v93 scenarios');}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await new Promise(r=>server?server.close(r):r());});
