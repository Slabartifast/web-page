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
    buckets.get(key).push({type,x,y,seed});
  }
  for(let i=0;i<1900;i++){
    const x=80+hash(i+1)*3360,y=100+hash(i+8000)*3180;
    if(App.getWaterBody(x,y)||pathDistance(x,y)<62||App.BUILDINGS.some(b=>Math.hypot(x-b.x,y-b.y)<155)||
      [[2000,2250],[2000,1300],[2650,3080]].some(([sx,sy])=>Math.abs(x-sx)<135&&Math.abs(y-sy)<55))continue;
    const kinds=y<1050?["boulder","heather","grass","stone","grass","heather","pine"]:
      ["grass","grass","fern","grass","flowers","bush","grass","mushrooms","stump","grass","fern","grass","log"];
    add(kinds[i%kinds.length],x,y,i);
  }
  for(const b of App.WORLD.waterBodies.filter(b=>b.type==="ellipse")){
    for(let i=0;i<75;i++){
      const a=(i+hash(i+32)*.8)*Math.PI*2/75;
      if(hash(i+270)<.3)continue;
      add(b.zone==="skogstjern"?"reed":"stone",b.x+Math.cos(a)*(b.rx+13),b.y+Math.sin(a)*(b.ry+12),i);
      if(b.zone==="skogstjern"&&i%3===0)add("lily",b.x+Math.cos(a)*b.rx*.88,b.y+Math.sin(a)*b.ry*.88,i);
    }
  }
  for(let i=0;i<100;i++){
    const y=900+i*24;
    if(App.BRIDGES.some(b=>y>b.y-30&&y<b.y+b.h+30))continue;
    add("reed",i%2?1434:1666,y,i+200);
  }
  for(let i=0;i<90;i++){
    const x=30+i*38;
    add("foam",x,3352,i);
    if(i%3===0)add("kelp",x+12,3388+hash(i)*90,i);
    if(i%4===0)add("stone",x+hash(i)*18,3320+hash(i+44)*23,i);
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
  // Anchors across every water body, including near the fishable shore.
  App.WORLD.waterBodies.forEach((b,bi)=>{
    for(let i=0;i<36;i++){
      const x=b.type==="rect"?b.x+hash(i+bi*97+40)*b.w:b.x+Math.cos(i*2.4)*b.rx*(.55+hash(i)*.41);
      const y=b.type==="rect"?b.y+hash(i+bi*191+400)*b.h:b.y+Math.sin(i*2.4)*b.ry*(.55+hash(i)*.41);
      fishSpots.push({x,y,seed:i+bi*65});
    }
  });
  const fishCache=new Map();
  App.getNaturalFish=(s,time)=>{
    const out=[];
    const gear=[s.equipment.rodLevel,s.equipment.lineLevel,s.equipment.boatLevel,s.activeBaitId,s.skills.casting].join("/");
    for(const a of fishSpots){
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
      out.push({x,y,id,seed:a.seed,opacity,heading:Math.cos(time*.24+a.seed)>=0?1:-1});
    }
    return out;
  };
  App.getAmbientFish=(s,time)=>App.getNaturalFish(s,time);
  function detail(ctx,d,t){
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
    for(const a of App.getAmbientFish(s,time)){
      if(a.opacity<.025)continue;
      const img=imageFor(a.id);if(!img.complete||!img.naturalWidth)continue;
      ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.heading,1);ctx.globalAlpha=a.opacity;
      ctx.rotate(Math.sin(time*3+a.seed)*(a.reacting?.08:.04));
      const stretch=1+Math.sin(time*(a.reacting?9:4)+a.seed)*.055;
      ctx.scale(stretch,1/stretch);ctx.imageSmoothingEnabled=false;
      ctx.drawImage(img,-22,-9,44,18);
      for(let i=1;i<(a.count||1);i++){
        ctx.globalAlpha=a.opacity*.7;
        ctx.drawImage(img,-22-i*13,-9+(i%2?10:-9),32,13);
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

