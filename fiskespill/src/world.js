(function () {
  const App = window.FjordFritert;
  const oldMaps = App.MAPS;
  const pools = Object.fromEntries(oldMaps.map(m => [m.id, m.fishPool]));
  pools.fjordkanten=[{fishId:"sild",weight:80},{fishId:"hvitting",weight:65},{fishId:"torsk",weight:22},{fishId:"makrell",weight:20},{fishId:"sei",weight:20},{fishId:"lyr",weight:8},{fishId:"steinbit",weight:1}];
  if(!pools.skogstjern.some(e=>e.fishId==="gjedde"))pools.skogstjern=[...pools.skogstjern,{fishId:"gjedde",weight:.8}];
  const coast=App.smoothWorldPoints([[0,3370],[600,3310],[1180,3390],[1750,3350],[2330,3350],[2710,3350],[2830,3350],[2960,3350],[3240,3370],[3500,3260],[3490,2910],[3390,2630],[3070,2430],[2860,2270],[2940,2030],[3170,1890],[3370,1790],[3530,1480],[3470,1200],[3580,900],[3500,550],[3560,0]],false,3);
  const fjord=App.makeWorldPolygon("fjordkanten",[...coast,[4800,0],[4800,4400],[0,4400]]);fjord.coastline=coast;
  App.HOME = { x: 2400, y: 3000 };
  App.BUILDINGS = [
    { id: "restaurant", name: "Fjord & Fritert", x: 2400, y: 2900, sprite: 0, action: "restaurant" },
    { id: "tackle", name: "Fiskeutstyr", x: 2150, y: 2900, sprite: 1, category: "fishing" },
    { id: "bait", name: "Agn og sluk", x: 2640, y: 2900, sprite: 2, category: "bait" },
    { id: "builder", name: "Båtbygger", x: 3150, y: 3200, sprite: 3, category: "boat" },
    { id: "workshop", name: "Restaurantverksted", x: 2160, y: 3240, sprite: 1, category: "restaurant", collisionHalfWidth:104 },
    ...[[1950,2770],[2850,2780],[3100,2920],[1950,3230],[2700,2570]].map(([x,y],i)=>({id:"house"+i,name:"",x,y,sprite:i%4,decorative:true})),
  ];
  App.LEGACY_PLAQUES=[
    {projectId:"feast",x:2410,y:3240},
    {projectId:"lighthouse",x:2560,y:3240},
    {projectId:"atlas",x:2710,y:3240},
  ];
  App.WORLD = {
    id: "verden", name: "Fjordbygda", size: {width:4800,height:4400},
    spawn: App.HOME, difficulty: 1, requiresBoat: false,
    fishPool: Object.values(pools).flat().filter((entry,i,all)=>all.findIndex(e=>e.fishId===entry.fishId)===i),
    palette:{land:"#7fa564",landAlt:"#6f8e59",water:"#6eb6c4",waterDeep:"#244f72"},
    waterBodies:[
      App.makeWorldPolygon("fjellvann",App.smoothWorldPoints([[110,80],[650,35],[1100,100],[1550,45],[2050,100],[2600,100],[2820,290],[2670,540],[2520,770],[2130,865],[1800,1000],[1440,925],[1080,1030],[800,890],[430,990],[130,740],[180,420]],true,3)),
      App.makeWorldPolygon("skogstjern",App.smoothWorldPoints([[300,2240],[520,2110],[830,2120],[1050,2180],[1320,2170],[1630,2085],[1850,2200],[1810,2440],[1690,2630],[1420,2660],[1140,2600],[850,2710],[510,2660],[275,2480]],true,3)),
      App.makeWorldRiver([[1080,970],[760,1150],[640,1310],[930,1430],[1250,1510],[1510,1690],[1640,1910],[1710,2170],[1700,2440],[1690,2640],[1590,2810],[1430,2980],[1250,3450]],[83,76,90,82,94,88,96,104,108,95,84,90,118]),
      fjord,
    ], decor: [],
  };
  App.buildShoreEdges(App.WORLD.waterBodies);
  App.BRIDGES = [{x:1500,y:1910,w:320,h:110},{x:520,y:1210,w:380,h:110}];
  App.DOCK = {x:2890,y:3315};
  App.PIER = {x:2852,y:3270,w:80,h:190};
  App.BOAT_LAUNCH = {x:3040,y:3450};
  App.WORLD_PATHS=[[[1900,3000],[3100,3000],[2900,3300]],
    [[2400,3000],[2510,3000],[2510,2330],[1900,2330]],
    [[2400,2330],[2100,2100],[2100,1965],[1440,1965],[1180,1760],[1000,1620],[820,1570],[470,1480],[450,1180],[600,1070]],
    [[450,1265],[950,1265],[1200,1120]]];
  App.MAPS = [App.WORLD];
  App.getMapById = () => App.WORLD;
  App.ensureUnlockedMaps = () => {};
  App.getWaterBody = (x,y) => App.WORLD.waterBodies.find(b=>App.bodyContains(b,x,y));
  App.isPointInWater = (map,x,y) => !!App.getWaterBody(x,y);
  const onBridge = (x,y) => [...App.BRIDGES,App.PIER].some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
  App.canOccupyPoint = (map,s,x,y) => {
    if(x<16||y<16||x>4784||y>4384) return false;
    if(s.onBoat) return App.isPointInWater(map,x,y);
    // Feet must stay on the deck; an oversized rectangle used to allow walking
    // past the painted end of the pier and onto the sea.
    if(App.isPointInWater(map,x,y)&&!onBridge(x,y)) return false;
    if(App.LEGACY_PLAQUES.some(p=>Math.abs(x-p.x)<25&&y>p.y-17&&y<p.y+7))return false;
    return !App.BUILDINGS.some(b=>x>b.x-(b.collisionHalfWidth||68)&&x<b.x+(b.collisionHalfWidth||68)&&y>b.y-105&&y<b.y+22);
  };
  App.getDepthForBody = (b,x,y,distance) => {
    if(b.zone==="elvebredden")return Math.max(0,distance)*1.3;
    if(b.zone==="fjordkanten")return Math.max(3,Math.min(280,App.distanceToPolyline(b.coastline,x,y)*.45));
    return Math.min(250,Math.max(0,distance)*.95);
  };
  App.getWaterDepth = (map,x,y) => {
    const b=App.getWaterBody(x,y); if(!b) return 0;
    if(b.type==="polygon") return App.getDepthForBody(b,x,y,App.getBodySignedDistance(b,x,y));
    // Distance around the headland is rounded, rather than two crossing bands.
    const dx=Math.max(0,x-3500),dy=Math.max(0,y-3350);
    return Math.max(10,Math.min(280,Math.hypot(dx,dy)*0.45));
  };
  App.getFishingHabitat = (s,point) => {
    const p=point || s.fishing.castPoint || s.player, body=App.getWaterBody(p.x,p.y);
    let zone=body?.zone || "skogstjern";
    if(zone==="fjordkanten"){
      const depth=App.getWaterDepth(App.WORLD,p.x,p.y);
      if(depth>245)zone="apenthav";
      else if(depth>180)zone="dypfjorden";
    }
    return {id:zone, fishPool:pools[zone], difficulty:oldMaps.find(m=>m.id===zone)?.difficulty||1};
  };
  App.nearHome = s => App.getWorldInteraction(s)?.id === "restaurant";
  App.getWorldInteraction = s => {
    const p=s.player,d=App.PIER;
    const pierDistance=Math.hypot(p.x-Math.max(d.x,Math.min(d.x+d.w,p.x)),p.y-Math.max(d.y,Math.min(d.y+d.h,p.y)));
    if((s.onBoat&&pierDistance<180)||(!s.onBoat&&p.x>d.x-20&&p.x<d.x+d.w+20&&p.y>d.y&&p.y<d.y+d.h+15)) return {action:"boat",name:s.onBoat?"Gå i land":"Bruk båten"};
    if(s.onBoat) return null;
    return App.BUILDINGS.filter(b=>!b.decorative&&Math.abs(s.player.x-b.x)<72&&
      s.player.y>b.y+25&&s.player.y<b.y+145)
      .sort((a,b)=>Math.hypot(s.player.x-a.x,s.player.y-a.y-85)-Math.hypot(s.player.x-b.x,s.player.y-b.y-85))[0] || App.getProjectPlaqueInteraction?.(s) || App.getResidentInteraction?.(s) || null;
  };
  App.revealWorld = s => {
    App.discoverLegacyLandmarks?.(s);
    if(s.onBoat && (s.player.x>4550 || s.player.y>4150)) {
      if(!s.stats.boatEdge) {s.stats.boatEdge=true;App.syncQuests(s);}
    }
    if(!s.exploredCells || typeof s.exploredCells!=="object") s.exploredCells={};
    const size=160, cx=Math.floor(s.player.x/size),cy=Math.floor(s.player.y/size);
    if(s._lastExploreCell===cx+","+cy) return;
    s._lastExploreCell=cx+","+cy;
    for(let y=Math.max(0,cy-4);y<=Math.min(27,cy+4);y++)
      for(let x=Math.max(0,cx-4);x<=Math.min(29,cx+4);x++)
        if(Math.hypot((x+.5)*size-s.player.x,(y+.5)*size-s.player.y)<620) s.exploredCells[x+","+y]=true;
  };
  App.isExplored = (s,x,y) => !!s.exploredCells?.[Math.floor(x/160)+","+Math.floor(y/160)];
  App.startWorldDay = s => {
    s.currentMapId="verden"; s.onBoat=false; s.player.x=App.HOME.x;s.player.y=App.HOME.y;
    s.phase="day"; s.ui.activePanel=null;s.fishing=App.createEmptyFishingState();
    App.startResidentDay?.(s);
    App.revealWorld(s);
  };
  App.migrateWorld = s => {
    if(s.currentMapId!=="verden") {
      s.currentMapId="verden";s.player.x=App.HOME.x;s.player.y=App.HOME.y;s.onBoat=false;s.fishing=App.createEmptyFishingState();
    }
    if(s.phase==="mapSelect") App.startWorldDay(s);
    if(!App.canOccupyPoint(App.WORLD,s,s.player.x,s.player.y))App.startWorldDay(s);
    App.revealWorld(s);
    return s;
  };
})();
