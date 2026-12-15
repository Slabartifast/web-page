const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const c=vm.createContext({window:{},console,Math,Date});
for(const f of ["gameState","spriteData","fishData","maps","worldGeometry","world","shop","player","fishBehavior","fishing","restaurant"])vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert,s=A.createInitialState();
let steps=0;
for(const path of A.WORLD_PATHS)for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8);
 for(let j=0;j<=n;j++){
   const x=a[0]+(b[0]-a[0])*j/n,y=a[1]+(b[1]-a[1])*j/n;
   assert.ok(A.canOccupyPoint(A.WORLD,s,x,y),`Walkable path at ${x.toFixed(0)},${y.toFixed(0)}`);steps++;
 }
}
const river=A.WORLD.waterBodies.find(b=>b.zone==="elvebredden");
for(const [x,y] of river.centerline)assert.ok(A.getWaterBody(x,y),`River stays connected at ${x},${y}`);
const sea=A.WORLD.waterBodies.find(b=>b.coastline);
assert.ok(river.centerline.some(([x,y])=>A.bodyContains(sea,x,y)),"River flows continuously into the fjord");
assert.ok(Math.max(...river.centerline.map(p=>p[0]))-Math.min(...river.centerline.map(p=>p[0]))>900,"River has substantial bends");
assert.ok(A.WORLD.waterBodies.find(b=>b.zone==="fjellvann").w>2500,"Mountain lake follows the larger sketch");
assert.ok(A.canOccupyPoint(A.WORLD,{...s,onBoat:true},A.BOAT_LAUNCH.x,A.BOAT_LAUNCH.y));
assert.ok(!A.canOccupyPoint(A.WORLD,s,A.BOAT_LAUNCH.x,A.BOAT_LAUNCH.y));
console.log(steps+" path samples, connected river, lake layout and boat launch passed");
