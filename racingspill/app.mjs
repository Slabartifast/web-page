import {TRACKS,getTrack} from './tracks.mjs';
import {COLORS,STAT_KEYS,STAT_LABELS,POINT_BUDGET,defaultSettings,sanitizeSettings,validStats,CPU_LEVELS} from './config.mjs?v=3';
import {createRace,stepRace,standings,STEP} from './simulation.mjs?v=3';
import {RaceRenderer,drawCar,drawThumbnail} from './renderer.mjs';
import {RaceInput} from './input.mjs';
import {RaceSound} from './sound.mjs';
import {gameFullscreen} from '../shared/game-fullscreen.mjs';

const $=id=>document.getElementById(id), root=$('game');
root.classList.toggle('embedded',window.parent!==window);
const storageKey='fullgass-3000-v1';
let settings=defaultSettings(),soundEnabled=true;
try {const saved=JSON.parse(localStorage.getItem(storageKey));settings=sanitizeSettings(saved?.settings);if(typeof saved?.sound==='boolean')soundEnabled=saved.sound;}catch{}
let editingPlayer=0,setupStep=0,race=null,view='lobby',lastTime=null,accumulator=0,lastHUD=-1,lastCount=null,wasPhase='countdown',hostActive=true,noticeUntil=0;
const sound=new RaceSound();sound.enabled=soundEnabled;
const renderer=new RaceRenderer($('road'));
const input=new RaceInput($('touch-controls'),{onPause:()=>togglePause()});

function save(){try{localStorage.setItem(storageKey,JSON.stringify({settings,sound:sound.enabled}));}catch{}}
function announce(message){$('status').textContent=message;}
function timeText(seconds,tenths=true){const mins=Math.floor(seconds/60),secs=Math.floor(seconds%60);return `${mins}:${String(secs).padStart(2,'0')}${tenths?'.'+Math.floor(seconds*10)%10:''}`;}
function syncSound(){for(const id of ['sound','lobby-sound']){$(id).textContent=sound.enabled?'Lyd på':'Lyd av';$(id).setAttribute('aria-pressed',String(sound.enabled));}}
function toggleSound(){sound.enabled=!sound.enabled;if(sound.enabled){sound.unlock();sound.beep(440);}syncSound();save();}
syncSound();$('sound').addEventListener('click',toggleSound);$('lobby-sound').addEventListener('click',toggleSound);

function allocated(stats){return STAT_KEYS.reduce((sum,k)=>sum+stats[k],0);}
const presets={balanced:{turn:1,acceleration:1,speed:1},turn:{turn:3,acceleration:0,speed:0},acceleration:{turn:0,acceleration:3,speed:0},speed:{turn:0,acceleration:0,speed:3}};

for(const [i,color] of COLORS.entries()) {
  const button=document.createElement('button');button.type='button';button.className='color-button';button.style.setProperty('--car-color',color.hex);
  button.setAttribute('aria-label',color.name);button.title=color.name;button.dataset.color=i;
  button.addEventListener('click',()=>{settings.cars[editingPlayer].color=i;paintGarage();paintPreview();save();});$('colors').append(button);
}
for(const key of STAT_KEYS) {
  const row=document.createElement('div');row.className='stat-row';
  const label=document.createElement('span');label.className='stat-label';label.textContent=STAT_LABELS[key];row.append(label);
  for(const action of ['minus','pips','plus']) {
    if(action==='pips') {
      const pips=document.createElement('span');pips.className='stat-pips';pips.dataset.statValue=key;pips.setAttribute('role','img');
      for(let i=0;i<3;i++)pips.append(document.createElement('i'));row.append(pips);
    } else {
      const b=document.createElement('button');b.type='button';b.textContent=action==='minus'?'−':'+';b.dataset.stat=key;b.dataset.change=action==='minus'?-1:1;
      b.setAttribute('aria-label',`${action==='minus'?'Senk':'Øk'} ${STAT_LABELS[key].toLowerCase()}`);
      b.addEventListener('click',()=>{const stats=settings.cars[editingPlayer].stats;stats[key]+=Number(b.dataset.change);paintGarage();save();});row.append(b);
    }
  }
  $('stats').append(row);
}
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{
  settings.cars[editingPlayer].stats={...presets[b.dataset.preset]};paintGarage();save();
}));

