(function(){
  const App=window.FjordFritert;
  const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  const near=(x,y,px,py,r)=>Math.abs(x-px)<r&&Math.abs(y-py)<r;
  function pathDistance(x,y){
    let best=Infinity;
    for(const path of App.WORLD_PATHS) for(let i=1;i<path.length;i++){
      const [ax,ay]=path[i-1],[bx,by]=path[i],dx=bx-ax,dy=by-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      best=Math.min(best,Math.hypot(x-ax-t*dx,y-ay-t*dy));
    }
    return best;
  }
  // Generate scenery once, then bucket it so off-screen details are never drawn.
  const buckets=new Map();
  function add(type,x,y,seed){
    const key=Math.floor(x/400)+","+Math.floor(y/400);
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push({type,x,y,seed,nature:App.getNatureDefinition?.(type,seed,x,y)});
  }

  const clearings=[{x:1900,y:2330,r:95},{x:1100,y:2070,r:80},{x:560,y:2760,r:85}];
  function clear(x,y,margin=75){
    return !App.getWaterBody(x,y)&&pathDistance(x,y)>margin&&
      !App.BUILDINGS.some(b=>Math.hypot(x-b.x,y-b.y)<160)&&
      !clearings.some(c=>Math.hypot(x-c.x,y-c.y)<c.r)&&
      ![[2000,2250],[2000,1300],[2650,3080]].some(([sx,sy])=>Math.abs(x-sx)<140&&Math.abs(y-sy)<75);
  }
  const trees=[];
  const groves=App.FOREST_GROVES=[
    {x:420,y:2070,rx:240,ry:220,n:20},
    {x:830,y:1990,rx:390,ry:155,n:23},
    {x:270,y:2450,rx:160,ry:310,n:18},
    {x:730,y:2860,rx:380,ry:150,n:23},
    {x:1860,y:1430,rx:140,ry:260,n:12},
    {x:3050,y:2280,rx:200,ry:280,n:14},
    {x:2520,y:1630,rx:170,ry:130,n:8},
  ];
  groves.forEach((g,gi)=>{
    for(let i=0;i<g.n*5&&trees.filter(t=>t.g===gi).length<g.n;i++){
      const a=hash(i+gi*100)*Math.PI*2,r=Math.sqrt(hash(i+gi*100+50));
      const x=g.x+Math.cos(a)*r*g.rx,y=g.y+Math.sin(a)*r*g.ry;
      if(!clear(x,y)||trees.some(t=>Math.hypot(x-t.x,y-t.y)<65))continue;
      const seed=i+gi*500;
      trees.push({x,y,g:gi});
      add(gi===4||seed%3===0?"spruce":seed%3===1?"birch":"oak",x,y,seed);
      if(seed%2===0&&clear(x+24,y+18,58))add("fern",x+24,y+18,seed);
      if(seed%7===0)add("mushrooms",x-22,y+20,seed);
      if(seed%5===0&&clear(x-25,y+26,50))add("leaf-litter",x-25,y+26,seed+12000);
      if(seed%11===0&&clear(x+38,y+28,50))add("fallen-branch",x+38,y+28,seed+13000);
    }
  });
  // A small logging clearing, rather than stumps scattered through every meadow.
  [["stump",400,2860],["stump",490,2900],["stump",570,2840],
    ["log",430,2930],["log",530,2950],["fern",360,2820]].forEach(([type,x,y],i)=>add(type,x,y,5000+i));
  // Heather and rocks belong to the mountain shore; flowers to meadow edges.
  for(let i=0;i<65;i++){
    const x=400+hash(i+991)*1350,y=950+hash(i+229)*200;
    if(clear(x,y,90))add(i%3?"heather":"boulder",x,y,i+6100);
  }
  for(const [cx,cy] of [[2100,2160],[2620,2350],[2980,2540]]){
    for(let i=0;i<25;i++){
      const x=cx+(hash(i+cx)-.5)*220,y=cy+(hash(i+cy)-.5)*160;
      if(clear(x,y))add(i%3?"grass":"flowers",x,y,i+cx);
    }
  }
  // Village gardens and shade trees are deliberately placed beside houses.
  [["oak",1850,2940],["birch",2920,2620],["bush",1910,2830],["flowers",2000,2840],
    ["bush",2810,2840],["flowers",2900,2840],["bush",2650,2640]].forEach(([type,x,y],i)=>add(type,x,y,7000+i));
  // Banks use the same curved geometry as collision and fishing.
  for(const body of App.WORLD.waterBodies.filter(b=>b.type==="polygon"&&!b.coastline)){
    let serial=0;
    for(let j=0;j<body.points.length;j++){
      const p=body.points[j],q=body.points[(j+1)%body.points.length],dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1;
      const pieces=Math.max(1,Math.floor(length/100)),nx=dy/length,ny=-dx/length;
      for(let k=0;k<pieces;k++){
        const id=serial++,u=(k+.3)/pieces,x=p[0]+dx*u,y=p[1]+dy*u;
        const ox=x+nx*20,oy=y+ny*20;
        if(App.getWaterBody(ox,oy)||App.BRIDGES.some(b=>ox>b.x-30&&ox<b.x+b.w+30&&oy>b.y-30&&oy<b.y+b.h+30))continue;
        if(id%3!==0)add(body.zone==="fjellvann"?"stone":"reed",ox,oy,id+8000);
        if(body.zone==="skogstjern"&&id%4===0&&App.getWaterBody(x-nx*35,y-ny*35)?.zone==="skogstjern")add("lily",x-nx*35,y-ny*35,id);
      }
    }
  }
  const coast=App.WORLD.waterBodies.find(b=>b.coastline).coastline;
  coast.forEach((p,i)=>{
    if(!i)return;
    const before=coast[i-1],dx=p[0]-before[0],dy=p[1]-before[1],len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;
    if(p[0]>2750&&p[0]<3030&&p[1]>3200)return;
    const x=p[0]+nx*24,y=p[1]+ny*24;
    if(i%3!==0&&clear(x,y,24))add("stone",x,y,i+9200);
    if(i%2===0&&App.getWaterBody(p[0]-nx*55,p[1]-ny*55))add("kelp",p[0]-nx*55,p[1]-ny*55,i);
  });
  // Three purposeful meadow landmarks, with clear routes between them.
  [["picnic",2630,2120],["birch",2530,2060],["bush",2700,2110],
    ["stone-wall",2700,2200],["hay",2900,1810],["fence",2830,1840],
    ["standing-stone",2310,1370],["stone",2355,1390],["stone",2260,1395]]
    .forEach(([type,x,y],i)=>{if(clear(x,y,50))add(type,x,y,11000+i);});
  // A light layer of animated grass follows open land, not water, paths or doors.
  for(let gy=1;gy<45;gy++)for(let gx=1;gx<49;gx++){
    const seed=gx*53+gy*331,x=gx*98+(hash(seed)-.5)*52,y=gy*98+(hash(seed+1)-.5)*52;
    if(clear(x,y,32)&&hash(seed+2)>.22)add("wind-grass",x,y,seed);
  }
  const props=[
    ["bench",2300,3090],["bench",2570,3160],["well",2480,2735],
    ["barrel",2790,3290],["nets",2840,3290],["barrel",2960,3290],
    ["crane",3200,3280],["flag",2910,3240],["flowers",2350,2970],
    ["flowers",2460,2970],["lamp",2310,2970],["lamp",2535,2965],
    ["fence",1960,2860],["fence",2860,2870],["clothes",2780,2660],
  ];
  props.forEach(([type,x,y],i)=>add(type,x,y,3000+i));
  App.getVisibleScenery=(s)=>{
    const out=[],cx=Math.floor(s.player.x/400),cy=Math.floor(s.player.y/400);
    for(let x=cx-2;x<=cx+2;x++)for(let y=cy-2;y<=cy+2;y++)out.push(...(buckets.get(x+","+y)||[]));
    return out;
  };
  const fishImages=new Map();
  function imageFor(id){
    if(!fishImages.has(id)){const img=new Image();img.src=App.getFishSprite(id);fishImages.set(id,img);}
    return fishImages.get(id);
  }
  const fishSpots=[];
  // Anchors are sampled inside the new water outlines, including shallow banks.
  App.WORLD.waterBodies.forEach((body,bi)=>{
    let placed=0;
    for(let i=0;i<900&&placed<36;i++){
      let x=body.x+hash(i+bi*97+40)*body.w,y=body.y+hash(i+bi*191+400)*body.h;
      if(body.centerline){const p=body.centerline[i%body.centerline.length];x=p[0]+(hash(i+40)-.5)*110;y=p[1]+(hash(i+71)-.5)*90;}
      if(!App.bodyContains(body,x,y))continue;
      fishSpots.push({x,y,seed:placed+bi*65});placed++;
    }
  });
  for(const [index,cover] of (App.FISHING_FEATURES||[]).entries())for(let i=0;i<5;i++){
    const x=cover.x+Math.cos(i*2.4)*cover.radius*.45,y=cover.y+Math.sin(i*2.4)*cover.radius*.4;
    if(App.getWaterBody(x,y))fishSpots.push({x,y,seed:1000+index*10+i});
  }
  const fishCache=new Map();
  App.getNaturalFish=(s,time)=>{
    const out=[];
    const gear=[s.equipment.rodLevel,s.equipment.lineLevel,s.equipment.boatLevel,s.activeBaitId,s.skills.casting].join("/");
    for(const a of fishSpots){
      // Stable thinning keeps schools in place while reducing crowding by 36%.
      if(hash(a.seed+810)<.36)continue;
      if(!near(a.x,a.y,s.player.x,s.player.y,750))continue;
      const x=a.x+Math.sin(time*.24+a.seed)*17,y=a.y+Math.cos(time*.18+a.seed)*9;
      const body=App.getWaterBody(x,y);if(!body)continue;
      // A moving fish is selected from the same habitat/depth/equipment weights as a cast here.
      const zone=App.getFishingHabitat(s,{x,y}).id;
      const depthBand=Math.floor(App.getWaterDepth(App.WORLD,x,y)/20);
      const key=a.seed+"/"+zone+"/"+depthBand+"/"+gear;
      let id=fishCache.get(key);
      if(!id){
        const choices=App.getFishChoicesAt(s,{x,y}),total=choices.reduce((n,e)=>n+e.weight,0);
        let roll=hash(a.seed+47)*total;
        for(const e of choices){roll-=e.weight;if(roll<=0){id=e.fish.id;break;}}
        if(!id)continue;
        if(fishCache.size>1200)fishCache.clear();
        fishCache.set(key,id);
      }
      const pulse=Math.sin(time*.53+a.seed*1.9);
      const opacity=Math.max(0,(pulse-.28)/.72)*.25;
      const species=App.getFishById(id),range=species.weightRangeKg;
      const visualWeightKg=range[0]+(range[1]-range[0])*Math.pow(hash(a.seed+89),2.8)*.35;
      out.push({x,y,id,seed:a.seed,opacity,visualWeightKg,heading:Math.cos(time*.24+a.seed)>=0?1:-1});
    }
    return out;
  };
  App.getAmbientFish=(s,time)=>App.getNaturalFish(s,time);
  const environmentImages=new Map();
  const environmentSizes={spruce:[86,112],birch:[82,114],oak:[108,108],bush:[42,38],fern:[34,30],flowers:[30,36],reed:[29,38],stump:[34,32],log:[58,36],boulder:[49,43],fence:[65,50],bench:[56,48]};
  function drawSprite(ctx,d,t){
    if(d.nature&&App.drawNatureSprite?.(ctx,d,t))return true;
    if(d.type==="wind-grass"){
      const frame=App.getWorldAnimation?.("grass",t,d.seed%4+Math.floor(d.x/230));
      if(!frame)return true;
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=.85;
      const size=30+d.seed%15;ctx.drawImage(frame.img,d.x-size/2,d.y-size*.82,size,size);ctx.restore();return true;
    }
    if(d.type==="stone"||d.type==="boulder"){
      const variants=["rock-moss","rock-slate","rock-pebbles","rock-split"];
      const width=(d.type==="stone"?30:44)+(d.seed%4)*5;
      if(App.drawWorldProp?.(ctx,variants[d.seed%4],d.x,d.y,width,.9))return true;
    }
    if(["picnic","hay","standing-stone","stone-wall"].includes(d.type))return App.drawWorldProp?.(ctx,d.type,d.x,d.y,d.type==="picnic"?85:d.type==="standing-stone"?50:75,.92);
    const type=d.type==="stone"?"boulder":d.type==="heather"?"flowers":d.type;
    if(!App.ENV_ART?.[type])return false;
    if(!environmentImages.has(type)){const img=new Image();img.src=App.ENV_ART[type];environmentImages.set(type,img);}
    const img=environmentImages.get(type);if(!img.complete||!img.naturalWidth)return false;
    const [w,h]=environmentSizes[type];
    ctx.save();ctx.translate(Math.round(d.x),Math.round(d.y));ctx.imageSmoothingEnabled=false;
    if(["spruce","birch","oak","flowers","reed","fern","bush"].includes(type))ctx.rotate(Math.sin(t*.8+d.seed)*.012);
    ctx.drawImage(img,-w/2,-h+7,w,h);ctx.restore();return true;
  }
  function detail(ctx,d,t){
    if(drawSprite(ctx,d,t))return;
    const {x,y,type,seed}=d,w=Math.sin(t*1.1+seed)*2;
    ctx.save();ctx.translate(Math.round(x),Math.round(y));
    if(type==="flowers"||type==="heather"||type==="grass"||type==="fern"||type==="reed"||type==="kelp"){
      const count=type==="fern"?7:3+seed%3;
      for(let i=0;i<count;i++){
        ctx.strokeStyle=type==="kelp"?"#326b5a":type==="heather"?"#78834d":"#537346";ctx.lineWidth=type==="reed"?2:3;
        const height=type==="reed"||type==="kelp"?18+hash(seed*9+i)*17:8+hash(seed+i)*11;
        ctx.beginPath();ctx.moveTo(i*4-8,3);ctx.quadraticCurveTo(i*4-8+w, -height/2,i*4-7+w,-height);ctx.stroke();
        if(type==="flowers"||type==="heather"){ctx.fillStyle=["#e8ce72","#c591b0","#eadbc2"][seed%3];ctx.fillRect(i*4-9+w,-height-2,4,4);}
        if(type==="reed"){ctx.fillStyle="#8d6943";ctx.fillRect(i*4-8+w,-height-7,3,8);}
        if(type==="fern"){ctx.fillStyle="#648b4b";ctx.fillRect(i*4-12+w,-height+4,8,3);}
      }
    }else if(type==="bush"||type==="pine"){
      ctx.fillStyle="#355b40";ctx.fillRect(-13,-12,26,16);ctx.fillStyle="#5c8048";ctx.fillRect(-10+w,-17,20,14);
      ctx.fillStyle=seed%2?"#99a15c":"#b58c76";ctx.fillRect(-6+w,-13,3,3);ctx.fillRect(7+w,-9,3,3);
    }else if(type==="stone"||type==="boulder"){
      const k=type==="boulder"?2:1;
      ctx.scale(k,k);ctx.fillStyle="#65746c";ctx.fillRect(-10,-8,20,10);ctx.fillStyle="#9a9f87";ctx.fillRect(-7,-12,13,7);ctx.fillStyle="#c1c0a1";ctx.fillRect(-5,-12,6,2);
    }else if(type==="stump"||type==="log"){
      ctx.fillStyle="#6c5039";ctx.fillRect(-9,-9,type==="log"?34:18,12);ctx.fillStyle="#ad8c5e";ctx.fillRect(-7,-11,14,5);ctx.fillStyle="#567648";ctx.fillRect(10,-10,9,4);
    }else if(type==="mushrooms"){
      for(let i=0;i<3;i++){ctx.fillStyle="#d1bf94";ctx.fillRect(i*6-8,-4-i,2,7);ctx.fillStyle="#a7644a";ctx.fillRect(i*6-11,-7-i,8,4);}
    }else if(type==="lily"){
      ctx.fillStyle="#42775b";ctx.beginPath();ctx.ellipse(0,w*.3,12,6,0,.4,Math.PI*2);ctx.fill();ctx.fillStyle="#dec6d0";ctx.fillRect(-2,-4,5,4);
    }else if(type==="foam"){
      ctx.globalAlpha=.18+.13*Math.sin(t+seed);ctx.fillStyle="#e3e8c7";ctx.fillRect(-15,Math.sin(t*.6+seed)*3,30,2);
    }else if(type==="bench"||type==="fence"){
      ctx.fillStyle="#73543b";ctx.fillRect(-24,-10,48,5);ctx.fillRect(-24,0,48,5);ctx.fillRect(-20,-12,4,25);ctx.fillRect(16,-12,4,25);
    }else if(type==="barrel"||type==="well"){
      ctx.fillStyle=type==="well"?"#85877a":"#956b40";ctx.fillRect(-12,-18,24,22);ctx.fillStyle="#505f5b";ctx.fillRect(-12,-14,24,3);ctx.fillRect(-12,-2,24,3);
      if(type==="well"){ctx.fillStyle="#344f55";ctx.fillRect(-8,-17,16,7);}
    }else if(type==="lamp"){
      ctx.fillStyle="#5e573e";ctx.fillRect(-2,-34,4,36);ctx.fillStyle="#e3cd82";ctx.fillRect(-6,-40,12,10);ctx.fillStyle="#fff0bb";ctx.fillRect(-3,-38,6,6);
    }else if(type==="flag"||type==="clothes"){
      ctx.fillStyle="#776544";ctx.fillRect(-2,-45,3,46);ctx.fillRect(type==="flag"?-2:48,-45,3,46);
      ctx.strokeStyle="#796548";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(50,-40);ctx.stroke();
      const colors=["#c37a50","#e0d8bd","#6d9294"];for(let i=0;i<(type==="flag"?1:3);i++){ctx.fillStyle=colors[i];ctx.fillRect(3+i*15,-40+w,12,17);}
    }else if(type==="nets"){
      ctx.strokeStyle="#9ba58b";ctx.lineWidth=1;for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(-18+i*6,-20);ctx.lineTo(-18+i*6,10);ctx.stroke();ctx.beginPath();ctx.moveTo(-18,-20+i*6);ctx.lineTo(18,-20+i*6);ctx.stroke();}
    }else if(type==="crane"){
      ctx.strokeStyle="#826646";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(0,-45);ctx.lineTo(35,-45);ctx.stroke();
      ctx.strokeStyle="#4f615d";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(32,-45);ctx.lineTo(32+w,-10);ctx.stroke();
    }
    ctx.restore();
  }
  App.drawWorldLife=(ctx,s,time)=>{
    for(const d of App.getVisibleScenery(s)) detail(ctx,d,time);
    App.drawFishingFeatures?.(ctx,s,time);
    for(const a of App.getAmbientFish(s,time)){
      if(a.opacity<.025)continue;
      const img=imageFor(a.id);if(!img.complete||!img.naturalWidth)continue;
      ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.heading,1);ctx.globalAlpha=a.opacity;
      ctx.rotate(Math.sin(time*3+a.seed)*(a.reacting?.08:.04));
      const stretch=1+Math.sin(time*(a.reacting?9:4)+a.seed)*.055;
      ctx.scale(stretch,1/stretch);ctx.imageSmoothingEnabled=false;
      const size=App.getAmbientFishSize(a,img);
      ctx.drawImage(img,-size.width/2,-size.height/2,size.width,size.height);
      for(let i=1;i<(a.count||1);i++){
        ctx.globalAlpha=a.opacity*.7;
        ctx.drawImage(img,-size.width/2-i*13,-size.height/2+(i%2?10:-9),size.width*.75,size.height*.75);
      }
      ctx.restore();
    }
    // Small wildlife: butterflies in meadows and gulls above the harbour.
    for(let i=0;i<10;i++){
      const x=2040+i*80+Math.sin(time*.4+i)*18,y=2680+(i%3)*75+Math.cos(time*.6+i)*13;
      if(!near(x,y,s.player.x,s.player.y,700))continue;
      ctx.fillStyle=i%2?"#ddbf72":"#d3b0b1";const wing=2+Math.abs(Math.sin(time*7+i))*3;
      ctx.fillRect(x-wing,y,wing,3);ctx.fillRect(x+2,y,wing,3);
    }
    for(let i=0;i<4;i++){
      const x=2850+Math.sin(time*.08+i)*180,y=3330+Math.cos(time*.09+i)*90;
      if(!near(x,y,s.player.x,s.player.y,700))continue;
      const flap=Math.sin(time*2+i)*4;ctx.strokeStyle="#dedfd1";ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x-9,y+flap);ctx.lineTo(x,y);ctx.lineTo(x+9,y+flap);ctx.stroke();
    }
    for(let i=0;i<6;i++){
      const x=1150+Math.sin(time*.8+i)*38,y=2320+i*26+Math.cos(time*.6+i)*12;
      if(!near(x,y,s.player.x,s.player.y,700))continue;
      ctx.strokeStyle="#9ebec0";ctx.lineWidth=1;ctx.beginPath();
      ctx.moveTo(x-5,y+Math.sin(time*24)*2);ctx.lineTo(x+5,y);ctx.stroke();
      ctx.fillStyle="#3b6867";ctx.fillRect(x,y-3,2,7);
    }
    for(let i=0;i<8;i++){
      const x=1470+hash(i+19)*155+Math.sin(time*.2+i)*5,y=900+((time*13+i*290)%2300);
      if(!near(x,y,s.player.x,s.player.y,700)||!App.getWaterBody(x,y))continue;
      ctx.fillStyle="#b2a36d";ctx.fillRect(x,y,4,2);
    }
    for(const b of App.BUILDINGS){
      if(!near(b.x,b.y,s.player.x,s.player.y,750))continue;
      if(b.id==="restaurant")for(let i=0;i<4;i++){
        const rise=(time*9+i*12)%48;ctx.globalAlpha=(1-rise/48)*.24;ctx.fillStyle="#e8dfc7";
        ctx.fillRect(b.x+42+Math.sin(time+i)*4,b.y-129-rise,7+rise*.12,6+rise*.1);
      }
      ctx.globalAlpha=1;
    }
  };
})();
