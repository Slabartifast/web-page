// Low-cost late-career analysis. Real fishing/service for the careers; exact
// project API for spending. No made-up extra customers or project revenue.
const fs=require('fs'),{loadGame,simulate,summarize}=require('./simulate-career.cjs');
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const catalog={rod:'RODS',reel:'REELS',line:'LINES',bag:'BAGS',boat:'BOATS',tank:'TANKS',kitchen:'KITCHENS',chairs:'CHAIRS',comfort:'COMFORTS',service:'SERVICE_UPGRADES',wholesale:'WHOLESALE',restaurant:'RESTAURANT_UPGRADES'};
function coreComplete(A,s){return Object.entries(catalog).every(([id,key])=>s.equipment[id+'Level']===A[key].at(-1).level)&&Object.keys(A.BAITS).every(id=>s.ownedBaits[id]);}
function fund(A,s,reserve){
  if(!A.legacyUnlocked(s)||s.money-reserve<10000)return 0;
  const p=A.LEGACY_PROJECTS.find(d=>{const p=s.legacy.projects[d.id];return p.level<3&&p.paid<d.costs[p.level];});
  if(!p)return 0;
  const player={...s.player},building=s.ui.shopBuildingId,boat=s.onBoat;
  Object.assign(s.player,{x:2160,y:3325});s.ui.shopBuildingId='workshop';s.onBoat=false;
  const before=s.money,r=A.contributeToProject(s,p.id);
  Object.assign(s.player,player);s.ui.shopBuildingId=building;s.onBoat=boat;
  if(!r.ok)throw Error(r.message);return before-s.money;
}
function run(seeds=3,days=75){
  const start=performance.now(),results=[];
  for(const pace of ['normal','efficient']){
    const base=[],funded=[],spending=[];
    for(let i=0;i<seeds;i++){
      const seed=1001+i,common={seed,days,pace,pairedStreams:true};
      const off=simulate(common);let paid=0,firstDay=null;
      const on=simulate({...common,onMorning:(A,s)=>{
        if(!coreComplete(A,s))return;
        const n=fund(A,s,Math.max(20000,(s.lastDaySummary?.revenue||0)*3));
        paid+=n;if(n&&!firstDay)firstDay=s.day;
      }});
      for(let d=0;d<days;d++)for(const key of ['revenue','reputation','caught','level'])if(off.rows[d][key]!==on.rows[d][key])throw Error('Projects changed '+key);
      if(JSON.stringify(off.purchases)!==JSON.stringify(on.purchases))throw Error('Optional projects delayed core purchases');
      if(off.rows.at(-1).money-on.rows.at(-1).money!==paid)throw Error('Cash not conserved');
      base.push(off);funded.push(on);spending.push({seed,spent:paid,firstContributionDay:firstDay,corePurchases:on.purchases.length,revenueDifference:0,terminalCash:on.rows.at(-1).money});
    }
    results.push({pace,baseline:summarize(base),funded:summarize(funded),spending});
  }
  const {A}=loadGame();
  // Financing-only horizon from each observed final evening. This does not
  // pretend that the atlas, offshore visits or good-service tasks were done.
  const horizons=results.map(r=>({pace:r.pace,observedEveningKr:r.baseline.finalRevenueMedian,stageCosts:A.LEGACY_PROJECTS.map(p=>({project:p.id,costs:p.costs,eveningsAtObservedIncome:p.costs.map(c=>+(c/Math.max(1,r.baseline.finalRevenueMedian)).toFixed(1))})),all900kEvenings:+(900000/Math.max(1,r.baseline.finalRevenueMedian)).toFixed(1)}));
  return {version:A.BALANCE_VERSION,elapsedSeconds:+((performance.now()-start)/1000).toFixed(2),method:'Same-seed paired real-fishing careers. Optional 10k contributions only after all core gear/bait, keeping three evenings of revenue or 20k in reserve. No simulated side trips or fish donations; unmet field requirements remain unmet. Financing horizons are estimates, not completed project timelines.',results,horizons};
}
module.exports={run,coreComplete,fund};
if(require.main===module){const args=process.argv.slice(2),get=(k,d)=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]||d;const report=run(+get('seeds',3),+get('days',75));const out=get('out','');if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