function paintGarage() {
  const car=settings.cars[editingPlayer],stats=car.stats,color=COLORS[car.color],remaining=POINT_BUDGET-allocated(stats);
  $('car-name').textContent=`SPILLER ${editingPlayer+1}`;$('car-color-name').textContent=color.name;$('car-number').textContent=`0${editingPlayer+1}`;
  const ctx=$('car-preview').getContext('2d');ctx.clearRect(0,0,156,62);drawCar(ctx,{x:78,y:31,angle:0,color:color.hex},{label:false,scale:2.4});
  $('car-step-count').textContent=`Spiller ${editingPlayer+1} av ${settings.players} · velg farge og ferdigheter`;
  $('car-setup-summary').textContent=`${getTrack(settings.track).name} · ${settings.count} biler`;
  $('back-car').textContent=editingPlayer>0?'← Spiller 1':'← Bane';
  document.querySelectorAll('[data-color]').forEach(b=>{
    const c=Number(b.dataset.color);b.setAttribute('aria-pressed',String(c===car.color));
    b.disabled=settings.players===2&&settings.cars[1-editingPlayer].color===c;
  });
  $('points-left').textContent=`${remaining} igjen`;$('points-left').classList.toggle('unspent',remaining>0);
  document.querySelectorAll('[data-stat]').forEach(b=>{const value=stats[b.dataset.stat],delta=Number(b.dataset.change);b.disabled=delta<0?value===0:remaining===0||value===3;});
  document.querySelectorAll('[data-stat-value]').forEach(pips=>{
    const key=pips.dataset.statValue;pips.setAttribute('aria-label',`${STAT_LABELS[key]}: ${stats[key]} av 3`);
    [...pips.children].forEach((pip,i)=>pip.classList.toggle('filled',i<stats[key]));
  });
  document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('active',STAT_KEYS.every(k=>stats[k]===presets[b.dataset.preset][k])));
  const ready=validStats(stats),moreCars=editingPlayer<settings.players-1;
  $('start').disabled=!ready;
  $('start').textContent=moreCars?'SPILLER 2 VELGER BIL ↗':'UT PÅ BANEN ↗';
  $('start-note').textContent=ready?`${settings.players===1?'Du':'Dere'}${settings.count>settings.players?` + ${settings.count-settings.players} databil${settings.count-settings.players===1?'':'er'}`:''} · ${settings.laps} runder`:'Fordel alle tre poengene for hver spiller.';
  document.querySelector('.pit-status').textContent=ready?'KLAR TIL START':'FORDEL POENG';
}

