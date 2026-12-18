const fs=require('fs');
const {loadGame,simulate,summarize}=require('./simulate-career.cjs');
function compareStrategies({seeds=6,days=30,pace='normal'}={}){
  const strategies=['bottleneck','random','fishing'];
  return {version:loadGame().A.BALANCE_VERSION,days,seeds,pace,skillStrategy:'balanced',results:strategies.map(strategy=>{
    const runs=Array.from({length:seeds},(_,i)=>simulate({seed:1001+i,days,pace,strategy}));
    const counts={};for(const r of runs)for(const p of r.purchases)counts[p.type]=(counts[p.type]||0)+1;
    return {strategy,...summarize(runs),purchasesByCategory:counts};
  })};
}
module.exports={compareStrategies};
if(require.main===module){
  const args=process.argv.slice(2),get=(k,f)=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)||f;
  const seeds=+get('seeds',6),days=+get('days',30),pace=get('pace','normal');
  if(!Number.isInteger(seeds)||seeds<1||seeds>100||!Number.isInteger(days)||days<1||days>120||!['normal','relaxed','efficient'].includes(pace))throw Error('Invalid benchmark options');
  const start=performance.now(),r=compareStrategies({seeds,days,pace});r.elapsedSeconds=+((performance.now()-start)/1000).toFixed(2);
  if(get('out',''))fs.writeFileSync(get('out',''),JSON.stringify(r,null,2)+'\n');
  console.log(JSON.stringify(r,null,2));
}
