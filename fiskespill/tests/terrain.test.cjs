const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const c=vm.createContext({window:{},Math,Date,console});
for(const f of ["gameState","spriteData","fishData","maps","worldGeometry","world","terrain"])vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert;
let samples=0;
for(let y=3;y<4400;y+=19)for(let x=7;x<4800;x+=19){
 assert.equal(A.getTerrainRegion(x,y).water,!!A.getWaterBody(x,y),`Painted water matches fishing/collision at ${x},${y}`);
 samples++;
}
for(const [zone,bank] of [["skogstjern","pond-edge"],["elvebredden","river-edge"],["fjellvann","mountain-edge"]]){
 const body=A.WORLD.waterBodies.find(b=>b.zone===zone);
 const edge=body.points.find(([x,y])=>Math.abs(A.getTerrainRegion(x,y).distance)<.001&&A.getTerrainRegion(x,y).bank===bank);
 assert.ok(edge,zone+" has a correctly painted exposed bank");
}
assert.equal(A.getTerrainRegion(2800,3350).bank,"beach-edge");
assert.ok(A.getTerrainRegion(1080,1000).distance>35,"Lake outlet has no false bank across the river");
assert.ok(A.getTerrainRegion(3550,3400).distance>65,"The coastline rounds the headland");
const s={};
assert.equal(A.getFishingHabitat(s,{x:4300,y:4100}).id,"apenthav");
assert.equal(A.getFishingHabitat(s,{x:3950,y:3000}).id,"dypfjorden");
console.log(samples+" terrain/collision samples, all bank types, connected water and offshore habitat passed");