function paintPreview() {
  const track=getTrack(settings.track);
  $('track-description').textContent=track.description;
  document.querySelectorAll('[data-track]').forEach(b=>{const chosen=b.dataset.track===settings.track;b.classList.toggle('selected',chosen);b.setAttribute('aria-pressed',String(chosen));});
}
document.querySelectorAll('[data-track]').forEach(b=>{
  drawThumbnail(b.querySelector('canvas'),getTrack(b.dataset.track));
  b.addEventListener('click',()=>{settings.track=b.dataset.track;paintPreview();save();});
});
$('players').value=settings.players;$('car-count').value=settings.count;$('laps').value=settings.laps;$('difficulty').value=settings.difficulty;
for(const [id,key] of [['players','players'],['car-count','count'],['laps','laps'],['difficulty','difficulty']])$(id).addEventListener('change',()=>{
  settings[key]=key==='difficulty'?$(id).value:Number($(id).value);editingPlayer=Math.min(editingPlayer,settings.players-1);
  if(settings.cars[0].color===settings.cars[1].color)settings.cars[1].color=COLORS.findIndex((_,i)=>i!==settings.cars[0].color);
  paintGarage();paintPreview();paintParticipants();save();
});
function paintParticipants() {
  const count=settings.count-settings.players;
  $('difficulty').disabled=count===0;
  $('cpu-difficulty-note').textContent=count?CPU_LEVELS[settings.difficulty].description:'Ingen databiler i dette løpet.';
  $('participants-summary').textContent=`${settings.players} spiller${settings.players===1?'':'e'}${count?` + ${count} databil${count===1?'':'er'}`:''} · ${settings.laps} runder`;
  $('starting-grid').replaceChildren(...Array.from({length:settings.count},(_,i)=>{
    const car=document.createElement('span');car.className='grid-car';
    car.style.setProperty('--car-color',i<settings.players?COLORS[settings.cars[i].color].hex:COLORS[(i+2)%COLORS.length].hex);
    car.textContent=i<settings.players?`P${i+1}`:'CPU';return car;
  }));
}
function setSetupStep(step,focus=true) {
  setupStep=step;
  document.querySelectorAll('[data-step]').forEach(el=>el.hidden=Number(el.dataset.step)!==step);
  document.querySelectorAll('[data-progress]').forEach(el=>{
    const n=Number(el.dataset.progress);el.classList.toggle('complete',n<step);
    if(n===step)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
  if(step===0)paintParticipants();if(step===1)paintPreview();if(step===2)paintGarage();
  if(focus){$(['participants-title','track-title','car-title'][step]).focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'});}
  notifyHeight();
}
$('next-participants').addEventListener('click',()=>setSetupStep(1));
$('back-participants').addEventListener('click',()=>setSetupStep(0));
$('next-track').addEventListener('click',()=>{editingPlayer=0;setSetupStep(2);});
$('back-car').addEventListener('click',()=>{if(editingPlayer>0){editingPlayer--;setSetupStep(2);}else setSetupStep(1);});
paintGarage();paintPreview();setSetupStep(0,false);

function showView(next) {
  view=next;for(const id of ['lobby','race','results'])$(id).hidden=id!==next;
  root.classList.toggle('in-race',next==='race');
  input.setActive(next==='race'&&race?.phase!=='paused',settings.players);
  notifyHeight();
}
function startRace() {
  if(!settings.cars.slice(0,settings.players).every(c=>validStats(c.stats)))return;
  sound.unlock();save();race=createRace(settings);renderer.reset(race.track);
  accumulator=0;lastTime=null;lastHUD=-1;lastCount=null;noticeUntil=0;
  $('race-track-name').textContent=race.track.name;$('race-distance').textContent=`${settings.laps} RUNDER`;
  $('pause-cover').hidden=true;$('pause').textContent='Ⅱ Pause';
  $('touch-controls').classList.toggle('solo',settings.players===1);
  document.querySelectorAll('[data-control-player]').forEach(el=>{
    const player=Number(el.dataset.controlPlayer);el.hidden=player>=settings.players;
    root.style.setProperty(`--p${player+1}`,COLORS[settings.cars[player].color].hex);
  });
  showView('race');updateHUD();updateBanner();renderer.render(race);$('road').focus({preventScroll:true});
  // Bring the controls into view when the game is embedded in a taller page.
  if(!root.classList.contains('screen-mode'))window.scrollTo({top:0,behavior:'auto'});
  announce('Tre, to, én. Bilen gasser automatisk. Sving venstre eller høyre.');
}
$('start').addEventListener('click',()=>{
  if(!validStats(settings.cars[editingPlayer].stats))return;
  if(editingPlayer<settings.players-1){editingPlayer++;setSetupStep(2);}else startRace();
});
$('rematch').addEventListener('click',startRace);

function togglePause(forcePause=false) {
  if(view!=='race'||!race||race.phase==='finished')return;
  if(race.phase==='paused') {if(forcePause||!hostActive||document.hidden)return;race.phase=wasPhase;$('pause-cover').hidden=true;$('pause').textContent='Ⅱ Pause';input.setActive(true,settings.players);lastTime=null;accumulator=0;$('road').focus({preventScroll:true});}
  else {wasPhase=race.phase;race.phase='paused';$('pause-cover').hidden=false;$('pause').textContent='▶ Fortsett';input.setActive(false);$('resume').focus({preventScroll:true});}
}
$('pause').addEventListener('click',()=>togglePause());$('resume').addEventListener('click',()=>togglePause());
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!e.defaultPrevented&&view==='race'&&race?.phase==='paused') {e.preventDefault();togglePause();}
});
window.addEventListener('blur',()=>togglePause(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)togglePause(true);});

