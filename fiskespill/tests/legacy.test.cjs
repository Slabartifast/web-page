const assert=require('assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const {loadGame,simulate}=require('./simulate-career.cjs');
const {A}=loadGame(881);
function atPlaque(s,id){const p=A.LEGACY_PLAQUES.find(p=>p.projectId===id);s.ui.shopBuildingId=null;Object.assign(s.player,{x:p.x,y:p.y+42});return s;}
function state(){const s=A.createInitialState();A.beginCareer(s);s.day=25;s.level=8;s.money=1000000;Object.assign(s.player,{x:2160,y:3325});s.ui.shopBuildingId='workshop';for(const id of ['astrid','ivar','mina'])A.discoverResidentProject(s,id);return atPlaque(s,'atlas');}
const s=state();assert.ok(A.legacyUnlocked(s));s.day=24;assert.ok(!A.contributeToProject(s,'atlas').ok);s.day=25;
Object.assign(s.player,{x:3150,y:3285});s.ui.shopBuildingId='builder';assert.ok(!A.contributeToProject(s,'atlas').ok,'Boatbuilder cannot sell community projects');
Object.assign(s.player,{x:2160,y:3325});s.ui.shopBuildingId='workshop';s.pendingCatch={};assert.ok(!A.contributeToProject(s,'atlas').ok);s.pendingCatch=null;
atPlaque(s,'atlas');
const money=s.money,xp=s.xp,rep=s.reputation,equipment=JSON.stringify(s.equipment);
assert.ok(A.contributeToProject(s,'atlas').ok);assert.equal(s.money,money-10000);
assert.equal(s.xp,xp);assert.equal(s.reputation,rep);assert.equal(JSON.stringify(s.equipment),equipment);
assert.equal(A.ensureLegacyState(s).projects.atlas.paid,10000);
const fish=(id,kind)=>({id,fishId:kind,name:A.FISH[kind].name,weightKg:.3,quality:40,baseSaleValue:10});
s.inventory=[fish('a','abbor'),fish('b','abbor')];s.fishTank=[fish('c','sild')];
assert.ok(A.donateAtlasFish(s,'a').ok);assert.ok(!A.donateAtlasFish(s,'b').ok);assert.equal(s.inventory.length,1);
assert.ok(A.donateAtlasFish(s,'c').ok);assert.equal(s.fishTank.length,0);assert.equal(s.money,money-10000);
for(const p of A.LEGACY_LANDMARKS){s.onBoat=!!p.boat;Object.assign(s.player,{x:p.x,y:p.y});assert.ok(A.canOccupyPoint(A.WORLD,s,p.x,p.y));A.revealWorld(s);A.revealWorld(s);assert.equal(s.legacy.landmarks[p.id].days.length,1);}
s.onBoat=false;delete s.legacy.landmarks.outer_lane;Object.assign(s.player,{x:4610,y:3910});A.revealWorld(s);assert.ok(!s.legacy.landmarks.outer_lane,'Offshore discovery requires a boat');
s.onBoat=true;A.revealWorld(s);s.day++;A.revealWorld(s);assert.equal(s.legacy.landmarks.outer_lane.days.length,2,'Distinct-day visits work within the same explored cell');
const saved=A.hydrateState(JSON.parse(JSON.stringify(s)));assert.equal(JSON.stringify(saved.legacy),JSON.stringify(s.legacy));
assert.equal(saved.money,s.money,'Loading does not pay project rewards');
const old=A.hydrateState({day:30,level:9,money:1234});assert.equal(old.money,1234);assert.equal(old.legacy.trophies.length,0);
const f=atPlaque(state(),'feast'),p=A.ensureLegacyState(f).projects.feast;
f.stats.recipesServed={stekt:1,kokt:1,kaker:1,filet:1,suppe:1};
const good={served:100,avgFood:90,turnedAway:0,withoutFood:0};
A.recordLegacyService(f,good);assert.equal(p.serviceDays.length,0,'Good evenings before funding do not count');
assert.ok(A.contributeToProject(f,'feast',true).ok);
A.recordLegacyService(f,{...good,turnedAway:1});assert.equal(p.serviceDays.length,0);
for(let n=0;n<3;n++){f.day++;A.recordLegacyService(f,good);A.recordLegacyService(f,good);}
assert.equal(p.level,1);assert.equal(f.legacy.trophies.length,1);assert.equal(f.money,970000);
assert.equal(f.reputation,0);assert.equal(f.xp,0,'Completion adds no XP, money or reputation');
assert.equal(p.serviceDays.length,0,'The next stage needs new service');
f.day++;A.recordLegacyService(f,good);assert.equal(p.serviceDays.length,0);
assert.ok(A.contributeToProject(f,'feast',true).ok);for(let n=0;n<3;n++){f.day++;A.recordLegacyService(f,good);}assert.equal(p.level,2);
assert.ok(A.contributeToProject(f,'feast',true).ok);for(let n=0;n<3;n++){f.day++;A.recordLegacyService(f,good);}assert.equal(p.level,3);
assert.ok(!A.contributeToProject(f,'feast').ok);assert.equal(f.legacy.trophies.length,3);
// Eligible endgame fixture: every stage can actually finish and total cash
// removed equals the catalog; no money/XP/stat prizes hide behind completion.
f.journal=Object.fromEntries(Object.keys(A.FISH).map(id=>[id,{count:1}]));
f.legacy.landmarks=Object.fromEntries(A.LEGACY_LANDMARKS.map(p=>[p.id,{day:25,days:Array.from({length:10},(_,i)=>i+25)}]));
const salt=Object.values(A.FISH).filter(p=>p.waterType==='saltvann').slice(0,5).map(p=>p.id);
const fresh=Object.values(A.FISH).filter(p=>p.waterType!=='saltvann').slice(0,7).map(p=>p.id);
f.legacy.projects.atlas.specimens=[...salt,...fresh].map(fishId=>({fishId,weightKg:.3,day:25}));
for(const id of ['atlas','lighthouse'])for(let i=0;i<3;i++){atPlaque(f,id);assert.ok(A.contributeToProject(f,id,true).ok);assert.equal(f.legacy.projects[id].level,i+1);}
assert.equal(f.legacy.trophies.length,9);assert.equal(f.money,100000);assert.equal(A.getLegacySummary(f).spent,900000);
assert.equal(f.xp,0);assert.equal(f.reputation,0);assert.equal(JSON.stringify(f.equipment),equipment);
const free=atPlaque(state(),'lighthouse');free.money=0;free.devFreeUpgrades=true;assert.ok(A.contributeToProject(free,'lighthouse',true).ok);assert.equal(free.money,0);assert.equal(free.legacy.projects.lighthouse.spent,0);assert.equal(free.legacy.projects.lighthouse.level,0);
assert.equal(A.LEGACY_PROJECTS.flatMap(d=>d.costs).reduce((n,x)=>n+x,0),900000);
// Render both locked and funded project pages with actual fish art metadata.
const ui={window:{FjordFritert:A}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/legacyUI.js'),'utf8'),ui);
A.getFishSprite=()=> 'sprite.png';
assert.ok(A.renderLegacyProjects(state(),false,'atlas').includes('data-action="project-fund"'));
assert.ok(!A.renderLegacyProjects(state(),false).includes('data-action="project-fund"'));
const small=state();small.day=1;assert.ok(A.renderLegacyProjects(small,true).includes('åpner fra dag 25'));assert.ok(!A.renderLegacyProjects(small,true).includes('data-action="project-fund"'));
// Paired real-fishing simulation: the sole difference is optional project funding.
const fixture=state();fixture.xp=6000;fixture.money=200000;fixture.equipment.boatLevel=0;
const plain=simulate({seed:872,days:3,initialState:fixture,allowPurchases:false,allowSkills:false,pairedStreams:true});
let spent=0;
const funded=simulate({seed:872,days:3,initialState:fixture,allowPurchases:false,allowSkills:false,pairedStreams:true,onMorning:(a,s)=>{Object.assign(s.player,{x:2160,y:3325});s.ui.shopBuildingId='workshop';atPlaque(s,'lighthouse');const before=s.money;a.contributeToProject(s,'lighthouse');spent+=before-s.money;}});
assert.equal(spent,30000);
for(let i=0;i<3;i++)for(const key of ['caught','revenue','food','reputation','level'])assert.equal(funded.rows[i][key],plain.rows[i][key],key+' cannot improve from project funding');
assert.equal(plain.rows.at(-1).money-funded.rows.at(-1).money,spent);
console.log('Project shop isolation, exact funding, donations, saved landmarks, distinct-day goals, no passive rewards and identical paired fishing/income passed');
