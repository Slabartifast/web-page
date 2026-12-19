(function(){
  const A=window.FjordFritert;
  A.renderLegacyProjects=function(s,shop=false,projectId=null){
    const l=A.ensureLegacyState(s),unlocked=A.legacyUnlocked(s),can=!shop&&!!projectId&&unlocked&&A.atProjectPlaque(s,projectId),kr=A.utils.formatKr;
    const total=A.getLegacySummary(s);
    const definitions=A.LEGACY_PROJECTS.filter(d=>!projectId||d.id===projectId);
    const known=definitions.some(d=>A.hasDiscoveredProject(s,d.id));
    const cards=definitions.map(def=>{
      if(!A.hasDiscoveredProject(s,def.id))return `<article class="shop-card legacy-card"><div class="card-head"><h3>${def.name}</h3><span class="tag">???</span></div><p>???</p><small>Spør de lokale.</small></article>`;
      const p=l.projects[def.id],done=p.level===3,cost=def.costs[p.level]||0,left=cost-p.paid;
      const checks=A.getLegacyChecks(s,def.id).map(c=>`<li class="${c.done?'complete':''}">${c.done?'✓':'○'} ${c.label}: ${c.current}/${c.target}</li>`).join('');
      return `<article class="shop-card legacy-card"><div class="card-head"><h3>${def.name}</h3><span class="tag">${p.level}/3</span></div><p>${def.description}</p>${done?`<strong>Fullført: ${def.titles[2]}</strong>`:`<strong>${def.titles[p.level]} · ${kr(cost)}</strong><p>Finansiert: ${kr(p.paid)} / ${kr(cost)}</p><progress max="${cost}" value="${p.paid}" aria-label="Finansiering av ${def.name}"></progress><ul class="legacy-checks">${checks}</ul>${def.id==='feast'?`<small>Tre egne kvelder, hver med minst ${[8,20,50][p.level]} serverte og ${[60,70,80][p.level]} matpoeng. Alle som kommer må få plass og mat.</small>`:''}${can?`<div class="legacy-buttons"><button type="button" class="secondary-button" data-action="project-fund" data-project="${def.id}" ${left<=0?'disabled':''}>Bidra ${kr(Math.min(10000,left))}</button><button type="button" class="primary-button" data-action="project-fund" data-project="${def.id}" data-all="true" ${left<=0?'disabled':''}>Finansier resten</button></div>`:''}`}</article>`;
    }).join('');
    const atlas=l.projects.atlas,showAtlas=(!projectId||projectId==='atlas')&&A.hasDiscoveredProject(s,'atlas');
    const donations=can&&showAtlas&&atlas.level<3&&(atlas.paid||atlas.level)?[...s.inventory,...s.fishTank].filter(f=>!atlas.specimens.some(x=>x.fishId===f.fishId)).map(f=>`<article class="legacy-specimen"><img src="${A.getFishSprite(f.fishId)}" alt=""><span><strong>${f.name}</strong><small>${f.weightKg.toFixed(1)} kg</small></span><button type="button" class="secondary-button" data-action="project-donate" data-fish="${f.id}">Doner</button></article>`).join(''):'';
    const places=definitions.some(d=>['atlas','lighthouse'].includes(d.id)&&A.hasDiscoveredProject(s,d.id))?A.LEGACY_LANDMARKS.filter(p=>!projectId||projectId==='atlas'||['headland','outer_lane'].includes(p.id)).map(p=>`<li>${l.landmarks[p.id]?'✓':'○'} <strong>${p.name}</strong> · ${l.landmarks[p.id]?`besøkt dag ${l.landmarks[p.id].day}`:p.hint}</li>`).join(''):'';
    const trophies=l.trophies.filter(t=>!projectId||t.id===projectId);
    return `${known?`<p>${unlocked?'Bygg noe som varer.':'Bidrag åpner fra dag 25 og fiskernivå 8.'} Fullførte trinn gir hedersmerker og setter spor i bygda. ${!can?'Lever bidrag og fisk ved den tilhørende plaketten på gressletta.':''}</p>${!projectId?`<p class="shop-wallet">${total.stages}/9 trinn · ${kr(total.spent)} bidratt</p>`:''}`:''}${cards}${showAtlas&&atlas.specimens.length?`<article class="shop-card"><h3>Arter i atlaset</h3><p>${atlas.specimens.map(f=>A.FISH[f.fishId].name).join(" · ")}</p></article>`:""}${can&&showAtlas&&atlas.level<3&&(atlas.paid||atlas.level)?`<article class="shop-card"><h3>Doner til artsarkivet</h3><p>Fisken tas fra bag eller tank og kan ikke selges. Bare én av hver art trengs.</p>${donations||'<p>Ingen nye arter i bag eller tank.</p>'}</article>`:''}${places?`<article class="shop-card"><h3>Ut på tur</h3><ul class="legacy-checks">${places}</ul><small>Ytterleden teller én gang per dag. Sett av tid til hjemturen.</small></article>`:''}${trophies.length?`<article class="shop-card"><h3>Hedersmerker</h3>${trophies.map(t=>`<p>◆ ${t.title} · dag ${t.day}</p>`).join('')}</article>`:''}`;
  };
  A.handleProjectClick=function(game,event){
    const b=event.target.closest('[data-action]');if(!b||b.disabled)return false;
    const action=b.dataset.action,s=game.state;
    if(!['project-view','project-fund','project-donate'].includes(action))return false;
    if(action==='project-view'){
      const category=s.phase==='day'?A.BUILDINGS.find(x=>x.id===s.ui.shopBuildingId)?.category:s.ui.shopCategory;
      if(category!=='restaurant')return true;
      s.ui.shopView=b.dataset.view==='projects'?'projects':'shop';game.shopNotice='';
    }else{
      const result=action==='project-fund'?A.contributeToProject(s,b.dataset.project,b.dataset.all==='true'):A.donateAtlasFish(s,b.dataset.fish);
      game.projectNotice=result.message;game.shopNotice=result.message;
      if(result.ok)A.saveGame(s,true);else A.addMessage(s,result.message);
    }
    A.renderUI(game);
    if(action==='project-view'){game.refs.shopPanel.scrollTop=0;game.refs.afterShopPanel.scrollTop=0;}
    return true;
  };
})();
