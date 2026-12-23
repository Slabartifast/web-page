(function(){
 const A=window.FjordFritert;
 const phases=['day','summary','dayReport','afterShop','afterSkills'];
 const number=value=>Math.max(0,Number.isFinite(Number(value))?Number(value):0);
 A.isCareerComplete=s=>A.LEGACY_PROJECTS.every(d=>A.ensureLegacyState(s).projects[d.id].level===3);
 A.checkCareerCompletion=function(s){
  if(!A.isCareerComplete(s))return null;
  const l=A.ensureLegacyState(s);
  if(!l.ending||typeof l.ending!=='object'||!l.ending.stats){
   const best=Object.entries(s.journal||{}).filter(([id,j])=>A.FISH[id]&&Number.isFinite(j.bestWeight)&&j.bestWeight>0).sort((a,b)=>b[1].bestWeight-a[1].bestWeight)[0];
   const trophyDay=Math.max(0,...l.trophies.map(t=>number(t.day)).filter(d=>d<=s.day));
   l.ending={completedDay:trophyDay||s.day,seen:false,stats:{caught:number(s.stats.totalCaught),weight:number(s.stats.totalWeight),species:A.getDiscoveredFishCount(s),served:number(s.stats.totalServed),bestRevenue:number(s.stats.bestDayRevenue),reputation:Math.min(100,number(s.reputation)),largest:best?{fishId:best[0],weightKg:best[1].bestWeight}:null}};
   A.recordBalanceEvent(s,'career_complete',{day:l.ending.completedDay,stages:9});
  }
  return l.ending;
 };
 A.isCareerEndingOpen=s=>!!s.ui.endingOpen&&phases.includes(s.phase)&&A.isCareerComplete(s);
 A.maybeShowCareerEnding=function(s){
  const ending=A.checkCareerCompletion(s);
  if(!ending||ending.seen||s.ui.endingOpen||!phases.includes(s.phase)||s.ui.activePanel||s.pendingCatch||s.fishing.mode!=='idle')return false;
  s.ui.endingOpen=true;return true;
 };
 A.openCareerEnding=function(s){
  if(!A.checkCareerCompletion(s)||!phases.includes(s.phase)||s.pendingCatch||s.fishing.mode!=='idle')return false;
  s.ui.activePanel=null;s.ui.endingOpen=true;return true;
 };
 A.continueAfterCareerEnding=function(s){
  if(!A.isCareerEndingOpen(s))return false;
  A.ensureLegacyState(s).ending.seen=true;s.ui.endingOpen=false;return true;
 };
 A.getCareerEndingHtml=function(s){
  const ending=A.checkCareerCompletion(s);if(!ending)return '';
  const stats=ending.stats,esc=A.escapeStoryText,kr=A.utils.formatKr;
  const largest=stats.largest&&A.FISH[stats.largest.fishId]?A.FISH[stats.largest.fishId].name+' · '+number(stats.largest.weightKg).toFixed(1)+' kg':'Ingen registrert';
  const cards=[['Fullført på dag',ending.completedDay],['Fisk fanget',stats.caught],['Samlet fangst',number(stats.weight).toFixed(1)+' kg'],['Arter oppdaget',stats.species+' / '+Object.keys(A.FISH).length],['Gjester servert',stats.served],['Beste dagsomsetning',kr(stats.bestRevenue)],['Rykte ved målgang',number(stats.reputation).toFixed(1)],['Største fisk',largest]];
  const projects=[['feast','Bygdegildet','Et sted å høre til'],['lighthouse','Kystfyret','Kystens vokter'],['atlas','Fjordatlaset','Fjordens minne']];
  return `<div class="ending-intro"><div><p class="phase-kicker">Fjordbygda takker deg · 9 av 9 prosjekttrinn</p><h1 id="careerEndingTitle">Et sted å høre til</h1><p>Det begynte med ei fiskestang og et lite kjøkken. Nå lyser fyret over fjorden, atlaset tar vare på historiene, og bygda har fått sitt eget gilde.</p><p>Du kom hjem med mer enn fisk.</p></div><img class="ending-lighthouse" src="${A.PROJECT_ART['lighthouse-3']}" alt="Det ferdige Kystfyret"></div><div class="ending-projects">${projects.map(([id,name,title])=>`<div><img src="${A.PROJECT_ART['plaque-'+id]}" alt=""><span><strong>${name}</strong><small>${title}</small></span><span class="ending-check" aria-label="Fullført">✓</span></div>`).join('')}</div><section aria-label="Hilsener fra bygda" class="ending-letters"><blockquote><p>«Det var fisken som fikk folk inn døra. Du fikk dem til å føle seg hjemme.»</p><footer>Astrid</footer></blockquote><blockquote><p>«Du fikk lys på saken. Og denne gangen mener jeg faktisk hele kysten.»</p><footer>Ivar</footer></blockquote><blockquote><p>«Nå finnes bygda både på kartet og i historiene våre. Jeg er litt rørt. Og litt ørret.»</p><footer>Mina</footer></blockquote></section><section aria-labelledby="endingStatsTitle"><h2 id="endingStatsTitle">Karrieren din ved målgang</h2><dl class="ending-stats">${cards.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></section><p class="ending-outro">Hovedhistorien er fullført. Du kan fortsette å fiske, drive restauranten og sette nye rekorder. Fjorden stenger ikke selv om rulleteksten er ferdig.</p><p class="ending-credit">Fjord &amp; Fritert · Takk for at du ga bygda en historie.</p>`;
 };
 A.renderCareerEnding=function(game){
  const s=game.state,refs=game.refs,open=A.isCareerEndingOpen(s);
  refs.careerEndingOverlay.classList.toggle('hidden',!open);refs.gameSurface.inert=open;
  if(open){const html=A.getCareerEndingHtml(s);if(game.endingHtml!==html){refs.careerEndingContent.innerHTML=html;game.endingHtml=html;}}
  if(open&&!game.endingWasOpen){game.endingReturnFocus=document.activeElement;refs.careerEndingContinue.focus?.({preventScroll:true});}
  if(!open&&game.endingWasOpen&&game.endingReturnFocus?.isConnected)game.endingReturnFocus.focus?.({preventScroll:true});
  game.endingWasOpen=open;
 };
})();
