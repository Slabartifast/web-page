import {readScores,sendScore} from '../../shared/leaderboards.mjs';
const App=window.FjordFritert;
function snapshot(mode){const s=App.leaderboardState;if(!s)throw new Error('Åpne en karriere først.');if(s.devFreeUpgrades||s.devMode||s.stats.reputationDevUsed)throw new Error('Utviklermodus teller ikke på rekordtavlen.');return Math.round(mode==='reputation'?s.stats.bestReputation||s.reputation||0:s.stats.bestDayRevenue||0);}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='community-request-fish-score')return;
 try{const mode=e.data.mode==='reputation'?'reputation':'standard';parent.postMessage({type:'community-fish-score',name:e.data.name,mode,score:snapshot(mode),devMode:false},location.origin);}catch{parent.postMessage({type:'community-fish-score',devMode:true},location.origin);}
});
function init(){
 const panel=document.createElement('details');panel.id='fish-records';panel.style.cssText='max-width:1000px;margin:16px auto;padding:16px;background:#183039;color:#fff;border-radius:8px';
 panel.innerHTML='<summary>Felles rekordtavler · rykte og dagsomsetning</summary><p>Høyeste rykte beholdes selv om ryktet senere faller. Utviklermodus teller ikke.</p><label>Navn på tavlen <input id="fish-record-name" maxlength="20"></label> <label>Tavle <select id="fish-record-mode"><option value="reputation">Høyeste rykte</option><option value="standard">Beste dagsomsetning</option></select></label> <button id="fish-record-send" type="button">Del rekorden min</button><p id="fish-record-status" role="status"></p><ol id="fish-record-list"></ol>';
 document.body.append(panel);const $=id=>document.getElementById(id),name=$('fish-record-name'),mode=$('fish-record-mode'),status=$('fish-record-status');
 try{name.value=localStorage.getItem('communityPlayerName')||'';}catch{}
 let sent={},sharing=false;
 async function refresh(){try{const rows=await readScores('fiskespill',mode.value);$('fish-record-list').replaceChildren(...rows.map(r=>{const li=document.createElement('li');li.textContent=`${r.player_name}: ${r.score}${mode.value==='reputation'?' i rykte':' kr'}`;return li;}));if(!rows.length)$('fish-record-list').textContent='Ingen rekorder ennå.';}catch{status.textContent='Rekordtavlen er midlertidig utilgjengelig.';}}
 async function share(automatic=false,metric=mode.value){if(sharing)return;sharing=true;try{const score=snapshot(metric);if(automatic&&score<=(sent[metric]||0))return;await sendScore('fiskespill',metric,name.value,score);sent[metric]=score;localStorage.setItem('fish-auto-records','true');status.textContent='Rekord lagret. Nye ryktetopper deles automatisk med dette navnet.';await refresh();}catch(e){if(!automatic)status.textContent=e.message;}finally{sharing=false;}}
 $('fish-record-send').addEventListener('click',()=>share());mode.addEventListener('change',refresh);panel.addEventListener('toggle',()=>{if(panel.open)refresh();});
 setInterval(()=>{try{if(localStorage.getItem('fish-auto-records')==='true'&&name.value.trim())share(true,'reputation');}catch{}},15000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