function leaveFullscreen() {
  if(document.fullscreenElement===root)document.exitFullscreen?.().catch(()=>{});
  if(document.webkitFullscreenElement===root)document.webkitExitFullscreen?.();
  root.classList.remove('screen-mode','race-fullscreen');$('race-surface').style.width='';$('race-surface').style.height='';
  $('fullscreen').textContent='⛶ Fullskjerm';$('fullscreen').setAttribute('aria-pressed','false');
}
function toLobby() {input.setActive(false);race=null;editingPlayer=0;leaveFullscreen();showView('lobby');setSetupStep(0);}
for(const id of ['pause-menu','back-to-lobby'])$(id).addEventListener('click',toLobby);
gameFullscreen({root,button:$('fullscreen'),className:'race-fullscreen',stage:$('race-stage'),surface:$('race-surface'),ratio:1.5,status:announce});
function fitRace() {
  if(view!=='race')return;
  const surface=$('race-surface');
  if(root.classList.contains('embedded')&&!root.classList.contains('screen-mode')) {surface.style.width='';surface.style.height='';return;}
  const box=$('race-stage').getBoundingClientRect(),width=Math.min(box.width,box.height*1.5);
  if(width>0){surface.style.width=width+'px';surface.style.height=width/1.5+'px';}
}
new ResizeObserver(fitRace).observe($('race-stage'));
new MutationObserver(()=>requestAnimationFrame(fitRace)).observe(root,{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>document.body.classList.toggle('fullscreen-fallback',root.classList.contains('screen-mode'))).observe(root,{attributes:true,attributeFilter:['class']});

function updateHUD() {
  const order=standings(race);$('race-clock').textContent=timeText(race.time);
  for(let p=0;p<settings.players;p++) {
    const car=race.cars[p],place=order.findIndex(c=>c.id===car.id)+1;
    $(`p${p+1}-position`).textContent=`${place}. plass`;
    $(`p${p+1}-lap`).textContent=car.finished?'I MÅL':`Runde ${Math.min(car.lap+1,settings.laps)}/${settings.laps}`;
  }
  const signature=order.map(c=>`${c.id}:${c.finished}`).join(',');
  if($('standings').dataset.order!==signature) {
    $('standings').dataset.order=signature;$('standings').replaceChildren(...order.map((c,i)=>{
      const li=document.createElement('li');li.classList.toggle('human',c.player!==null);
      li.style.setProperty('--car-color',c.color);const dot=document.createElement('i');
      const name=c.player!==null?`P${c.player+1}`:`${c.id+1}`;li.append(dot,`${i+1}. ${name}${c.finished?' ✓':''}`);li.title=c.name;return li;
    }));
  }
}
function updateBanner() {
  const banner=$('banner');
  if(race.phase==='countdown') {
    const n=Math.max(1,Math.ceil(race.countdown));banner.classList.remove('small-banner');banner.textContent=n;
    if(n!==lastCount) {sound.beep(280,.1,.05);lastCount=n;}
  } else if(race.time<.8) {banner.classList.remove('small-banner');banner.textContent='FULL GASS!';}
  else if(race.time>noticeUntil)banner.textContent='';
}
function showResults() {
  input.setActive(false);leaveFullscreen();const order=standings(race),winner=order[0];
  $('result-title').textContent=winner.finished?`${winner.player!==null?`SPILLER ${winner.player+1}`:winner.name.toUpperCase()} VANT!`:'FOR ET LØP.';
  $('result-subtitle').textContent=`${race.track.name} · ${settings.laps} runder · ${settings.count} biler. ${order.some(c=>!c.finished)?'Biler som ikke rakk målflagget rangeres etter fremdrift.':'Alle bilene er i mål.'}`;
  $('result-rows').replaceChildren(...order.map((c,i)=>{
    const row=document.createElement('tr');row.classList.toggle('result-human',c.player!==null);
    const place=document.createElement('td');place.textContent=`${i+1}.`;
    const name=document.createElement('td'),badge=document.createElement('span');badge.className='result-car';badge.style.setProperty('--car-color',c.color);badge.append(document.createElement('i'),`${c.name} · #${c.id+1}`);name.append(badge);
    const stats=document.createElement('td');stats.className='result-stats';stats.textContent=STAT_KEYS.map(k=>c.stats[k]).join(' / ');
    const time=document.createElement('td');time.textContent=c.finished?timeText(c.finishTime):`${c.lap}/${settings.laps} runder`;
    row.append(place,name,stats,time);return row;
  }));
  showView('results');sound.beep(660,.25,.05,'triangle');$('rematch').focus({preventScroll:true});announce($('result-title').textContent);
}

function frame(timestamp) {
  requestAnimationFrame(frame);
  if(view!=='race'||!race||!hostActive||document.hidden){lastTime=null;return;}
  const elapsed=lastTime===null?0:Math.min((timestamp-lastTime)/1000,.1);lastTime=timestamp;
  if(race.phase!=='paused') {
    accumulator+=elapsed;const values=input.values();
    while(accumulator>=STEP) {
      stepRace(race,values,STEP);renderer.acceptEvents(race.events);
      for(const e of race.events) {
        if(e.type==='go')sound.beep(640,.22,.07);
        if(e.type==='wall'||e.type==='car')sound.collision(e.power);
        if(e.type==='finish'&&race.cars[e.id].player!==null) {noticeUntil=race.time+2;$('banner').classList.add('small-banner');$('banner').textContent=`SPILLER ${race.cars[e.id].player+1} ER I MÅL!`;}
      }
      accumulator-=STEP;if(race.phase==='finished'){showResults();return;}
    }
    updateBanner();
    if(race.time-lastHUD>.1||race.phase==='countdown'){updateHUD();lastHUD=race.time;}
  }
  renderer.render(race,race.phase==='paused'?0:elapsed);
}
requestAnimationFrame(frame);

// The parent page can pause an inactive game tab and fit its iframe to the content.
function notifyHeight(){if(window.parent!==window)window.parent.postMessage({type:'racing-height',height:Math.ceil(root.getBoundingClientRect().height)},location.origin);}
new ResizeObserver(notifyHeight).observe(root);
window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='racing-active')return;
  hostActive=e.data.active===true;if(!hostActive)togglePause(true);lastTime=null;
});
