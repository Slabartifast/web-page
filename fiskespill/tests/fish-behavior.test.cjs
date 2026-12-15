const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
let seed=871;const math=Object.create(Math);math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const c=vm.createContext({window:{},Math:math,console});
for(const f of ["gameState","fishData","fishBehavior"])vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert;
function swim(id,fps=60){
 const f={hookedFishId:id};seed=871;A.startFishFight(f,id);
 let low=1,high=0,travel=0,total=0;const positions=[];
 for(let i=0;i<fps*24;i++){
  const previous=f.fishPosition;A.updateFishFight(f,1/fps);
  assert.ok(f.fishPosition>=.06&&f.fishPosition<=.94,id+" within fight track");
  assert.ok(Math.abs(f.fishPosition-previous)<=f.fishSpeed/fps+.00001,id+" moves without teleporting");
  low=Math.min(low,f.fishPosition);high=Math.max(high,f.fishPosition);
  travel+=Math.abs(f.fishPosition-previous);total+=f.fishPosition;
  if(i%fps===0)positions.push(f.fishPosition.toFixed(3));
 }
 return {low,high,travel,mean:total/(fps*24),signature:positions.join(",")};
}
const stats=Object.fromEntries(Object.keys(A.FISH).map(id=>{
 assert.ok(A.FISH_FIGHTS[id],id+" has an explicit profile");return [id,swim(id)];
}));
assert.equal(new Set(Object.values(stats).map(s=>s.signature)).size,Object.keys(A.FISH).length,"Species have distinct trajectories");
assert.ok(stats.laue.mean>.86&&stats.mort.mean>.78,"Cheap fish remain near the bottom");
assert.ok(stats.laue.high-stats.laue.low<.06&&stats.mort.high-stats.mort.low<.12,"Cheap fish are calm");
assert.ok(stats.kveite.travel>stats.laue.travel*20,"Halibut needs much more tracking");
assert.ok(stats.laks.low<.2&&stats.laks.high>.8,"Salmon crosses most of the track");
assert.ok(stats.steinbit.high>.84&&stats.steinbit.low<.3,"Wolffish alternates bottom rests and runs");
for(const id of Object.keys(stats)){
 const slow=swim(id,30),fast=swim(id,120);
 assert.ok(Math.abs(slow.mean-fast.mean)<.035,id+" behaves consistently across frame rates");
}
console.table(Object.fromEntries(Object.entries(stats).map(([id,s])=>[id,{range:+(s.high-s.low).toFixed(2),travel:+s.travel.toFixed(2)}])));
console.log("All 18 species: distinct motion, bottom rests, continuous bursts and frame-rate checks passed");
