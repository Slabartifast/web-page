// Local review utility: pass an exported balance log. No career data is bundled.
const fs=require('fs'),vm=require('vm');
if(!process.argv[2])throw Error('Pass the path to a balance log');
const log=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
const c=vm.createContext({window:{},Math,Date,console,Image:class{}});
for(const f of ['gameState','spriteData','fishData','maps','worldGeometry','world','shop','player','fishBehavior','fishing','restaurant'])vm.runInContext(fs.readFileSync('src/'+f+'.js','utf8'),c);
const A=c.window.FjordFritert,rows=[];let runningReputation=0,lastDay=0;
for(const old of log.events.filter(e=>e.type==='evening')){
 const s=A.createInitialState();s.phase='restaurant';
 const start=log.events.filter(e=>e.day===old.day&&e.type==='day_start').at(-1);
 if(start?.equipment)Object.assign(s.equipment,start.equipment);if(start?.skills)Object.assign(s.skills,start.skills);
 const categories={rod:'rodLevel',reel:'reelLevel',line:'lineLevel',boat:'boatLevel',bag:'bagLevel',tank:'tankLevel',chairs:'chairsLevel',restaurant:'restaurantLevel',service:'serviceLevel',comfort:'comfortLevel',kitchen:'kitchenLevel',wholesale:'wholesaleLevel'};
 for(const event of log.events.filter(e=>e.day===old.day&&e.level))if(categories[event.type])s.equipment[categories[event.type]]=event.level;
 runningReputation=Math.max(0,runningReputation-log.events.filter(e=>e.type==='missed_home'&&e.day>lastDay&&e.day<=old.day).length*.75);
 s.reputation=runningReputation;
 const last=log.lastDaySummary?.dayNumber===old.day?log.lastDaySummary:null;
 s.equipment.chairsLevel=A.CHAIRS.findLast(c=>2+c.seats<=old.seated)?.level||0;
 s.inventory=last?last.catches.map(f=>({...f})):log.events.filter(e=>e.day===old.day&&e.type==='catch').map((f,i)=>({id:'meal-'+i,fishId:f.fish,name:A.FISH[f.fish].name,weightKg:f.kg,quality:f.quality,taste:50,baseSaleValue:f.value}));
 s.restaurantPlan=Object.fromEntries(s.inventory.map(f=>[f.id,'kaker']));
 const customers=A.CUSTOMERS;
 s.customerMix=Array.from({length:old.arrivals},(_,i)=>customers.find(c=>old.incomeItems[i]?.label.startsWith(c.name+':')||c.id==='matnerder'&&old.incomeItems[i]?.label.startsWith('Matnerder:'))?.id||'lokale');
 A.runRestaurantService(s);const next=s.lastDaySummary;
 runningReputation=next.reputation;lastDay=old.day;
 rows.push({day:old.day,rawFishRetained:true,previousFood:old.avgFood,food:next.avgFood,previousRevenue:old.revenue,revenue:next.revenue,previousReputationGain:+(old.reputation-old.reputationBefore).toFixed(2),reputationGain:+next.reputationChange.toFixed(2),reputation:+next.reputation.toFixed(2),upgradeIncome:next.incomeFactors.filter(f=>!['base','wholesale','demand'].includes(f.id))});
}
console.log(JSON.stringify({note:'Recorded fish and guests, prepared as fishcakes. Early missing taste is estimated at 50. New catch distributions are tested separately.',days:rows},null,2));
