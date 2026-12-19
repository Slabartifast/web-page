(function(){
 const A=window.FjordFritert;
 const projectLines={
  astrid:"Jeg drømmer om Bygdegildet! Vi kan finansiere en skikkelig festtradisjon ved gildeplaketten på gressletta. Hvert trinn trenger tre gode serveringskvelder etter finansiering, med nok plass og mat til alle. Plaketten på gressletta viser hva som mangler.",
  ivar:"Kystfyret på Kystodden fortjener å lyse igjen. Besøk odden og før logg fra Ytterleden på ulike dager. Fyrplaketten tar imot bidrag til restaureringen. Se etter fyrplaketten på gressletta mellom verkstedet og båtbyggeren.",
  mina:"Vil du hjelpe med Fjordatlaset? Utforsk landemerker, finn nye fiskearter og doner én fisk av hver art til artsarkivet ved atlasplaketten. Plaketten med boka på gressletta viser hvor langt vi har kommet.",
 };
 const lines={
  astrid:{
   morning:["God morgen! Kaffen bet. Nå venter jeg på fisken.","Mark i tjernet, kaffe i koppen. Ikke bytt om."],
   village:["Gjedda har tenner. Gjeddekaka har folkeskikk.","Dårlig fisk stekt er fortsatt dårlig fisk. Lag kaker!","Flere stoler er fint. Fiskene nekter å stå i kø."],
   forest:["Det er mest småfisk i tjernet. Små gleder passer også i bagen.","Abboren liker sivet. Jeg liker at noen andre rydder det."],
   harbour:["Mark i sjøen? Da rekker du å strikke ei snelle. Prøv reke.","Norskesilden vil bevege seg. Den er ikke et anker."],
   afternoon:["Har du fisk i bagen, eller bare gode forklaringer?","Klokka 18 er en frist, ikke et forslag."],
   home:["Nå går jeg hjem. Middagen lager seg mistenkelig sjelden selv.","Hjem før 18! Fisk lukter ikke mindre av en unnskyldning."],
  },
  ivar:{
   morning:["God morgen. Båten er tett. Det er mer enn jeg kan si om kaffen.","Første robåt er treg. Du rekker å bli kjent med hver bølge."],
   village:["Oppgrader snøret før fisken gjør det om til hyssing.","Jeg handler bare én ting. Det sier jeg i hver butikk."],
   harbour:["Reke og sild funker her. Mark tar stort sett bare ferie.","Sveiv Norskesilden litt inn. Hold knappen tre sekunder når du skal hjem.","Dypere vann gir bedre odds. Ikke en bestilling på kveite.","Store båter har bedre fart. Årene mine har sendt en takk."],
   forest:["Spinneren hører best hjemme i ferskvann. Sveiv litt, så skjer det mer.","Større bag er nyttig. Særlig når historiene dine begynner å veie."],
   afternoon:["Ikke ro lenger ut enn du orker å forklare på vei hjem.","Fangsten er ikke inntekt før du har kommet hjem med den."],
   home:["Nå går jeg hjem. Båtene får klare seg uten tilsyn.","Tre sekunders hold tar inn snøret. Bruk beina resten av veien."],
  },
  mina:{
   morning:["Jeg går skogsrunden. Trærne har alltid tid til en prat.","Mark i tjernet, spinner i bevegelse. Enkel frokost for abboren."],
   village:["Jeg gikk en omvei. Den hadde flere fugler.","Kartet husker veien. Jeg husker hvor jeg satte matpakka. Nesten."],
   forest:["Kast ved siv og sunkne stammer. Fiskene liker møbler.","Ser du en stim? Kast nær den. Ryktene om fisk er mindre nyttige.","Fjellvannet har mer ørret og røye. Turen betales i tid.","Spinneren liker fart i ferskvann. Jeg liker pauser på land.","Ørret i skogstjernet er en overraskelse, ikke en plan."],
   harbour:["Sjøen er fin. Skogen har færre bølger i skoene.","Reke her, mark i tjernet. Fiskene har sine vaner."],
   afternoon:["En fin omvei er fortsatt en omvei når klokka nærmer seg 18.","Husk returen. Skogen deler ikke ut ekstra minutter."],
   home:["Nå hjem. Selv turskoa vil ha fri etter 17.","Ta inn snøret og finn restauranten. Solnedgang betaler dårlig."],
  },
 };
 A.getNearbyResident=function(s){
  if(s.onBoat||s.phase!=="day")return null;
  return (s.residents||[]).filter(r=>!r.hidden&&r.opacity>.5&&Math.hypot(r.x-s.player.x,r.y-s.player.y)<=76&&
   [0,.25,.5,.75,1].every(t=>A.canOccupyPoint(A.WORLD,{onBoat:false},s.player.x+(r.x-s.player.x)*t,s.player.y+(r.y-s.player.y)*t)))
   .sort((a,b)=>Math.hypot(a.x-s.player.x,a.y-s.player.y)-Math.hypot(b.x-s.player.x,b.y-s.player.y))[0]||null;
 };
 A.getResidentInteraction=s=>{const r=A.getNearbyResident(s);return r?{id:"resident:"+r.id,action:"talk",residentId:r.id,name:"Snakk med "+A.VILLAGE_RESIDENTS.find(d=>d.id===r.id).name}:null;};
 A.getResidentDialogue=function(s,id){
  const r=s.residents?.find(r=>r.id===id),bank=lines[id];if(!r||!bank)return null;
  const def=A.LEGACY_PROJECTS?.find(d=>d.residentId===id);
  if(def&&!A.hasDiscoveredProject(s,def.id))return {residentId:id,context:"project",projectId:def.id,line:projectLines[id]};
  const minute=A.getVillageClockMinutes(s);
  const place=r.y<2650&&r.x<2200?"forest":r.y>3200||r.x>3000?"harbour":"village";
  const context=minute>=1020?"home":minute>=960?"afternoon":minute<510?"morning":place;
  s.dialogueCounts ||= {};const key=id+":"+context,count=s.dialogueCounts[key]||0;s.dialogueCounts[key]=count+1;
  if(def&&count>0&&count%3===0)return {residentId:id,context:"project",projectId:def.id,line:projectLines[id]};
  const pool=bank[context];return {residentId:id,context,line:pool[(count+s.day-1)%pool.length]};
 };
 A.startResidentConversation=function(s,id){
  if(s.fishing.mode!=="idle"||s.pendingCatch)return false;
  const nearby=A.getNearbyResident(s);if(!nearby||nearby.id!==id)return false;
  const dialogue=A.getResidentDialogue(s,id);if(!dialogue)return false;
  if(dialogue.projectId)A.discoverResidentProject(s,id);
  s.dialogue=dialogue;s.ui.activePanel="dialogue";
  nearby.facingX=s.player.x-nearby.x;nearby.facingY=s.player.y-nearby.y;nearby.walking=false;
  return true;
 };
})();
