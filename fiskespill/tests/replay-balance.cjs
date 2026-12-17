// Re-evaluate recorded reputation inputs with the game's current calculation.
// Actual guests/food are retained; this is a counterfactual, not a new career.
const fs=require('fs');
const {loadGame}=require('./simulate-career.cjs');
function replay(log){
  if(log.format!=='Fjord & Fritert balanselogg'||!Array.isArray(log.events))throw Error('Expected an exported balance log');
  const {A}=loadGame(),rows=[];let reputation=null,previousDay=0;
  for(const old of log.events.filter(e=>e.type==='evening')){
    const before=old.reputationBefore||0;
    if(reputation===null)reputation=before;
    const missed=log.events.filter(e=>e.type==='missed_home'&&e.day>previousDay&&e.day<=old.day);
    for(const e of missed)reputation=Math.max(0,reputation+(e.change??-.75));
    let inputs=old.reputationInputs;
    if(!inputs){
      if(!(old.version||log.version).includes('coastal-dining-v4'))throw Error('Precise replay requires a v4 or newer balance log');
      const factors=old.reputationFactors||[],value=label=>factors.find(f=>f.label.startsWith(label))?.value||0;
      const exposure=Math.min(1,Math.sqrt(old.served/8));
      inputs={baseFood:old.served?32+before*.48+value('Mat og tilberedning')/(.065*exposure):0,
        preference:exposure?value('Kundenes favoritter')/(.065*exposure):0,
        ambience:0,host:exposure?value('Vertskap og service')/(.035*exposure):0,
        social:exposure?value('Sosial sommerfugl')/(.18*exposure):0,
        socialLevel:+(factors.find(f=>f.label.startsWith('Sosial sommerfugl'))?.label.match(/nivå (\d+)/)?.[1]||0)};
    }
    const result=A.calculateRestaurantReputation({...inputs,before:reputation,served:old.served,turnedAway:old.turnedAway,withoutFood:old.withoutFood});
    reputation=result.reputation;previousDay=old.day;
    rows.push({day:old.day,revenue:old.revenue,served:old.served,turnedAway:old.turnedAway,oldGain:+(old.reputation-before).toFixed(3),newGain:+result.appliedChange.toFixed(3),oldReputation:+old.reputation.toFixed(2),newReputation:+reputation.toFixed(2)});
  }
  const purchases=log.events.filter(e=>e.type==='purchase'&&!e.free);
  const originalGaps=purchases.map((p,i)=>p.day-(purchases[i-1]?.day||0));
  return {version:A.BALANCE_VERSION,note:'Recorded meals and guests retained. V4 inputs are recovered from the unrounded reputation factors; no taste or recipe guesses. Future guest numbers and purchase decisions are not replayed.',observations:{evenings:rows.length,catches:log.events.filter(e=>e.type==='catch').length,purchases:purchases.length,daysBetweenPurchases:originalGaps,recordedReputation:log.reputation,replayedReputation:reputation},days:rows};
}
module.exports={replay};
if(require.main===module){
  if(!process.argv[2])throw Error('Pass the path to an exported balance log');
  const log=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
  console.log(JSON.stringify(replay(log),null,2));
}
