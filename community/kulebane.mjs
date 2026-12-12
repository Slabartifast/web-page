import {RULESET} from '../kulebane/physics.mjs?v=4';
// Same anonymous identity, score table and public view as the site's other games.
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const client=createClient('https://ookfvlkdcblftmmbohhg.supabase.co','sb_publishable_rpr8RbqhzM7R0t9EtaUA7Q__4GyJlPJ');
const $=s=>document.querySelector(s),panel=$('#ranking'),list=$('#ranking-list'),status=$('#ranking-status'),form=$('#share-score');
let level=0,request=0;const results=new Map(),num=new Intl.NumberFormat('nb-NO');
const mode=i=>'level-'+String(i+1).padStart(2,'0')+'-'+RULESET;
try{$('#player-name').value=localStorage.getItem('communityPlayerName')||'';}catch{}
async function refresh(){
 const id=++request,index=level;list.textContent='Henter poengtavle …';
 try{
  const {data,error}=await client.from('community_game_leaderboard').select('player_name,score,created_at').eq('game_id','kulebane').eq('mode',mode(index)).order('score',{ascending:false}).order('created_at',{ascending:true}).limit(10);
  if(error)throw error;if(id!==request)return;
  list.replaceChildren();if(!data.length){list.textContent='Ingen resultater ennå. Kanskje ditt blir det første?';return;}
  const ol=document.createElement('ol');data.forEach((row,i)=>{const li=document.createElement('li'),name=document.createElement('span'),score=document.createElement('strong');name.textContent=(i+1)+'. '+row.player_name;score.textContent=num.format(row.score)+' poeng';li.append(name,score);ol.append(li);});list.append(ol);
 }catch{if(id===request)list.textContent='Poengtavlen er utilgjengelig akkurat nå. Prøv å åpne den igjen senere.';}
}
panel.addEventListener('toggle',()=>{if(panel.open)refresh();});
window.addEventListener('kule-level',e=>{level=e.detail;request++;$('#ranking-level').textContent='bane '+(level+1);form.hidden=!results.has(level);status.textContent='';if(panel.open)refresh();});
window.addEventListener('kule-won',e=>{const {index,score}=e.detail;results.set(index,Math.max(results.get(index)||0,score));form.hidden=index!==level;status.textContent='Du kan dele '+num.format(score)+' poeng fra bane '+(index+1)+'.';});
// The game may finish loading this optional online module after a level change.
level=Number(document.querySelector('[data-level][aria-pressed="true"]')?.dataset.level||0);$('#ranking-level').textContent='bane '+(level+1);
if(panel.dataset.result){try{const r=JSON.parse(panel.dataset.result);results.set(r.index,r.score);form.hidden=r.index!==level;}catch{}}
form.addEventListener('submit',async e=>{
 e.preventDefault();const index=level,score=results.get(index),name=$('#player-name').value.trim().replace(/\s+/g,' ').slice(0,20),button=form.querySelector('button');
 if(!score||!name)return;button.disabled=true;status.textContent='Lagrer resultatet …';
 try{
  let {data:{session}}=await client.auth.getSession();let user=session?.user;
  if(!user){const {data,error}=await client.auth.signInAnonymously();if(error)throw error;user=data.user;}
  const {data:old,error:readError}=await client.from('game_scores').select('score').eq('game_id','kulebane').eq('mode',mode(index)).eq('user_id',user.id).maybeSingle();if(readError)throw readError;
  if(old&&old.score>=score){if(level===index)status.textContent='Din tidligere rekord er like god eller bedre.';return;}
  const {error}=await client.from('game_scores').upsert({game_id:'kulebane',mode:mode(index),user_id:user.id,player_name:name,score},{onConflict:'game_id,mode,user_id'});if(error)throw error;
  try{localStorage.setItem('communityPlayerName',name);}catch{}
  if(level===index){status.textContent='Rekorden din er delt!';await refresh();}
 }catch{if(level===index)status.textContent='Kunne ikke dele nå. Resultatet er beholdt mens spillet er åpent. Prøv igjen.';}finally{button.disabled=false;}
});
