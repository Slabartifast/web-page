(function(){
 const A=window.FjordFritert;
 A.getNearbyResident=function(s){
  if(s.onBoat||s.phase!=="day")return null;
  return (s.residents||[]).filter(r=>!r.hidden&&r.opacity>.5&&Math.hypot(r.x-s.player.x,r.y-s.player.y)<=76&&
   [0,.25,.5,.75,1].every(t=>A.canOccupyPoint(A.WORLD,{onBoat:false},s.player.x+(r.x-s.player.x)*t,s.player.y+(r.y-s.player.y)*t)))
   .sort((a,b)=>Math.hypot(a.x-s.player.x,a.y-s.player.y)-Math.hypot(b.x-s.player.x,b.y-s.player.y))[0]||null;
 };
 A.getResidentInteraction=s=>{const r=A.getNearbyResident(s);return r?{id:"resident:"+r.id,action:"talk",residentId:r.id,name:"Snakk med "+A.VILLAGE_RESIDENTS.find(d=>d.id===r.id).name}:null;};
 const topics=['greeting','smalltalk','project','progress','tips','freshwater','saltwater','cooking','catch','joke','plaque'];
 const defFor=id=>A.LEGACY_PROJECTS.find(d=>d.residentId===id);
 const memory=(s,id)=>{s.residentMemories ||= {};if(!s.residentMemories[id]||typeof s.residentMemories[id]!== 'object')s.residentMemories[id]={};return s.residentMemories[id];};
 const pick=(s,id,topic,pool)=>{s.dialogueCounts ||= {};const key=id+':'+topic,n=Number(s.dialogueCounts[key])||0;s.dialogueCounts[key]=n+1;return pool[(Math.max(0,s.day-1)+n)%pool.length];};
 const recent=s=>{const f=s.recentRecordCatch;return f&&A.FISH[f.fishId]&&Number.isFinite(f.weightKg)&&f.weightKg>0&&f.day<=s.day&&f.day>=s.day-3?f:null;};
 const recordKey=f=>f.fishId+':'+f.day+':'+f.weightKg+':'+f.serial;
 A.escapeStoryText=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 A.rememberResidentRecord=function(s,fish,previousBest){
  if(!A.FISH[fish.fishId]||!Number.isFinite(fish.weightKg)||previousBest<=0||fish.weightKg<=previousBest+1e-8)return false;
  s.recentRecordCatch={fishId:fish.fishId,weightKg:fish.weightKg,day:s.day,serial:(Number(s.recentRecordCatch?.serial)||0)+1};return true;
 };
 A.getResidentDialogueChoices=function(s,id,topic='greeting'){
  const def=defFor(id),known=A.hasDiscoveredProject(s,def.id);
  const choices=[{id:'project',label:known?'Minn meg på '+def.name+'.':'Hva er '+def.name+'?'},{id:'progress',label:'Hvordan går det med bygda?'},{id:'tips',label:'Har du et fisketips?'},{id:'catch',label:'Jeg vil fortelle om fangsten.'},{id:'joke',label:'Kan du en fiskevits?'},{id:'smalltalk',label:'La oss slå av en prat.'}];
  if(['tips','freshwater','saltwater','cooking'].includes(topic))return [{id:'freshwater',label:'Hvordan fisker jeg i ferskvann?'},{id:'saltwater',label:'Hva bør jeg prøve i sjøen?'},{id:'cooking',label:'Hva bør jeg tenke på til middagen?'},...choices.filter(c=>c.id!=='tips')];
  if(['project','plaque'].includes(topic))choices.splice(1,0,{id:'plaque',label:'Hvor leverer jeg bidrag og fisk?'});
  return choices;
 };
 A.getResidentProjectReminder=function(s,id){
  const def=defFor(id),p=A.ensureLegacyState(s).projects[def.id],kr=A.utils.formatKr;
  if(p.level===3)return def.name+' er fullført: '+def.titles[2]+'. '+A.RESIDENT_STORIES[id].stages[3];
  const left=Math.max(0,def.costs[p.level]-p.paid),checks=A.getLegacyChecks(s,def.id).filter(c=>!c.done);
  const funding=left?'Det mangler '+kr(left)+' til «'+def.titles[p.level]+'».':'«'+def.titles[p.level]+'» er finansiert.';
  return funding+' '+(checks.length?'Neste mål: '+checks.slice(0,2).map(c=>c.label.toLowerCase()+' '+c.current+'/'+c.target).join('; ')+'.':'Målene er nådd. Lever resten av bidraget ved plaketten.')+(def.id==='feast'&&left?' Gildekveldene teller først etter at trinnet er fullfinansiert.':'');
 };
 A.getResidentDialogue=function(s,id,topic='greeting'){
  const r=s.residents?.find(r=>r.id===id),bank=A.RESIDENT_STORIES?.[id];if(!r||!bank||!topics.includes(topic))return null;
  const def=defFor(id),p=A.ensureLegacyState(s).projects[def.id],memo=memory(s,id),f=recent(s);
  const minute=A.getVillageClockMinutes(s),place=r.y<2650&&r.x<2200?'forest':r.y>3200||r.x>3000?'harbour':'village';
  const context=minute>=1020?'home':minute>=960?'afternoon':minute<510?'morning':place;
  const label=A.getResidentDialogueChoices(s,id,topic).find(c=>c.id===topic)?.label||({tips:'Har du et fisketips?',progress:'Hvordan går det med bygda?',catch:'Jeg vil fortelle om fangsten.',joke:'Kan du en fiskevits?',smalltalk:'La oss slå av en prat.',plaque:'Hvor leverer jeg bidrag og fisk?'}[topic]||'');
  const result={residentId:id,topic,context,playerLine:topic==='greeting'?'':label,line:''};
  if(topic==='project'){
   result.projectId=def.id;result.line=(p.discovered?'':bank.project+' ')+A.getResidentProjectReminder(s,id);return result;
  }
  if(topic==='plaque'){result.line='De tre plakettene står på gressletta mellom restaurantverkstedet og båtbyggeren. Bruk plaketten for '+def.name+' til å levere bidrag.'+(def.id==='atlas'?' Der donerer du også fisk fra bag eller tank. Donasjonen er permanent.':' Statusen der viser hva som mangler.');return result;}
  if(topic==='tips'){result.line=pick(s,id,'tips',[bank.freshwater[0],bank.saltwater[0],bank.cooking[0]])+' Vil du ha råd om ferskvann, sjøen eller middagen?';return result;}
  if(['freshwater','saltwater','cooking'].includes(topic)){result.line=pick(s,id,topic,bank[topic]);return result;}
  if(topic==='joke'){result.line=pick(s,id,'joke',bank.jokes);return result;}
  if(topic==='catch'||(topic==='greeting'&&f&&memo.recordKey!==recordKey(f)&&!(p.discovered&&p.level>(Number(memo.projectStage)||0)))){
   if(f){result.line='Ny personlig vektrekord på '+A.FISH[f.fishId].name.toLowerCase()+': '+f.weightKg.toFixed(1)+' kg! '+bank.record;result.reaction={kind:'recordKey',value:recordKey(f)};}
   else{const best=Object.entries(s.journal||{}).filter(([fishId,j])=>A.FISH[fishId]&&Number.isFinite(j.bestWeight)&&j.bestWeight>0).sort((a,b)=>b[1].bestWeight-a[1].bestWeight)[0];result.line=best?'Største fisken i dagboka er '+A.FISH[best[0]].name.toLowerCase()+' på '+best[1].bestWeight.toFixed(1)+' kg. '+bank.catch:bank.emptyCatch;}
   return result;
  }
  if((topic==='greeting'||topic==='progress')&&p.discovered&&p.level>(Number(memo.projectStage)||0)){
   result.line=bank.stages[p.level];result.reaction={kind:'projectStage',value:p.level};return result;
  }
  if(topic==='greeting'&&s.equipment.restaurantLevel>1&&s.equipment.restaurantLevel>(Number(memo.restaurantLevel)||0)){
   result.line=bank.restaurant;result.reaction={kind:'restaurantLevel',value:s.equipment.restaurantLevel};return result;
  }
  if(topic==='progress'){
   const stages=A.getLegacySummary(s).stages;
   result.line=stages===9?'Alle bygdeprosjektene er ferdige. Det er litt av en historie du har gitt oss!':p.discovered?A.getResidentProjectReminder(s,id):'Du har oppdaget '+A.getDiscoveredFishCount(s)+' fiskearter og driver restauranten videre. Jeg har også en idé som heter '+def.name+'. Spør meg om den hvis du er nysgjerrig.';
   if(stages<9&&p.discovered)result.line+=' Bygda har fullført '+stages+' av 9 prosjekttrinn.';return result;
  }
  if(topic==='smalltalk'||context==='home'){result.line=pick(s,id,context,A.RESIDENT_SMALLTALK[id][context]);return result;}
  result.line=pick(s,id,'hello',bank.hello);return result;
 };
 A.startResidentConversation=function(s,id,topic='greeting'){
  if(A.isCareerEndingOpen?.(s)||s.fishing.mode!=='idle'||s.pendingCatch)return false;
  const nearby=A.getNearbyResident(s);if(!nearby||nearby.id!==id)return false;
  const dialogue=A.getResidentDialogue(s,id,topic);if(!dialogue)return false;
  if(dialogue.projectId)A.discoverResidentProject(s,id);
  if(dialogue.reaction)memory(s,id)[dialogue.reaction.kind]=dialogue.reaction.value;
  dialogue.choices=A.getResidentDialogueChoices(s,id,topic);s.dialogue=dialogue;s.ui.activePanel='dialogue';
  nearby.facingX=s.player.x-nearby.x;nearby.facingY=s.player.y-nearby.y;nearby.walking=false;return true;
 };
 A.chooseResidentReply=function(s,topic){
  if(s.ui.activePanel!=='dialogue'||!A.RESIDENT_STORIES[s.dialogue?.residentId])return false;
  const choices=s.dialogue.choices||A.getResidentDialogueChoices(s,s.dialogue.residentId,s.dialogue.topic);
  if(!choices.some(c=>c.id===topic))return false;
  return A.startResidentConversation(s,s.dialogue.residentId,topic);
 };
 A.renderResidentDialogue=function(s){
  const d=s.dialogue,person=A.VILLAGE_RESIDENTS.find(r=>r.id===d?.residentId);if(!person)return '';
  const esc=A.escapeStoryText,portrait=A.RESIDENT_ART?.[person.id]?.down?.[0]||'';
  return `<article class="resident-conversation"><img src="${portrait}" alt=""><div><h3>${esc(person.name)}</h3>${d.playerLine?`<p class="dialogue-player"><span>Du:</span> ${esc(d.playerLine)}</p>`:''}<p class="dialogue-response" aria-live="polite">${esc(d.line)}</p>${d.projectId?'<small>Notert under Bygdeprosjekter. Bidrag leveres ved plaketten.</small>':''}</div></article><div class="dialogue-choices" role="group" aria-label="Hva vil du si?">${(d.choices||A.getResidentDialogueChoices(s,person.id)).map(c=>`<button type="button" class="secondary-button" data-dialogue-topic="${c.id}">${esc(c.label)}</button>`).join('')}</div>`;
 };
})();
