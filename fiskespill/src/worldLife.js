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
      !(App.LEGACY_PLAQUES||[]).some(p=>Math.abs(x-p.x)<65&&Math.abs(y-p.y)<65)&&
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
    const propWidths={kelp:34,lily:30,mushrooms:27,barrel:36,well:62,lamp:52,flag:56,clothes:82,nets:65,crane:87};
    if(propWidths[d.type]){
      const sway=App.waterReducedMotion?0:Math.sin(t*.7+d.seed)*.025;
      ctx.save();ctx.translate(d.x,d.y);if(['kelp','flag','clothes'].includes(d.type))ctx.transform(1,0,sway,1,0,0);
      const drawn=App.drawDecorativeProp?.(ctx,d.type,0,0,propWidths[d.type],.86,d.type==='kelp'?.64:1);ctx.restore();if(drawn)return true;
    }
    if(['spruce','birch','oak'].includes(d.type)&&App.drawVegetation?.(ctx,d.type,d.x,d.y+7,{spruce:86,birch:82,oak:108}[d.type],t,d.seed))return true;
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
  const tallTypes=new Set(['spruce','birch','oak','bush','reed','stump','log','boulder','fence','bench','picnic','hay','standing-stone','stone-wall','barrel','well','lamp','flag','clothes','nets','crane']);
  App.getSceneryActors=s=>App.getVisibleScenery(s).filter(d=>tallTypes.has(d.type));
  App.drawSceneryActor=(ctx,d,time)=>drawSprite(ctx,d,time);
  App.drawWorldLife=(ctx,s,time)=>{
    for(const d of App.getVisibleScenery(s))if(!tallTypes.has(d.type))drawSprite(ctx,d,time);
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
  };
  const birds=[
    {x:2780,y:3260,duration:23,offset:7,seed:211},
    {x:3010,y:3160,duration:31,offset:22,seed:967},
    {x:3110,y:3420,duration:27,offset:41,seed:1429},
    {x:2820,y:3500,duration:37,offset:13,seed:2083},
  ];
  const curve=(a,b,c,d,u)=>.5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u*u*u);
  const tangent=(a,b,c,d,u)=>.5*((-a+c)+2*(2*a-5*b+4*c-d)*u+3*(-a+3*b-3*c+d)*u*u);
  App.getAmbientBirdPose=function(index,time){
    const bird=birds[index],t=App.waterReducedMotion?0:time;
    const age=(Math.max(0,t)+bird.offset)/bird.duration,leg=Math.floor(age),u=age-leg;
    const point=n=>({x:bird.x+(hash(bird.seed+n*79)-.5)*430,y:bird.y+(hash(bird.seed+n*137+37)-.5)*290});
    const points=[point(leg-1),point(leg),point(leg+1),point(leg+2)];
    const x=curve(...points.map(p=>p.x),u),y=curve(...points.map(p=>p.y),u);
    const dx=tangent(...points.map(p=>p.x),u),dy=tangent(...points.map(p=>p.y),u);
    const gliding=hash(bird.seed+leg*43)>.35&&u>.16&&u<.8;
    const frame=App.waterReducedMotion||gliding?0:Math.floor(t*(2.1+hash(bird.seed)*.8)+bird.offset)%2;
    return {x,y,angle:Math.atan2(dy,dx)+Math.PI/2,frame,gliding,width:27+hash(bird.seed+9)*6};
  };
  App.drawAmbientBird=function(ctx,bird){
    const img=App.getArtImage(App.DECO_ART?.['gull-'+bird.frame]);if(!img)return false;
    const sw=img.naturalWidth,sy=30,sh=28;
    ctx.save();ctx.translate(bird.x,bird.y);ctx.rotate(bird.angle);ctx.imageSmoothingEnabled=false;ctx.globalAlpha=.9;
    ctx.drawImage(img,0,sy,sw,sh,-bird.width/2,-bird.width*sh/sw/2,bird.width,bird.width*sh/sw);ctx.restore();return true;
  };
  App.drawSkyLife=(ctx,s,time)=>{
    const t=App.waterReducedMotion?0:time;
    for(let i=0;i<10;i++){
      const x=2040+i*80+Math.sin(t*.4+i)*18,y=2680+(i%3)*75+Math.cos(t*.6+i)*13;
      if(near(x,y,s.player.x,s.player.y,700))App.drawDecorativeProp?.(ctx,'butterfly-'+(Math.floor(t*3+i)%2),x,y,15,.5,.85);
    }
    for(let i=0;i<birds.length;i++){
      const bird=App.getAmbientBirdPose(i,t);
      if(!near(bird.x,bird.y,s.player.x,s.player.y,700))continue;
      App.drawAmbientBird(ctx,bird);
    }
    for(let i=0;i<6;i++){
      const x=1150+Math.sin(t*.8+i)*38,y=2320+i*26+Math.cos(t*.6+i)*12;
      if(near(x,y,s.player.x,s.player.y,700))App.drawDecorativeProp?.(ctx,'dragonfly-'+(Math.floor(t*6+i)%2),x,y,16,.5,.75);
    }
    for(let i=0;i<8;i++){
      const x=1470+hash(i+19)*155+Math.sin(t*.2+i)*5,y=900+((t*13+i*290)%2300);
      if(near(x,y,s.player.x,s.player.y,700)&&App.getWaterBody(x,y))App.drawDecorativeProp?.(ctx,'leaves',x,y,12,.5,.65);
    }
  };
})();
