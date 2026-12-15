const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const c=vm.createContext({window:{},console,Math,Date});
for(const f of ["gameState","spriteData","fishData","maps","worldGeometry","world","worldMap","shop","player","fishBehavior","fishing","restaurant"])
 vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert;
let s=A.createInitialState();A.beginCareer(s);
assert.equal(s.phase,"day");assert.equal(s.currentMapId,"verden");assert.ok(A.nearHome(s));
assert.ok(A.canOccupyPoint(A.WORLD,s,s.player.x,s.player.y));
assert.equal(A.MAPS.length,1);
s.player.x=2150;s.player.y=2985;
assert.equal(A.getWorldInteraction(s).id,"tackle");
assert.equal(A.nearHome(s),false,"Fiskeutstyr er ikke restaurantinngangen");
const startCells=Object.keys(s.exploredCells).length;
assert.equal(A.isExplored(s,950,550),false);
s.player.x=950;s.player.y=950;A.revealWorld(s);
assert.ok(Object.keys(s.exploredCells).length>startCells);
assert.equal(A.isExplored(s,950,550),true);
const saved=A.hydrateState(JSON.parse(JSON.stringify(s)));
assert.equal(A.isExplored(saved,950,550),true,"Kartutforskning skal overleve lagring");
assert.match(A.renderWorldMap(saved),/mask="url\(#exploredMask\)"/,"Terreng og bygninger skal skjules bak utforskningsmasken");
for(const b of A.BUILDINGS.filter(b=>!b.decorative)){
 s.player.x=b.x;s.player.y=b.y+85;
 assert.ok(A.canOccupyPoint(A.WORLD,s,s.player.x,s.player.y),b.id+" door reachable");
 assert.equal(A.getWorldInteraction(s)?.id,b.id);
}
s.player.x=1000;s.player.y=1000;s.inventory=[{id:"test",weightKg:5,baseSaleValue:500}];
A.endDay(s);assert.equal(s.phase,"evening");assert.equal(s.lastDaySummary.revenue,0);assert.equal(s.inventory.length,0);
A.updateEvening(s,5);A.advanceToNextDay(s);assert.ok(A.nearHome(s));assert.equal(s.dayTimeRemaining,180);
A.endDay(s);assert.equal(s.phase,"restaurant");
const old=A.createInitialState();old.currentMapId="apenthav";old.phase="mapSelect";A.migrateWorld(old);assert.ok(A.nearHome(old));assert.equal(old.phase,"day");
for(const [x,y,id] of [[1400,550,"fjellvann"],[800,2450,"skogstjern"],[1510,1690,"elvebredden"],[2800,3400,"fjordkanten"]]){
 s.fishing.castPoint={x,y};assert.equal(A.getFishingHabitat(s).id,id);
}
s.onBoat=true;s.player.x=2890;s.player.y=3380;
assert.equal(A.getCastContext(s,A.WORLD,0.8).ok,true);
s.onBoat=false;assert.equal(A.canOccupyPoint(A.WORLD,s,1660,1965),true);
assert.equal(A.canOccupyPoint(A.WORLD,s,2890,3460),true,"The drawn pier is walkable");
assert.equal(A.canOccupyPoint(A.WORLD,s,2890,3490),false,"The end of the pier does not extend into the water");
assert.equal(A.canOccupyPoint(A.WORLD,s,3050,3480),false,"Water alongside the pier remains water");
console.log("World flow, doors, migration, habitats and deadline passed");
