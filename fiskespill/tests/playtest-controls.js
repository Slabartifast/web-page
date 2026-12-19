window.FjordFritert.installPlaytest=function(game){
 const A=window.FjordFritert,bar=document.createElement("div");
 bar.style.cssText="position:fixed;top:0;left:0;z-index:10000;background:#203e37;color:white;font:12px sans-serif;padding:5px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:100%";
 bar.innerHTML='<button id="test-tjern">Tjern ved stim</button><button id="test-press">Space</button><label><input type="checkbox" id="test-auto"> Testhånd</label><span id="test-status"></span>';
 document.body.append(bar);
 const mobile=document.createElement('button');mobile.textContent='Mobilkontroller';bar.append(mobile);mobile.onclick=()=>document.body.classList.toggle('phone-controls');
 const intro=document.createElement('button');intro.textContent='Test introduksjon';bar.append(intro);intro.onclick=()=>{game.state.phase='welcome';game.state.ui.activePanel=null;A.renderUI(game);};
 const bag=document.createElement('button');bag.textContent='Test bagplass';bar.append(bag);bag.onclick=()=>{const s=game.state;s.phase='day';s.ui.activePanel=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.equipment.boatLevel=0;s.equipment.bagLevel=1;s.player.x=2400;s.player.y=3000;s.dayTimeRemaining=90;
   const fish=(id,kg,fishId='mort')=>({id,fishId,name:A.FISH[fishId].name,weightKg:kg,quality:30,qualityLabel:'Vanlig',baseSaleValue:8});s.inventory=[fish('bag-one',.25),fish('bag-two',.25),fish('bag-three',.15,'laue')];s.pendingCatch=fish('new-pike',2.7,'gjedde');A.renderUI(game);};
 const dining=document.createElement('button');dining.textContent='Test kundekveld';bar.append(dining);dining.onclick=()=>{const s=game.state;s.phase='restaurant';s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.restaurantOpenedAt=90;s.dailyDemand={fishId:'hvitting',recipeId:'kokt',multiplier:1.12};s.equipment.chairsLevel=2;s.equipment.kitchenLevel=1;s.equipment.serviceLevel=1;s.equipment.restaurantLevel=2;s.skills.social=1;s.skills.kitchen=1;s.skills.commerce=1;s.fishTank=[];s.customerMix=['familier','eldre','matnerder','turister','lokale'];s.inventory=[{id:'dinner-a',fishId:'gjedde',name:'Gjedde',weightKg:1.2,quality:45,taste:50,baseSaleValue:70,qualityLabel:'Fin'},{id:'dinner-b',fishId:'hvitting',name:'Hvitting',weightKg:.8,quality:50,taste:50,baseSaleValue:40,qualityLabel:'Fin'},{id:'dinner-c',fishId:'sild',name:'Sild',weightKg:.2,quality:20,taste:40,baseSaleValue:3,qualityLabel:'Vanlig'}];s.restaurantPlan={'dinner-a':'kaker','dinner-b':'kokt','dinner-c':'stekt'};A.renderUI(game);};
 for(const id of ['astrid','ivar','mina']){
  const meet=document.createElement('button');meet.textContent='Møt '+id;bar.append(meet);
  meet.onclick=()=>{const s=game.state;s.phase='day';s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;A.startResidentDay(s);
   for(let i=0;i<=900;i++){s.dayTimeRemaining=180-i*.1;A.updateResidents(s,.1);}
   const person=s.residents.find(r=>r.id===id);s.player.x=person.x+30;s.player.y=person.y;A.renderUI(game);
  };
 }
 const boat=document.createElement('select'),heading=document.createElement('select'),sail=document.createElement('button');
 boat.setAttribute('aria-label','Testbåt');boat.innerHTML='<option value="1">Robåt</option><option value="2">Motorbåt</option><option value="3">Havkutter</option>';
 heading.setAttribute('aria-label','Båtretning');heading.innerHTML='<option value="down">Sør</option><option value="right">Øst</option><option value="up">Nord</option><option value="left">Vest</option>';
 sail.textContent='Vis båt';bar.append(boat,heading,sail);
 sail.onclick=()=>{const s=game.state;s.phase='day';s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=true;s.equipment.boatLevel=Number(boat.value);s.player.x=4050;s.player.y=3850;s.dayTimeRemaining=180;const d={down:[0,1],right:[1,0],up:[0,-1],left:[-1,0]}[heading.value];s.player.facingX=d[0];s.player.facingY=d[1];A.renderUI(game);};
 const hide=document.createElement("button");hide.textContent="Skjul testknapper";hide.onclick=()=>{bar.hidden=true;bar.style.display="none";};bar.append(hide);
 const evening=document.createElement("button");evening.textContent="Test kveld";bar.append(evening);
 const cooking=document.createElement("button");cooking.textContent="Test tilberedning";bar.append(cooking);
 cooking.onclick=()=>{
   const s=game.state;s.phase="restaurant";s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.restaurantOpenedAt=90;
   s.inventory=Array.from({length:12},(_,i)=>({id:"test-cooking-"+i,fishId:i%2?"roye":"abbor",name:i%2?"Røye":"Abbor",weightKg:.3+i*.1,quality:30+i*4,taste:50,qualityLabel:i<4?"Vanlig":"Fin",baseSaleValue:30+i*5}));
   s.customerMix=Array(8).fill("lokale");s.fishTank=[];s.restaurantPlan={};s.equipment.tankLevel=1;A.renderUI(game);
 };
 const advanced=document.createElement('button');advanced.textContent='Test avansert kjøkken';bar.append(advanced);
 advanced.onclick=()=>{cooking.click();game.state.equipment.kitchenLevel=3;A.renderUI(game);};
 const buyBoat=document.createElement("button");buyBoat.textContent="Test båtkjøp";bar.append(buyBoat);
 buyBoat.onclick=()=>{const s=game.state;s.phase="day";s.ui.activePanel=null;s.ui.shopBuildingId=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.equipment.boatLevel=0;s.devFreeUpgrades=true;s.player.x=3150;s.player.y=3285;s.dayTimeRemaining=180;A.renderUI(game);};
 evening.onclick=()=>{
   const s=game.state;s.phase="restaurant";s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();
   const fish={id:"test-abbor",fishId:"abbor",name:"Abbor",weightKg:2,baseSaleValue:50,quality:55,taste:50,qualityLabel:"Fin"};
   s.inventory=[fish];s.customerMix=["lokale","turister","familier"];s.dayStats.caughtCount=2;s.dayStats.catches=[fish,{...fish,id:"test-mort",fishId:"mort",name:"Mort",weightKg:.4}];s.dayStats.xpGained=80;
   s.restaurantPlan={};A.runRestaurantService(s);
 };
 for(const [id,label]of [['feast','Gildeplakett'],['lighthouse','Fyrplakett'],['atlas','Atlasplakett']]){
  const b=document.createElement('button');b.textContent=label;bar.append(b);
  b.onclick=()=>{const s=game.state,p=A.LEGACY_PLAQUES.find(p=>p.projectId===id);s.phase='day';s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.dayTimeRemaining=180;s.player.x=p.x;s.player.y=p.y+42;A.renderUI(game);};
 }
 const tower=document.createElement('select');tower.setAttribute('aria-label','Fyrtrinn');tower.innerHTML='<option value="">Vis fyret</option>'+[0,1,2,3].map(n=>'<option value="'+n+'">Fyr '+n+'</option>').join('');bar.append(tower);
 const projectFixture=document.createElement('button');projectFixture.textContent='Test prosjektmidler';bar.append(projectFixture);
 projectFixture.onclick=()=>{const s=game.state;s.legacy=null;A.ensureLegacyState(s);s.devFreeUpgrades=false;s.day=25;s.level=8;s.money=150000;s.inventory=[{id:'atlas-test-abbor',fishId:'abbor',name:'Abbor',weightKg:.5,quality:50,qualityLabel:'Fin',baseSaleValue:20}];s.fishTank=[];s.phase='day';s.pendingCatch=null;s.fishing=A.createEmptyFishingState();A.renderUI(game);};
 tower.onchange=()=>{if(tower.value==='')return;const s=game.state;A.ensureLegacyState(s).projects.lighthouse.level=Number(tower.value);s.phase='day';s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.dayTimeRemaining=90;s.player.x=3330;s.player.y=1160;A.renderUI(game);};
 let crossing=false;
 for(const [label,x,y,cross] of [["Gå over bro",1460,1965,true],["Gå til bryggekant",2890,3450,"pier"],["Ved brygga",2890,3315,false],["Ved verksted",2160,3325,false],["Ved båtbygger",3150,3285,false],["Ved fiskeutstyr",2150,2985,false],["Ved agnbutikk",2640,2985,false],["Hjem",2400,3000,false]]){
   const button=document.createElement("button");button.textContent=label;bar.append(button);
   button.onclick=()=>{
     const s=game.state;s.phase="day";s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;s.dayTimeRemaining=180;
     s.player.x=x;s.player.y=y;s.equipment.boatLevel=1;crossing=cross;
   };
 }
 const species=document.createElement("select"),gear=document.createElement("select"),fight=document.createElement("button");
 species.setAttribute("aria-label","Testart");gear.setAttribute("aria-label","Testutstyr");
 species.innerHTML=Object.values(A.FISH).map(f=>'<option value="'+f.id+'">'+f.name+'</option>').join("");
 gear.innerHTML='<option value="1">Startutstyr</option><option value="2">Mellomutstyr</option><option value="3">Godt utstyr</option>';
 fight.textContent="Start fiskekamp";bar.append(species,gear,fight);
 fight.onclick=()=>{
   const s=game.state,id=species.value;
   s.phase="day";s.ui.activePanel=null;s.pendingCatch=null;s.dayTimeRemaining=180;
   s.equipment.rodLevel=Number(gear.value);s.equipment.reelLevel=Number(gear.value)===1?1:3;
   s.fishing=A.createEmptyFishingState();
   const point=A.getFishById(id).waterType==="ferskvann"?id==="laks"?{x:1510,y:1690}:id==="roye"?{x:1400,y:550}:{x:800,y:2450}:A.getFishById(id).coastalStarter?{x:2890,y:3380}:{x:4100,y:3800};
   s.onBoat=A.getFishById(id).waterType==="saltvann";
   s.player.x=s.onBoat?point.x:id==="laks"?1360:id==="roye"?1200:1900;
   s.player.y=s.onBoat?point.y:id==="laks"?1690:id==="roye"?1120:2330;
   s.fishing.castPoint=point;s.fishing.waterDepth=A.getWaterDepth(A.WORLD,point.x,point.y);
   s.fishing.mode="hooking";s.fishing.hookedFishId=id;s.fishing.hookMarker=.5;s.fishing.hookCenter=.5;
   A.handleFishingInput(s,A.WORLD,{interactPressed:true});A.renderUI(game);
 };
 bar.querySelector("#test-tjern").onclick=()=>{
   const s=game.state;
   s.phase="day";s.ui.activePanel=null;s.fishing=A.createEmptyFishingState();s.dayTimeRemaining=180;s.worldTime=4;
   s.pendingCatch=null;s.onBoat=false;s.currentMapId="verden";s.player.x=1900;s.player.y=2330;
   s.fishSchools=null;A.updateFishSchools(s,.05);
   const fish=s.fishSchools.find(f=>f.seed%5<3&&f.x>1500&&f.x<1860&&Math.abs(f.y-2330)<200);
   if(fish){
     let edge=fish.x;while(A.getWaterBody(edge,fish.y)&&edge<2300)edge+=2;
     s.player.x=edge+24;s.player.y=fish.y;
   }
   s.player.facingX=-1;s.player.facingY=0;A.renderUI(game);
 };
 bar.querySelector("#test-press").onclick=()=>{game.input.touchPressed.add("interact");game.input.touchReleased.add("interact");};
 let last=0,previous=0,frameTotal=0,frameCount=0,lastReport=0;
 const diagnostics=document.createElement("span");diagnostics.id="test-diagnostics";bar.append(diagnostics);
 function tick(now){
   if(previous){frameTotal+=now-previous;frameCount++;}previous=now;
   if(now-lastReport>1000){
     const cache=A.getTerrainCacheInfo();
     diagnostics.textContent=Math.round(1000*frameCount/frameTotal)+" FPS · terreng "+cache.chunks+"/"+cache.limit+" · vannrute "+A.getWorldAnimation("sea",game.state.worldTime||0)?.index+" · "+Math.round(game.state.player.x)+","+Math.round(game.state.player.y);
     frameTotal=frameCount=0;lastReport=now;
   }
   const s=game.state,f=s.fishing;
   if(crossing==="pier"){
     game.input.touchHeld.add("down");if(s.player.y>=A.PIER.y+A.PIER.h-2){crossing=false;game.input.touchHeld.delete("down");}
   } else if(crossing&&s.player.x<1860)game.input.touchHeld.add("right");
   else {crossing=false;game.input.touchHeld.delete("right");game.input.touchHeld.delete("down");}
   if(bar.querySelector("#test-auto").checked&&f.mode==="reeling"&&now-last>140){
     last=now;
     if(f.marker+f.markerVelocity*.18>f.fishPosition)game.input.touchHeld.add("interact");
     else game.input.touchHeld.delete("interact");
   } else if(f.mode!=="reeling")game.input.touchHeld.delete("interact");
   const point=f.castPoint;
   let msg=f.mode+" · "+f.progress?.toFixed(2);
   if(point){
     const base=A.getFishChoicesAt(s,point),boosted=A.getCastFishChoices(s,A.WORLD);
     const top=Object.entries(A.getSchoolInfluence(s,point)).sort((a,b)=>b[1]-a[1])[0];
     if(top&&base.some(e=>e.fish.id===top[0])){
       const pct=(entries)=>Math.round(entries.find(e=>e.fish.id===top[0]).weight/entries.reduce((n,e)=>n+e.weight,0)*100);
       msg+=" · "+A.getFishById(top[0]).name+" "+pct(base)+"% → "+pct(boosted)+"%";
     }
   }
   bar.querySelector("#test-status").textContent=msg;
   requestAnimationFrame(tick);
 }requestAnimationFrame(tick);
};
