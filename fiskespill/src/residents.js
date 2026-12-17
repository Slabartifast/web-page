(function(){
  const A=window.FjordFritert;
  const clamp=A.utils.clamp, CELL=24, LEFT=400, TOP=1900, COLS=125, ROWS=61;
  const grid=new Map(),routes=new Map(),edges=new Map(),pictures=new Map();
  const probe={onBoat:false};
  const building=id=>A.BUILDINGS.find(b=>b.id===id);
  const doorway=id=>{const b=building(id);return {x:b.x,y:b.y+36,buildingId:id};};
  A.VILLAGE_RESIDENTS=[
    {id:"astrid",name:"Astrid",homeId:"house3",firstShop:"tackle",secondShop:"workshop",speed:48,offset:0,routineId:"stroll",
      pondLookout:{x:1900,y:2330},benchEast:{x:2570,y:3172},benchVillage:{x:2300,y:3102},nearHome:{x:2040,y:3305}},
    {id:"ivar",name:"Ivar",homeId:"house2",firstShop:"bait",secondShop:"builder",speed:46,offset:2,
      seaView:{x:3050,y:3310},nearHome:{x:3100,y:3038}},
    {id:"mina",name:"Mina",homeId:"house0",firstShop:"tackle",secondShop:"bait",speed:58,offset:0,routineId:"forest",
      eastTrail:{x:1900,y:2330},northTrail:{x:2100,y:2060},forestLookout:{x:1100,y:2070},nearHome:{x:2000,y:2850}},
  ];
  // Times are game-clock minutes. Everyone heads home at 17:00.
  A.VILLAGE_ROUTINES=[
    {id:"market",name:"Butikkrunde",stops:[[375,"firstShop"],[525,"secondShop"],[660,"seaView"],[810,"well"],[900,"nearHome"],[1020,"home"]]},
    {id:"harbour",name:"Morgen ved havet",stops:[[370,"seaView"],[530,"firstShop"],[680,"secondShop"],[800,"well"],[900,"nearHome"],[1020,"home"]]},
    {id:"village",name:"Landsbytur",stops:[[390,"well"],[540,"firstShop"],[690,"seaView"],[840,"secondShop"],[945,"nearHome"],[1020,"home"]]},
    {id:"forest",name:"Skogsrunden",stops:[[380,"eastTrail"],[510,"northTrail"],[600,"forestLookout"],[750,"eastTrail"],[870,"firstShop"],[950,"nearHome"],[1020,"home"]]},
    {id:"stroll",name:"Tjern og benkepauser",stops:[[375,"firstShop"],[480,"well"],[570,"pondLookout"],[720,"benchEast"],[860,"secondShop"],[930,"benchVillage"],[990,"nearHome"],[1020,"home"]]},
  ];
  A.getVillageClockMinutes=s=>clamp(360+(180-s.dayTimeRemaining)*4,360,1080);
  A.getResidentRoutine=(s,definition)=>definition.routineId?A.VILLAGE_ROUTINES.find(r=>r.id===definition.routineId):A.VILLAGE_ROUTINES[((s.day-1+definition.offset)%3+3)%3];
  function pointFor(definition,key){
    if(key==="home")return doorway(definition.homeId);
    if(key==="firstShop"||key==="secondShop")return doorway(definition[key]);
    if(key==="well")return {x:2480,y:2795};
    return {...definition[key]};
  }
  function walkable(x,y){
    return [[0,0],[-6,0],[6,0],[0,-6],[0,6]].every(([dx,dy])=>A.canOccupyPoint(A.WORLD,probe,x+dx,y+dy));
  }
  function clearSegment(a,b){
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8));
    for(let i=0;i<=steps;i++)if(!walkable(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false;
    return true;
  }
  function nodePoint(index){return {x:LEFT+(index%COLS)*CELL,y:TOP+Math.floor(index/COLS)*CELL};}
  function validNode(index){
    if(index<0||index>=COLS*ROWS)return false;
    if(!grid.has(index)){const p=nodePoint(index);grid.set(index,walkable(p.x,p.y));}
    return grid.get(index);
  }
  function nearestNode(p){
    const cx=Math.round((p.x-LEFT)/CELL),cy=Math.round((p.y-TOP)/CELL),options=[];
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=COLS||y>=ROWS)continue;
      const index=y*COLS+x,q=nodePoint(index);
      if(validNode(index)&&clearSegment(p,q))options.push({index,distance:Math.hypot(q.x-p.x,q.y-p.y)});
    }
    return options.sort((a,b)=>a.distance-b.distance)[0]?.index;
  }
  A.findResidentRoute=function(start,goal){
    if(clearSegment(start,goal))return [{x:goal.x,y:goal.y}];
    const from=nearestNode(start),to=nearestNode(goal);
    if(from===undefined||to===undefined)return [];
    const key=from+":"+to;
    if(routes.has(key))return [...routes.get(key),{x:goal.x,y:goal.y}];
    const open=[from],scores=new Map([[from,0]]),parents=new Map(),closed=new Set();
    const heuristic=index=>{const p=nodePoint(index),q=nodePoint(to);return Math.hypot(p.x-q.x,p.y-q.y);};
    while(open.length){
      let best=0;for(let i=1;i<open.length;i++)if(scores.get(open[i])+heuristic(open[i])<scores.get(open[best])+heuristic(open[best]))best=i;
      const current=open.splice(best,1)[0];if(current===to){
        const path=[];let index=to;while(index!==undefined){path.unshift(nodePoint(index));index=parents.get(index);}
        // Keep turns, omit collinear grid points. Collision remains checked while walking.
        const reduced=path.filter((p,i)=>!i||i===path.length-1||
          Math.sign(p.x-path[i-1].x)!==Math.sign(path[i+1].x-p.x)||Math.sign(p.y-path[i-1].y)!==Math.sign(path[i+1].y-p.y));
        if(routes.size>=64)routes.delete(routes.keys().next().value);
        routes.set(key,reduced);return [...reduced,{x:goal.x,y:goal.y}];
      }
      closed.add(current);const x=current%COLS,y=Math.floor(current/COLS);
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
        const nx=x+dx,ny=y+dy,next=ny*COLS+nx;
        if(nx<0||ny<0||nx>=COLS||ny>=ROWS||closed.has(next)||!validNode(next))continue;
        if(dx&&dy&&(!validNode(y*COLS+nx)||!validNode(ny*COLS+x)))continue;
        const edge=Math.min(current,next)+":"+Math.max(current,next);
        if(!edges.has(edge))edges.set(edge,clearSegment(nodePoint(current),nodePoint(next)));
        if(!edges.get(edge))continue;
        const score=scores.get(current)+CELL*(dx&&dy?Math.SQRT2:1);
        if(score>=(scores.get(next)??Infinity))continue;
        scores.set(next,score);parents.set(next,current);if(!open.includes(next))open.push(next);
      }
    }
    return [];
  };
  A.getResidentNavigationInfo=()=>({nodes:grid.size,cachedRoutes:routes.size,limit:64});
  A.startResidentDay=function(s){
    s.residents=A.VILLAGE_RESIDENTS.map(def=>({...doorway(def.homeId),id:def.id,day:s.day,hidden:true,
      x:doorway(def.homeId).x,y:doorway(def.homeId).y,facingX:0,facingY:1,walkDistance:0,walking:false,
      stopKey:"",path:[],pathIndex:0,arrived:false,arrivalTime:0,visits:[],opacity:0}));
  };
  A.updateResidents=function(s,dt){
    if(s.phase!=="day")return;
    if(!Array.isArray(s.residents)||s.residents.some(r=>!r||r.day!==s.day))A.startResidentDay(s);
    else if(s.residents.length!==A.VILLAGE_RESIDENTS.length||A.VILLAGE_RESIDENTS.some(d=>!s.residents.some(r=>r.id===d.id))){
      const existing=new Map(s.residents.map(r=>[r.id,r]));A.startResidentDay(s);
      s.residents=s.residents.map(r=>existing.get(r.id)||r);
    }
    const minute=A.getVillageClockMinutes(s);
    for(const def of A.VILLAGE_RESIDENTS){
      const r=s.residents.find(r=>r.id===def.id);if(!r)continue;
      const routine=A.getResidentRoutine(s,def);
      const stop=routine.stops.filter(([time])=>time<=minute).at(-1);
      if(!stop){r.hidden=true;r.opacity=0;continue;}
      const stopKey=routine.id+":"+stop[0],goal=pointFor(def,stop[1]);
      if(r.stopKey!==stopKey){
        r.stopKey=stopKey;r.destination=stop[1];r.destinationBuilding=goal.buildingId||null;
        r.path=A.findResidentRoute(r,goal);r.pathIndex=0;r.arrived=false;r.arrivalTime=0;r.hidden=false;
      }
      r.walking=false;
      if(!r.arrived){
        r.hidden=false;r.opacity=Math.min(1,r.opacity+dt*3);
        if(!r.path.length){r.retryIn=Math.max(0,(r.retryIn||0)-dt);if(!r.retryIn){r.path=A.findResidentRoute(r,goal);r.pathIndex=0;r.retryIn=1;}}
        let budget=def.speed*Math.min(dt,.15);
        while(budget>0&&r.pathIndex<r.path.length){
          const target=r.path[r.pathIndex],dx=target.x-r.x,dy=target.y-r.y,d=Math.hypot(dx,dy);
          if(d<.1){r.pathIndex++;continue;}
          const distance=Math.min(budget,d),x=r.x+dx/d*distance,y=r.y+dy/d*distance;
          if(!walkable(x,y)){r.path=[];r.pathIndex=0;r.retryIn=.3;break;}
          r.x=x;r.y=y;r.facingX=dx/d;r.facingY=dy/d;r.walkDistance+=distance;r.walking=true;budget-=distance;
          if(distance>=d-.01)r.pathIndex++;
        }
        if(r.path.length&&r.pathIndex>=r.path.length){r.arrived=true;r.arrivalTime=0;if(goal.buildingId&&!r.visits.includes(goal.buildingId))r.visits.push(goal.buildingId);}
      }else{
        r.arrivalTime+=dt;
        if(r.destination==="home"){
          r.opacity=Math.max(0,1-r.arrivalTime*3);r.hidden=r.opacity<=0;
        }else if(r.destinationBuilding){
          r.hidden=r.arrivalTime>.4&&r.arrivalTime<4.4;
          if(r.arrivalTime>=4.4&&r.arrivalTime<4.6){
            // Emerge onto the street along the same walkable doorstep, never teleport.
            const porch={x:goal.x,y:goal.y+49};
            r.path=A.findResidentRoute(r,porch);r.pathIndex=0;r.arrived=false;r.destinationBuilding=null;
          }
        }else{r.hidden=false;r.opacity=1;r.facingX=0;r.facingY=1;}
      }
    }
  };
  A.getResidentFrame=function(r){
    const direction=Math.abs(r.facingX)>Math.abs(r.facingY)?r.facingX>0?"right":"left":r.facingY<0?"up":"down";
    return {direction,frame:r.walking?Math.floor(r.walkDistance/7)%4:0};
  };
  A.drawResident=function(ctx,r){
    if(r.hidden||r.opacity<=0)return;
    const pose=A.getResidentFrame(r),key=[r.id,pose.direction,pose.frame].join("/");
    if(!pictures.has(key)){
      const src=A.RESIDENT_ART?.[r.id]?.[pose.direction]?.[pose.frame];if(!src)return;
      const img=new Image();img.src=src;pictures.set(key,img);
    }
    const img=pictures.get(key);if(!img.complete||!img.naturalWidth)return;
    ctx.save();ctx.globalAlpha=r.opacity;ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,Math.round(r.x-40.32),Math.round(r.y-87.36),80.64,94.08);ctx.restore();
  };
})();
