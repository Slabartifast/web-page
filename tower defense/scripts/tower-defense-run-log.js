(function(global){
  'use strict';
  const round=n=>Math.round((n||0)*100)/100;
  function createLog({getState,version='100'}){
    let stateRef=null,data=null,previous=null,currentAction=null,pendingCosts={},pendingSpawns=[];
    let known=new Map(),enemies=new WeakMap(),last=null,sequence=0,frameSamples=[],lastAlive=null;
    const active=s=>s&&s.phase!=='start'&&s.phase!=='mapselect';
    function ensure(){
      const s=getState();
      if(s!==stateRef){if(data)last=data;stateRef=s;data=null;known=new Map();enemies=new WeakMap();pendingSpawns=[];currentAction=null;pendingCosts={};previous=null;frameSamples=[];lastAlive=null;}
      if(!data&&active(s))data={schema:1,version,startedAt:new Date().toISOString(),difficulty:s.difficultyKey,seconds:0,combatSeconds:0,engagedSeconds:0,damage:0,damageTaken:{knight:0,town:0},actors:{},bySource:{},knightDeaths:0,waves:[],bosses:[],spawns:{},spawnHp:0,spawnHpByType:{},reinforcements:{count:0,hp:0},purchases:[],lostBuildings:[],soldBuildings:[],createdUnits:{},events:[],omittedEvents:0,performance:{frames:0,totalMs:0,maxMs:0,slowFrames:0,intervals:0,totalIntervalMs:0,maxIntervalMs:0,stutters:0},restoredResearch:JSON.parse(JSON.stringify({unlocks:s.research||{},levels:s.v65?.researchLevels||{}}))};
      return data;
    }
    function event(kind,details={}){const d=ensure();if(!d)return;if(d.events.length===2000){d.events.shift();d.omittedEvents++;}d.events.push({at:round(d.seconds),wave:getState().activeWave?.waveNumber||getState().nextWave||0,kind,...details});}
    function balances(){const s=getState();return {gold:s.gold,wood:s.wood,stone:s.stone,food:s.food,research:s.researchResource,villagers:s.villagers};}
    function wave(){const s=getState(),number=s.activeWave?.waveNumber;if(!number)return null;let w=data.waves.find(w=>w.number===number);if(!w){w={number,seconds:0,engagedSeconds:0,damage:0,damageBySource:{},spawns:{},spawnHp:0,reinforcements:0,startResources:balances(),startTownHp:s.base.hp,startKnightHp:s.player.hp};data.waves.push(w);event('wave-start',{number});}return w;}
    function spawn(enemy,options={}){if(ensure())pendingSpawns.push({enemy,options});}
    function register(enemy,options={}){if(!data||enemies.has(enemy))return;const w=wave(),info={born:data.combatSeconds,options};enemies.set(enemy,info);data.spawns[enemy.type]=(data.spawns[enemy.type]||0)+1;data.spawnHp+=enemy.maxHp;data.spawnHpByType[enemy.type]=(data.spawnHpByType[enemy.type]||0)+enemy.maxHp;if(w){w.spawns[enemy.type]=(w.spawns[enemy.type]||0)+1;w.spawnHp+=enemy.maxHp;}if(options.reason==='reinforcement'){data.reinforcements.count++;data.reinforcements.hp+=enemy.maxHp;if(w)w.reinforcements++;event('reinforcement',{type:enemy.type,hp:round(enemy.maxHp),summoner:options.summonerType});}if(enemy.boss){info.boss={type:enemy.type,wave:enemy.waveNumber,hp:round(enemy.maxHp),spawnedAt:round(data.combatSeconds),lifetime:null};data.bosses.push(info.boss);event('boss-spawn',{type:enemy.type,hp:round(enemy.maxHp)});}}
    function flush(){for(const x of pendingSpawns)register(x.enemy,x.options);pendingSpawns=[];}
    function damage(enemy,amount,source='unknown',id){if(!ensure())return;flush();register(enemy);const effective=Math.max(0,Math.min(amount,Math.max(0,enemy.hp)));if(!effective)return;const group=['player','charge'].includes(source)?'knight':source==='village'?'town':source.startsWith('support')?'soldiers':source.replace(/^tower:/,'');const key=id||group;const totals=data.bySource[group]||(data.bySource[group]={damage:0,kills:0});totals.damage+=effective;let a=data.actors[key];if(!a)a=data.actors[key]={source,damage:0,hits:0,kills:0};a.damage+=effective;a.hits++;data.damage+=effective;const w=wave();if(w){w.damage+=effective;w.damageBySource[group]=(w.damageBySource[group]||0)+effective;}if(amount>=enemy.hp){a.kills++;totals.kills++;const info=enemies.get(enemy);if(info?.boss&&info.boss.lifetime===null){info.boss.lifetime=round(data.combatSeconds-info.born);event('boss-killed',{type:enemy.type,lifetime:info.boss.lifetime});}}}
    function taken(kind,amount,hp){if(ensure())data.damageTaken[kind]+=Math.max(0,Math.min(amount,Math.max(0,hp)));}
    function resources(changes){if(!ensure())return;const target=currentAction?currentAction.changes:pendingCosts;for(const [key,value]of Object.entries(changes))target[key]=(target[key]||0)+value;}
    function purchase(){if(!ensure())return;if(currentAction){currentAction.purchased=true;return;}const changes=pendingCosts;pendingCosts={};const p={at:round(data.seconds),wave:getState().nextWave||0,label:'Purchase',changes:{...changes}};data.purchases.push(p);event('purchase',p);}
    function action(label,fn,details={}){if(!ensure()||currentAction)return fn();const a=currentAction={label,changes:{},purchased:false,villagersBefore:getState().villagers,...details};try{return fn();}finally{currentAction=null;a.villagersAfter=getState().villagers;if(a.purchased||Object.values(a.changes).some(n=>n<0)){const p={at:round(data.seconds),wave:getState().nextWave||0,...a};delete p.purchased;data.purchases.push(p);event('purchase',p);}observe(/remove|demolish|salvage/i.test(label)?'sold':'destroyed');}}
    function entities(s){const all=[];for(const key of ['towers','barriers','houses','stablesBuildings','archeryRangeBuildings','torches','supportUnits'])for(const item of s[key]||[])all.push([item,key]);if(s.university)all.push([s.university,'university']);return all;}
    function observe(removal='destroyed'){
      if(!data)return;const now=new Map();for(const [item,group]of entities(getState()))if(item.hp===undefined||item.hp>0){const old=known.get(item),entry=old||{id:item.id||++sequence,type:item.type||item.kind||group,group};now.set(item,entry);if(!old){data.createdUnits[entry.type]=(data.createdUnits[entry.type]||0)+1;event(group==='supportUnits'?'unit-recruited':'building-added',entry);}}
      for(const [item,entry]of known)if(!now.has(item)){const loss={at:round(data.seconds),wave:getState().activeWave?.waveNumber||getState().nextWave||0,...entry,reason:removal};if(entry.group!=='supportUnits')(removal==='sold'?data.soldBuildings:data.lostBuildings).push(loss);event(entry.group==='supportUnits'?'unit-lost':removal==='sold'?'building-sold':'building-lost',loss);}known=now;
      const alive=!!getState().player.alive;if(lastAlive===true&&!alive){data.knightDeaths++;event('knight-death');}else if(lastAlive===false&&alive)event('knight-respawn');lastAlive=alive;
      data.currentUnits={};for(const entry of known.values())data.currentUnits[entry.type]=(data.currentUnits[entry.type]||0)+1;
    }
    function beginFrame(dt){if(!ensure())return;const s=getState();flush();const paused=s.v88?.menuOpen&&s.phase==='wave';if(!paused){data.seconds+=Math.max(0,dt||0);if(s.phase==='wave'){const w=wave();data.combatSeconds+=dt;if(w)w.seconds+=dt;if(s.enemies?.length){data.engagedSeconds+=dt;if(w)w.engagedSeconds+=dt;}}}previous=s.phase;}
    function endFrame(){if(!ensure())return;flush();observe();pendingCosts={};const s=getState();if(previous==='wave'&&s.phase!=='wave'){const w=data.waves[data.waves.length-1];if(w){w.outcome=s.phase==='defeat'?'defeat':'cleared';w.endTownHp=s.base.hp;w.endKnightHp=s.player.hp;w.endResources=balances();event('wave-end',{number:w.number,outcome:w.outcome});}}if(s.phase==='defeat'||s.phase==='victory')data.outcome=s.phase;}
    function routingFrame(stats){
      if(!ensure())return;
      const p=data.performance.routing||(data.performance.routing={frames:0,totalMs:0,maxMs:0,peakQueue:0,work:0,completed:0});
      p.frames++;p.totalMs+=stats.ms;p.maxMs=Math.max(p.maxMs,stats.ms);p.peakQueue=Math.max(p.peakQueue,stats.pending);p.work+=stats.work;p.completed+=stats.completed;
      p.maxWaitFrames=Math.max(p.maxWaitFrames||0,stats.waitFrames||0,stats.oldestFrames||0);
      p.maxUnitWaitFrames=Math.max(p.maxUnitWaitFrames||0,stats.unitWaitFrames||0);
    }
    function frameCost(ms,intervalMs=0){
      if(!ensure())return;
      const p=data.performance;p.frames++;p.totalMs+=ms;p.maxMs=Math.max(p.maxMs,ms);
      if(ms>33.3)p.slowFrames++;
      if(intervalMs>0){p.intervals++;p.totalIntervalMs+=intervalMs;p.maxIntervalMs=Math.max(p.maxIntervalMs,intervalMs);if(intervalMs>50)p.stutters++;}
      if(frameSamples.length===240)frameSamples.shift();frameSamples.push(ms);
      const s=getState(),w=s.phase==='wave'&&!s.v88?.menuOpen?wave():null;
      if(w){const f=w.performance||(w.performance={frames:0,totalMs:0,maxMs:0,stutters:0});f.frames++;f.totalMs+=ms;f.maxMs=Math.max(f.maxMs,ms);if(intervalMs>50)f.stutters++;}
    }
    function snapshot(){ensure();flush();if(data)observe();const d=data||last;if(!d)return null;const out=JSON.parse(JSON.stringify(d));out.exportedAt=new Date().toISOString();out.wallSeconds=Math.max(0,round((Date.now()-Date.parse(d.startedAt))/1000));out.currentResources=balances();out.upgrades=JSON.parse(JSON.stringify(getState().upgrades||{}));out.dps=round(d.damage/Math.max(.001,d.combatSeconds));out.engagedDps=round(d.damage/Math.max(.001,d.engagedSeconds));for(const a of Object.values(out.actors))a.dps=round(a.damage/Math.max(.001,d.combatSeconds));for(const w of out.waves)w.dps=round(w.damage/Math.max(.001,w.seconds));const samples=frameSamples.slice().sort((a,b)=>a-b);out.performance.meanMs=round(d.performance.totalMs/Math.max(1,d.performance.frames));out.performance.p95RecentMs=round(samples[Math.floor(samples.length*.95)]);out.performance.maxMs=round(out.performance.maxMs);out.performance.meanIntervalMs=round(d.performance.totalIntervalMs/Math.max(1,d.performance.intervals));out.performance.maxIntervalMs=round(d.performance.maxIntervalMs);out.openBosses=out.bosses.filter(b=>b.lifetime===null).map(b=>({...b,aliveSeconds:round(d.combatSeconds-b.spawnedAt)}));return out;}
    function restored(){if(!ensure())return;data.restoredResearch=JSON.parse(JSON.stringify({unlocks:getState().research||{},levels:getState().v65?.researchLevels||{}}));event('progress-restored',data.restoredResearch);}
    function report(){
      const d=snapshot();if(!d)return 'No run recorded yet.';
      const actors=Object.entries(d.actors).sort((a,b)=>b[1].damage-a[1].damage);
      return [
        `TOWER DEFENSE RUN LOG · v${d.version}`,
        `${d.difficulty} · ${d.outcome||'in progress'} · ${d.startedAt}`,
        `Run simulation time ${round(d.seconds)}s · real elapsed ${d.wallSeconds}s`,
        `Combat ${round(d.combatSeconds)}s · engaged ${round(d.engagedSeconds)}s`,
        `Effective damage ${round(d.damage)} · DPS ${d.dps} (whole combat) · ${d.engagedDps} (enemies present)`,
        'Overkill excluded; pauses excluded from simulation time.',
        '', 'DAMAGE BY TYPE',
        ...Object.entries(d.bySource).sort((a,b)=>b[1].damage-a[1].damage).map(([type,a])=>`${type}: ${round(a.damage)} damage · ${a.kills} kills`),
        '', 'TOP DAMAGE DEALERS',
        ...actors.slice(0,10).map(([id,a])=>`${id} [${a.source}]: ${round(a.damage)} damage · ${a.dps} DPS · ${a.kills} kills`),
        '', 'WAVES',
        ...d.waves.map(w=>`Wave ${w.number}: ${round(w.seconds)}s · ${round(w.damage)} damage · ${w.dps} DPS · ${w.outcome||'active'} · town HP ${w.startTownHp} → ${w.endTownHp??'—'}`),
        '', 'ENEMIES SPAWNED (including death spawns and reinforcements)',
        ...Object.entries(d.spawns).map(([type,n])=>`${type}: ${n} units / ${round(d.spawnHpByType[type])} HP`),
        '', 'BOSSES',
        ...d.bosses.map(b=>`${b.type}, wave ${b.wave}: ${b.hp} HP · ${b.lifetime===null?'alive for '+round(d.combatSeconds-b.spawnedAt)+'s':b.lifetime+'s lifetime'}`),
        '', 'UNITS / BUILDINGS (created / currently present)',
        ...Object.entries(d.createdUnits).map(([type,n])=>`${type}: ${n} / ${d.currentUnits?.[type]||0}`),
        '', 'BUILDINGS LOST',...d.lostBuildings.map(b=>`Wave ${b.wave}: ${b.type} #${b.id}`),
        '', 'PURCHASES / TRANSACTIONS',...d.purchases.map(p=>`${p.at}s · wave ${p.wave} · ${p.label}: ${JSON.stringify(p.changes)}`),
        '',`Reinforcements: ${d.reinforcements.count} units / ${round(d.reinforcements.hp)} HP · knight deaths: ${d.knightDeaths}`,
        `Buildings lost: ${d.lostBuildings.length} · sold: ${d.soldBuildings.length} · events omitted: ${d.omittedEvents}`,
        `Mean CPU frame ${d.performance.meanMs}ms · recent p95 ${d.performance.p95RecentMs}ms · CPU slow frames ${d.performance.slowFrames}`,
        `Mean frame interval ${d.performance.meanIntervalMs}ms · maximum ${d.performance.maxIntervalMs}ms · intervals >50ms: ${d.performance.stutters}`,
        '', 'FULL DATA (all actors, purchases, unit counts, restored research, events)',JSON.stringify(d,null,2)
      ].join('\n');
    }

    function resume(){if(ensure()){delete data.outcome;event('endless-start',{wave:21});}}
    return {resume,event,spawn,damage,taken,resources,purchase,action,beginFrame,endFrame,routingFrame,frameCost,snapshot,report,restored};
  }
  function createPanel({host,log,listen}){
    const panel=document.createElement('dialog');panel.id='td-run-log';panel.style.cssText='z-index:100;width:min(850px,90vw);max-height:85vh;box-sizing:border-box;background:#10180e;color:#edf2dd;border:1px solid #9caa75;border-radius:12px;padding:18px;';
    const title=document.createElement('h2');title.textContent='Run log';title.style.margin='0 0 8px';
    const note=document.createElement('p');note.textContent='Current run statistics. Copy before starting a new run or reloading. Nothing is uploaded.';
    const text=document.createElement('textarea');text.readOnly=true;text.setAttribute('aria-label','Run log text');text.style.cssText='width:100%;height:50vh;box-sizing:border-box;background:#080d08;color:#edf2dd;font:12px/1.5 monospace;';
    const status=document.createElement('p');status.setAttribute('role','status');
    const copy=document.createElement('button');copy.textContent='Copy log';copy.type='button';
    const close=document.createElement('button');close.textContent='Close log';close.type='button';
    for(const button of [copy,close])button.style.cssText='padding:8px 14px;margin-right:8px;background:#354c29;color:#edf2dd;border:1px solid #9caa75;border-radius:6px;cursor:pointer;';
    panel.append(title,note,text,status,copy,close);host.appendChild(panel);
    listen(copy,'click',async()=>{text.value=log.report();text.setSelectionRange(0,0);text.scrollTop=0;try{await navigator.clipboard.writeText(text.value);status.textContent='Copied.';}catch{ text.focus();text.select();let ok=false;try{ok=document.execCommand('copy');}catch{}status.textContent=ok?'Copied.':'Text selected. Press Ctrl+C / Copy to copy manually.';}});
    listen(close,'click',()=>panel.close());
    return {open(){text.value=log.report();status.textContent='';if(!panel.open)panel.showModal();text.setSelectionRange(0,0);text.scrollTop=0;},isOpen:()=>panel.open};
  }
  global.TowerDefenseRunLog={createLog,createPanel};
})(typeof window!=='undefined'?window:globalThis);
