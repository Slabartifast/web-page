(function () {
  const App = window.FjordFritert;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const smooth = (a,b,n) => { const t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t); };
  const tiles = {}, chunks = new Map(), CHUNK = 256, STEP = 2, LIMIT = 96;
  let ready = false;

  function signedDistance(b,x,y) {
    if(b.type === "ellipse") return (1-Math.hypot((x-b.x)/b.rx,(y-b.y)/b.ry))*Math.min(b.rx,b.ry);
    const dx=Math.max(b.x-x,0,x-b.x-b.w),dy=Math.max(b.y-y,0,y-b.y-b.h);
    return dx||dy ? -Math.hypot(dx,dy) : Math.min(x-b.x,b.x+b.w-x,y-b.y,b.y+b.h-y);
  }
  // The union matters at river mouths: overlapping water must never draw an inland bank.
  App.getTerrainRegion = function(x,y) {
    let distance=-Infinity,body=null;
    for(const b of App.WORLD.waterBodies){
      const d=signedDistance(b,x,y);
      if(d>distance){distance=d;body=b;}
    }
    if(x>3500&&y>3350)distance=Math.hypot(x-3500,y-3350);
    return {water:distance>=0,distance,body,bank:body.zone==="skogstjern"?"pond-edge":
      body.zone==="elvebredden"?"river-edge":body.zone==="fjellvann"?"mountain-edge":"beach-edge"};
  };

  function pixel(name,x,y,c) {
    const data=tiles[name].pixels;
    return data[(((Math.floor(y)%64+64)%64)*64+(Math.floor(x)%64+64)%64)*4+c];
  }
  function mix(a,b,t){return a+(b-a)*t;}
  function forestAt(x,y){
    let amount=0;
    for(const g of App.FOREST_GROVES||[]) amount=Math.max(amount,1-smooth(.65,1.2,Math.hypot((x-g.x)/g.rx,(y-g.y)/g.ry)));
    return amount;
  }
  function bake(cx,cy){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=CHUNK/STEP;
    const ctx=canvas.getContext("2d"),image=ctx.createImageData(canvas.width,canvas.height),data=image.data;
    for(let py=0;py<canvas.height;py++)for(let px=0;px<canvas.width;px++){
      const x=cx*CHUNK+px*STEP+1,y=cy*CHUNK+py*STEP+1,r=App.getTerrainRegion(x,y),d=r.distance;
      const tx=x/STEP,ty=y/STEP;
      let first="grass",second="grass",blend=0,forest=0;
      if(r.water){
        const depth=App.getWaterDepth(App.WORLD,x,y);
        if(r.body.zone==="skogstjern"){first="pond-shallow";second="pond-deep";blend=smooth(25,230,depth);}
        else if(r.body.zone==="elvebredden"){first="river";second="fjord";blend=smooth(30,155,depth)*.35;}
        else if(r.body.zone==="fjellvann"){first="river";second="fjord";blend=smooth(0,240,depth);}
        else if(depth<130){first="sea-shallow";second="fjord";blend=smooth(0,130,depth);}
        else {first="fjord";second="sea-deep";blend=smooth(130,280,depth);}
      }else{
        forest=forestAt(x,y);
        first="grass";second="forest-floor";blend=forest*.8;
        if(y<1150&&r.body.zone==="fjellvann"){second="gravel";blend=Math.max(blend,(1-smooth(60,300,-d))*.55);}
        const shoreLand=r.bank==="beach-edge"?"sand":r.bank==="pond-edge"?"mud":"gravel";
        if(d>-65){first=shoreLand;second="grass";blend=smooth(27,65,-d);}
      }
      const bankMix=1-smooth(17,36,Math.abs(d));
      const bankU=(x+y)/STEP;
      // Land is the upper half of each bank tile, water the lower half.
      const bankV=clamp(30+d*.88,0,63);
      const i=(py*canvas.width+px)*4;
      for(let c=0;c<3;c++){
        let color=mix(pixel(first,tx,ty,c),pixel(second,tx,ty,c),blend);
        if(!r.water&&d<-36){
          // Quiet grass keeps fish, buildings and the small sprites readable.
          color=mix(color,[111,143,80][c],.32*(1-forest));
        }
        data[i+c]=mix(color,pixel(r.bank,bankU,bankV,c),bankMix);
      }
      data[i+3]=255;
    }
    ctx.putImageData(image,0,0);return canvas;
  }
  function chunk(cx,cy){
    const key=cx+","+cy;
    if(chunks.has(key)){const c=chunks.get(key);chunks.delete(key);chunks.set(key,c);return c;}
    const c=bake(cx,cy);chunks.set(key,c);
    if(chunks.size>LIMIT)chunks.delete(chunks.keys().next().value);
    return c;
  }
  function outline(ctx,b){
    ctx.beginPath();
    if(b.type==="ellipse")ctx.ellipse(b.x,b.y,b.rx,b.ry,0,0,Math.PI*2);
    else ctx.rect(b.x,b.y,b.w,b.h);
  }
  function intersects(b,v){
    const x=b.type==="ellipse"?b.x-b.rx:b.x,y=b.type==="ellipse"?b.y-b.ry:b.y;
    const w=b.w||b.rx*2,h=b.h||b.ry*2;
    return x<v.x+v.width&&x+w>v.x&&y<v.y+v.height&&y+h>v.y;
  }
  App.drawTerrain = function(ctx,map,time,view){
    if(!ready)return false;
    view=view||{x:App.HOME.x-480,y:App.HOME.y-270,width:960,height:540};
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(let y=Math.floor(view.y/CHUNK);y<=Math.floor((view.y+view.height)/CHUNK);y++)
      for(let x=Math.floor(view.x/CHUNK);x<=Math.floor((view.x+view.width)/CHUNK);x++)
        ctx.drawImage(chunk(x,y),x*CHUNK,y*CHUNK,CHUNK,CHUNK);
    for(const b of map.waterBodies){
      if(!intersects(b,view))continue;
      const river=b.zone==="elvebredden",pond=b.zone==="skogstjern";
      const tile=tiles[river?"river":pond?"pond-shallow":"fjord"];
      if(!tile.pattern)tile.pattern=ctx.createPattern(tile.shimmer,"repeat");
      ctx.save();outline(ctx,b);ctx.clip();
      ctx.globalAlpha=(pond?.12:river?.22:.19)+Math.sin(time*.9)*.025;
      const flowX=pond?Math.sin(time*.32)*3:time*1.4,flowY=river?time*10:Math.sin(time*.4)*4+time*.8;
      ctx.translate(flowX,flowY);
      ctx.scale(2,2);ctx.fillStyle=tile.pattern;
      ctx.fillRect((view.x-flowX-4)/2,(view.y-flowY-4)/2,view.width/2+4,view.height/2+4);
      ctx.restore();
    }
    ctx.restore();return true;
  };
  App.getTerrainCacheInfo = () => ({ready,chunks:chunks.size,limit:LIMIT});
  App.drawTerrainPaths = function(ctx,paths){
    if(!ready)return false;
    ctx.save();ctx.scale(2,2);ctx.lineCap="round";ctx.lineJoin="round";
    for(const [name,width] of [["gravel",25],["sand",20]]){
      const tile=tiles[name];
      if(!tile.groundPattern)tile.groundPattern=ctx.createPattern(tile.canvas,"repeat");
      ctx.strokeStyle=tile.groundPattern;ctx.lineWidth=width;
      for(const path of paths){ctx.beginPath();path.forEach(([x,y],i)=>i?ctx.lineTo(x/2,y/2):ctx.moveTo(x/2,y/2));ctx.stroke();}
    }
    ctx.restore();return true;
  };
  if(typeof document === "undefined"||typeof Image === "undefined")return;
  let loaded=0;
  const entries=Object.entries(App.TERRAIN_ART||{});
  entries.forEach(([name,src])=>{
    const img=new Image();
    img.onload=()=>{
      const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
      const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;
      // The shallow sea tile contains sand along its lower edge. The bank tiles
      // already supply that sand, so only repeat its clear-water portion offshore.
      if(name==="sea-shallow")c.drawImage(img,0,0,64,40,0,0,64,64);
      else c.drawImage(img,0,0,64,64);
      const pixels=c.getImageData(0,0,64,64).data;
      // Feather opposite texture edges. Bank tiles repeat only along the shore.
      for(let axis=0;axis<(name.endsWith("-edge")?1:2);axis++){
        const before=new Uint8ClampedArray(pixels);
        for(let along=0;along<64;along++)for(let edge=0;edge<10;edge++){
          const i=(axis?edge*64+along:along*64+edge)*4;
          const j=(axis?(63-edge)*64+along:along*64+63-edge)*4;
          const strength=(1-edge/10)*.5;
          for(let channel=0;channel<3;channel++){
            pixels[i+channel]=mix(before[i+channel],before[j+channel],strength);
            pixels[j+channel]=mix(before[j+channel],before[i+channel],strength);
          }
        }
      }
      const shimmer=document.createElement("canvas");shimmer.width=shimmer.height=64;
      const sc=shimmer.getContext("2d"),si=sc.createImageData(64,64);
      for(let i=0;i<pixels.length;i+=4){
        const light=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
        si.data[i]=200;si.data[i+1]=235;si.data[i+2]=230;si.data[i+3]=clamp((light-95)*2.2,0,110);
      }
      const ground=c.createImageData(64,64);ground.data.set(pixels);c.putImageData(ground,0,0);
      sc.putImageData(si,0,0);tiles[name]={pixels,shimmer,canvas};
      loaded++;ready=loaded===entries.length;
    };
    img.src=src;
  });
})();
