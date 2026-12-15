(function () {
  const App = window.FjordFritert;
  const oldMaps = App.MAPS;
  const pools = Object.fromEntries(oldMaps.map(m => [m.id, m.fishPool]));
  App.HOME = { x: 2400, y: 3000 };
  App.BUILDINGS = [
    { id: "restaurant", name: "Fjord & Fritert", x: 2400, y: 2900, sprite: 0, action: "restaurant" },
    { id: "tackle", name: "Fiskeutstyr", x: 2150, y: 2900, sprite: 1, category: "fishing" },
    { id: "bait", name: "Agn og sluk", x: 2640, y: 2900, sprite: 2, category: "bait" },
    { id: "builder", name: "Båtbygger", x: 3150, y: 3200, sprite: 3, category: "fishing" },
    { id: "workshop", name: "Restaurantverksted", x: 2160, y: 3150, sprite: 1, category: "restaurant" },
    ...[[1950,2770],[2850,2780],[3100,2920],[1950,3230],[2700,2570]].map(([x,y],i)=>({id:"house"+i,name:"",x,y,sprite:i%4,decorative:true})),
  ];
  App.WORLD = {
    id: "verden", name: "Fjordbygda", size: {width:4800,height:4400},
    spawn: App.HOME, difficulty: 1, requiresBoat: false,
    fishPool: Object.values(pools).flat().filter((entry,i,all)=>all.findIndex(e=>e.fishId===entry.fishId)===i),
    palette:{land:"#7fa564",landAlt:"#6f8e59",water:"#6eb6c4",waterDeep:"#244f72"},
    waterBodies:[
      {type:"ellipse",x:950,y:550,rx:650,ry:340,zone:"fjellvann"},
      {type:"rect",x:1450,y:550,w:200,h:2800,zone:"elvebredden"},
      {type:"ellipse",x:800,y:2450,rx:430,ry:300,zone:"skogstjern"},
      {type:"rect",x:0,y:3350,w:4800,h:1050,zone:"fjordkanten"},
      {type:"rect",x:3500,y:0,w:1300,h:4400,zone:"fjordkanten"},
    ], decor: [],
  };
  App.BRIDGES = [{x:1390,y:2280,w:320,h:110},{x:1390,y:1100,w:320,h:110}];
  App.DOCK = {x:2890,y:3315};
  App.WORLD_PATHS=[[[1900,3000],[3100,3000],[2900,3300]],[[2400,3000],[2400,2330],[1180,2330]],
    [[2400,2330],[2000,1800],[2000,1150],[1350,1150],[1150,930]]];
  App.MAPS = [App.WORLD];
  App.getMapById = () => App.WORLD;
  App.ensureUnlockedMaps = () => {};
  App.getWaterBody = (x,y) => App.WORLD.waterBodies.find(b => b.type === "rect"
    ? x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h
    : ((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2<=1);
  App.isPointInWater = (map,x,y) => !!App.getWaterBody(x,y);
  const onBridge = (x,y) => App.BRIDGES.some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
  App.canOccupyPoint = (map,s,x,y) => {
    if(x<16||y<16||x>4784||y>4384) return false;
    if(s.onBoat) return App.isPointInWater(map,x,y);
    if(App.isPointInWater(map,x,y)&&!onBridge(x,y)) return false;
    return !App.BUILDINGS.some(b=>x>b.x-68&&x<b.x+68&&y>b.y-105&&y<b.y+22);
  };
  App.getWaterDepth = (map,x,y) => {
    const b=App.getWaterBody(x,y); if(!b) return 0;
    if(b.type==="ellipse") return Math.max(0,1-Math.hypot((x-b.x)/b.rx,(y-b.y)/b.ry))*250;
    if(b.zone==="elvebredden") return Math.min(x-b.x,b.x+b.w-x)*1.3;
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
    if(Math.hypot(s.player.x-App.DOCK.x,s.player.y-App.DOCK.y)<145) return {action:"boat",name:s.onBoat?"Gå i land":"Bruk båten"};
    if(s.onBoat) return null;
    return App.BUILDINGS.filter(b=>!b.decorative&&Math.abs(s.player.x-b.x)<72&&
      s.player.y>b.y+25&&s.player.y<b.y+145)
      .sort((a,b)=>Math.hypot(s.player.x-a.x,s.player.y-a.y-85)-Math.hypot(s.player.x-b.x,s.player.y-b.y-85))[0] || null;
  };
  App.revealWorld = s => {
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
    App.revealWorld(s);
  };
  App.migrateWorld = s => {
    if(s.currentMapId!=="verden") {
      s.currentMapId="verden";s.player.x=App.HOME.x;s.player.y=App.HOME.y;s.onBoat=false;s.fishing=App.createEmptyFishingState();
    }
    if(s.phase==="mapSelect") App.startWorldDay(s);
    App.revealWorld(s);
    return s;
  };
})();
