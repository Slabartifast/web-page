(function(){
  const A=window.FjordFritert;
  A.LEGACY_PROJECTS=[
    {id:"atlas",residentId:"mina",name:"Fjordatlaset",description:"Gi bygda et artsarkiv. Reis ut, finn fisk og avstå noen av fangstene.",costs:[25000,65000,140000],titles:["Kartverksted","Artsgalleri","Fjordens minne"]},
    {id:"lighthouse",residentId:"ivar",name:"Kystfyret",description:"Gjenreis fyret ved Kystodden og før logg fra ytterleden.",costs:[40000,100000,220000],titles:["Lykta tent","Ny linse","Kystens vokter"]},
    {id:"feast",residentId:"astrid",name:"Bygdegildet",description:"Finansier bygdas festtradisjon og vis at kjøkkenet tåler en stor kveld.",costs:[30000,90000,190000],titles:["Bygdas vert","Fjordens festbord","Et sted å høre til"]},
  ];
  A.LEGACY_LANDMARKS=[
    {id:"reed_cove",name:"Sivvika",x:230,y:2370,hint:"Følg skogstjernet mot vest.",line:"Sivvika. Her får selv vinden beskjed om å hviske."},
    {id:"old_falls",name:"Gamlefossen",x:1420,y:1845,hint:"Se etter den gamle elveknekken ved broa.",line:"Gamlefossen. Mye lyd, lite kommunal saksbehandling."},
    {id:"mountain_cairn",name:"Fjellvarden",x:650,y:1060,hint:"Ta stien nordover mot fjellvannet.",line:"Fjellvarden. Utsikten er gratis. Turen kostet litt av dagen."},
    {id:"headland",name:"Kystodden",x:3330,y:1100,hint:"Følg land nordover langs den østlige fjordkanten.",line:"Kystodden. Fyret har hatt en svært lang kaffepause."},
    {id:"outer_lane",name:"Ytterleden",x:4610,y:3910,boat:true,hint:"Seil langt mot sørøst. Husk hjemturen.",line:"Ytterleden. Her ute er det havet som har siste replikk."},
  ];
  const project=id=>A.LEGACY_PROJECTS.find(p=>p.id===id);
  const normalized=new WeakSet();
  A.ensureLegacyState=function(s){
    const l=s.legacy&&typeof s.legacy==="object"?s.legacy:{};
    if(normalized.has(l))return l;
    l.landmarks=l.landmarks||{};l.projects=l.projects||{};
    for(const [id,v] of Object.entries(l.landmarks)){
      if(!A.LEGACY_LANDMARKS.some(p=>p.id===id)||!v||typeof v!=="object"){delete l.landmarks[id];continue;}
      v.days=[...new Set((Array.isArray(v.days)?v.days:[]).filter(Number.isInteger))];
    }
    l.trophies=Array.isArray(l.trophies)?l.trophies:[];
    for(const def of A.LEGACY_PROJECTS){
      const p=l.projects[def.id]||{};
      p.level=Math.max(0,Math.min(3,Math.floor(Number(p.level)||0)));
      p.paid=Math.max(0,Math.min(def.costs[p.level]||0,Number(p.paid)||0));
      p.spent=Math.max(0,Number(p.spent)||0);
      p.specimens=Array.isArray(p.specimens)?p.specimens.filter((f,i,all)=>A.FISH[f.fishId]&&all.findIndex(x=>x.fishId===f.fishId)===i):[];
      p.serviceDays=Array.isArray(p.serviceDays)?[...new Set(p.serviceDays.filter(Number.isInteger))]:[];
      // Preserve access to projects already funded in saves from before discovery.
      p.discovered=!!p.discovered||p.level>0||p.paid>0||p.spent>0||p.specimens.length>0;
      l.projects[def.id]=p;
    }
    normalized.add(l);s.legacy=l;return l;
  };
  A.hasDiscoveredProject=(s,id)=>!!A.ensureLegacyState(s).projects[id]?.discovered;
  A.discoverResidentProject=function(s,residentId){
    const def=A.LEGACY_PROJECTS.find(d=>d.residentId===residentId);
    if(!def||A.hasDiscoveredProject(s,def.id))return false;
    const p=A.ensureLegacyState(s).projects[def.id];p.discovered=true;p.discoveredDay=s.day;
    A.addMessage(s,def.name+" er nå kjent. Les plaketten på gressletta i bygda.");
    return true;
  };
  A.getProjectPlaqueInteraction=function(s){
    if(s.phase!=="day"||s.onBoat)return null;
    const point=A.LEGACY_PLAQUES.filter(p=>Math.hypot(s.player.x-p.x,s.player.y-p.y)<70)
      .sort((a,b)=>Math.hypot(s.player.x-a.x,s.player.y-a.y)-Math.hypot(s.player.x-b.x,s.player.y-b.y))[0];
    if(!point)return null;
    const resident=A.getNearbyResident?.(s);
    if(resident&&Math.hypot(s.player.x-resident.x,s.player.y-resident.y)<Math.hypot(s.player.x-point.x,s.player.y-point.y))return null;
    return {id:"project:"+point.projectId,projectId:point.projectId,action:"project",name:"Les plakett: "+project(point.projectId).name};
  };
  A.legacyUnlocked=s=>!!s.devFreeUpgrades||(s.day>=25&&s.level>=8);
  A.openProjectPlaque=function(s,id){
    if(s.fishing.mode!=="idle"||s.pendingCatch||A.getWorldInteraction(s)?.projectId!==id)return false;
    s.ui.shopBuildingId=null;s.ui.projectPlaqueId=id;s.ui.activePanel="projects";return true;
  };
  A.atProjectPlaque=(s,id)=>s.phase==="day"&&!s.pendingCatch&&s.fishing.mode==="idle"&&A.getWorldInteraction(s)?.projectId===id;
  A.getLegacyChecks=function(s,id){
    const l=A.ensureLegacyState(s),p=l.projects[id];if(!p||p.level>=3)return [];
    const n=p.level,check=(label,current,target)=>({label,current,target,done:current>=target});
    const found=Object.keys(l.landmarks).filter(k=>A.LEGACY_LANDMARKS.some(p=>p.id===k));
    if(id==="atlas")return [
      check("Landemerker besøkt",found.length,[2,4,5][n]),
      check("Arter i dagboka",A.getDiscoveredFishCount(s),[8,14,20][n]),
      check("Ulike arter donert",p.specimens.length,[4,8,12][n]),
      ...(n>0?[check("Saltvannsarter donert",p.specimens.filter(f=>A.FISH[f.fishId].waterType==="saltvann").length,n===1?2:4)]:[]),
      ...(n===2?[check("Gjedde, røye eller mer krevende art donert",p.specimens.filter(f=>A.FISH[f.fishId].qualityTier>=3).length,1)]:[]),
    ];
    if(id==="lighthouse")return [check("Kystodden besøkt",+!!l.landmarks.headland,1),check("Ulike dager ved Ytterleden",l.landmarks.outer_lane?.days?.length||0,[1,4,10][n])];
    return [check("Gode gildekvelder etter finansiering",p.serviceDays.length,3),check("Ulike retter servert",Object.keys(s.stats.recipesServed||{}).length,[3,4,5][n])];
  };
  A.getLegacySummary=function(s){const l=A.ensureLegacyState(s);return {stages:A.LEGACY_PROJECTS.reduce((n,d)=>n+l.projects[d.id].level,0),spent:A.LEGACY_PROJECTS.reduce((n,d)=>n+l.projects[d.id].spent,0),landmarks:Object.keys(l.landmarks).length};};
  A.syncLegacyProjects=function(s){
    const l=A.ensureLegacyState(s);
    for(const def of A.LEGACY_PROJECTS){
      const p=l.projects[def.id];if(p.level>=3||p.paid<def.costs[p.level]||!A.getLegacyChecks(s,def.id).every(c=>c.done))continue;
      const stage=++p.level;p.paid=0;p.serviceDays=[];
      l.trophies.push({id:def.id,stage,day:s.day,title:def.titles[stage-1]});
      A.addMessage(s,`Bygdeprosjekt ferdig: ${def.titles[stage-1]}!`);
      A.recordBalanceEvent(s,"legacy_complete",{project:def.id,stage});
    }
    A.checkCareerCompletion?.(s);
  };
  A.contributeToProject=function(s,id,all=false){
    const def=project(id);if(!def)return {ok:false,message:"Fant ikke prosjektet."};
    if(!A.hasDiscoveredProject(s,id))return {ok:false,message:"Spør de lokale om prosjektet først."};
    if(!A.atProjectPlaque(s,id))return {ok:false,message:"Bidra ved prosjektets plakett."};
    if(!A.legacyUnlocked(s))return {ok:false,message:"Bygdeprosjekter åpner på dag 25 og fiskernivå 8."};
    const p=A.ensureLegacyState(s).projects[id];if(p.level>=3)return {ok:false,message:"Prosjektet er ferdig."};
    const left=def.costs[p.level]-p.paid;if(left<=0)return {ok:false,message:"Finansiert. Nå mangler feltarbeidet."};
    const value=all?left:Math.min(10000,left),cost=s.devFreeUpgrades?0:value;
    if(s.money<cost)return {ok:false,message:`Du trenger ${cost} kr, men har ${Math.round(s.money)} kr.`};
    s.money-=cost;p.paid+=value;p.spent+=cost;
    A.recordBalanceEvent(s,"legacy_funding",{project:id,stage:p.level+1,value,cost,free:!!s.devFreeUpgrades});
    A.syncLegacyProjects(s);return {ok:true,message:`${value} kr satt av til ${def.name}.`};
  };
  A.donateAtlasFish=function(s,fishId){
    if(!A.hasDiscoveredProject(s,"atlas")||!A.atProjectPlaque(s,"atlas")||!A.legacyUnlocked(s))return {ok:false,message:"Lever fisken ved atlasplaketten."};
    const p=A.ensureLegacyState(s).projects.atlas;
    if(p.level>=3||(!p.level&&!p.paid))return {ok:false,message:"Start Fjordatlaset før du donerer fisk."};
    const source=s.inventory.some(f=>f.id===fishId)?s.inventory:s.fishTank;
    const index=source.findIndex(f=>f.id===fishId);if(index<0)return {ok:false,message:"Fisken finnes ikke lenger."};
    const f=source[index];if(p.specimens.some(x=>x.fishId===f.fishId))return {ok:false,message:"Denne arten finnes allerede i atlaset."};
    source.splice(index,1);p.specimens.push({fishId:f.fishId,weightKg:f.weightKg,quality:f.quality,day:s.day});
    A.recordBalanceEvent(s,"legacy_fish_donation",{fish:f.fishId,kg:f.weightKg,quality:f.quality});
    A.syncLegacyProjects(s);return {ok:true,message:`${f.name} donert til atlaset. Den selges ikke til middag.`};
  };
  A.discoverLegacyLandmarks=function(s){
    if(s.phase!=="day")return;
    const l=A.ensureLegacyState(s);
    let changed=false;
    for(const point of A.LEGACY_LANDMARKS){
      if(point.boat&&!s.onBoat||Math.hypot(s.player.x-point.x,s.player.y-point.y)>68)continue;
      let visit=l.landmarks[point.id];
      if(!visit){visit=l.landmarks[point.id]={day:s.day,days:[]};A.addMessage(s,`Oppdaget ${point.name}. ${point.line}`);A.recordBalanceEvent(s,"landmark",{id:point.id});}
      if(!visit.days.includes(s.day)){visit.days.push(s.day);changed=true;}
    }
    if(changed)A.syncLegacyProjects(s);
  };
  A.recordLegacyService=function(s,summary){
    const p=A.ensureLegacyState(s).projects.feast,n=p.level;
    if(n>=3||p.paid<A.LEGACY_PROJECTS.find(d=>d.id==="feast").costs[n])return;
    if(summary.served>=[8,20,50][n]&&summary.avgFood>=[60,70,80][n]&&!summary.turnedAway&&!summary.withoutFood&&!p.serviceDays.includes(s.day))p.serviceDays.push(s.day);
    A.syncLegacyProjects(s);
  };
})();
