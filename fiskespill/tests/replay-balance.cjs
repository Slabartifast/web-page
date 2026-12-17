// Local review utility: pass an exported balance log. No career data is bundled.
const fs=require('fs'),vm=require('vm');
if(!process.argv[2])throw Error('Pass the path to a balance log');
const log=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
const c=vm.createContext({window:{},Math,Date,console,Image:class{}});
for(const f of ['gameState','spriteData','fishData','maps','worldGeometry','world','shop','player','fishBehavior','fishing','restaurant'])vm.runInContext(fs.readFileSync('src/'+f+'.js','utf8'),c);
const A=c.window.FjordFritert,rows=[];
for(const old of log.events.filter(e=>e.type==='evening')){
 const s=A.createInitialState();s.phase='restaurant';s.reputation=old.reputationBefore;
 const last=log.lastDaySummary?.dayNumber===old.day?log.lastDaySummary:null;
 s.equipment.chairsLevel=A.CHAIRS.findLast(c=>2+c.seats<=old.seated)?.level||0;
 s.inventory=last?last.catches.map(f=>({...f})):log.events.filter(e=>e.day===old.day&&e.type==='catch').map((f,i)=>({id:'meal-'+i,fishId:f.fish,name:A.FISH[f.fish].name,weightKg:f.kg,quality:f.quality,taste:50,baseSaleValue:f.value}));
 s.restaurantPlan=Object.fromEntries(s.inventory.map(f=>[f.id,'kaker']));
 const customers=A.CUSTOMERS;
 s.customerMix=Array.from({length:old.arrivals},(_,i)=>customers.find(c=>old.incomeItems[i]?.label.startsWith(c.name+':'))?.id||'lokale');
 A.runRestaurantService(s);const next=s.lastDaySummary;
 rows.push({day:old.day,rawFishRetained:true,previousFood:old.avgFood,food:next.avgFood,previousRevenue:old.revenue,revenue:next.revenue,previousReputationGain:+(old.reputation-old.reputationBefore).toFixed(2),reputationGain:+next.reputationChange.toFixed(2)});
}
console.log(JSON.stringify({note:'Recorded fish and guests, prepared as fishcakes. Early missing taste is estimated at 50. New catch distributions are tested separately.',days:rows},null,2));
