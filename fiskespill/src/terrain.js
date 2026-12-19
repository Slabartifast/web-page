(function () {
  const App = window.FjordFritert;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const smooth = (a,b,n) => { const t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t); };
  const tiles = {}, chunks = new Map(), CHUNK = 256, STEP = 2, LIMIT = 96;
  let ready = false;

  // The union matters at river mouths: overlapping water must never draw an inland bank.
  App.getTerrainRegion = function(x,y,blendWater=false) {
    let distance=-Infinity,body=null;
    const waterSamples=blendWater?[]:undefined;
    for(const b of App.WORLD.waterBodies){
      const d=App.getBodySignedDistance(b,x,y);
      if(waterSamples)waterSamples.push({body:b,distance:d});
      if(d>distance){distance=d;body=b;}
    }
    if(distance>=0&&distance<80)distance=App.getShoreDistance(x,y);
    return {water:distance>=0,distance,body,waterSamples,bank:body.zone==="skogstjern"?"pond-edge":
      body.zone==="elvebredden"?"river-edge":body.zone==="fjellvann"?"mountain-edge":"beach-edge"};
  };

  function pixel(name,x,y,c) {
    const data=tiles[name].pixels;
    return data[(((Math.floor(y)%64+64)%64)*64+(Math.floor(x)%64+64)%64)*4+c];
  }
  function mix(a,b,t){return a+(b-a)*t;}
  // Two warped samples break the old 128-world-pixel mirror pattern. These
  // coordinates are continuous and world anchored, including chunk boundaries.
  App.getGrassTextureSample=function(x,y){
    return {u:x+7*Math.sin(y/43)+5*Math.sin(x/79),
      v:y+6*Math.sin(x/51)-4*Math.cos(y/67),
      blend:.5+.18*Math.sin(x/137+y/193),
      tone:Math.sin(x/211+Math.sin(y/137))*2+Math.cos(y/179-x/307)*1.5};
  };
  function groundPixel(name,x,y,channel,grass){
    if(name!=="grass"||!grass)return pixel(name,x,y,channel);
    const {u,v,blend}=grass;
    return mix(pixel(name,u,v,channel),pixel(name,v*1.13+19,-u*.91+37,channel),blend);
  }
  function waterPalette(zone,depth){
    if(zone==="skogstjern")return ["pond-shallow","pond-deep",smooth(25,230,depth)];
    if(zone==="elvebredden")return ["river","fjord",smooth(30,155,depth)*.35];
    if(zone==="fjellvann")return ["river","fjord",smooth(0,240,depth)];
    return depth<130?["sea-shallow","fjord",smooth(0,130,depth)]:["fjord","sea-deep",smooth(130,280,depth)];
  }
  function waterColorAt(r,x,y){
    const top=Math.max(...r.waterSamples.map(sample=>sample.distance)),color=[0,0,0];let total=0;
    for(const sample of r.waterSamples){
      if(sample.distance<top-220)continue;
      const weight=Math.exp((sample.distance-top)/45);
      const depth=App.getDepthForBody(sample.body,x,y,Math.max(0,sample.distance));
      const [first,second,amount]=waterPalette(sample.body.zone,depth);
      for(let c=0;c<3;c++)color[c]+=weight*mix(tiles[first].mean[c],tiles[second].mean[c],amount);
      total+=weight;
    }
    return color.map(value=>value/total);
  }
  function forestAt(x,y){
    let amount=0;
    for(const g of App.FOREST_GROVES||[]) amount=Math.max(amount,1-smooth(.65,1.2,Math.hypot((x-g.x)/g.rx,(y-g.y)/g.ry)));
    return amount;
  }
  function bake(cx,cy){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=CHUNK/STEP;
    const ctx=canvas.getContext("2d"),image=ctx.createImageData(canvas.width,canvas.height),data=image.data;
    // Sample the geometry once per 8 world pixels, then interpolate the field.
    // Curved rivers therefore cost no polygon traversal for every painted pixel.
    const field=[],count=CHUNK/8+1;
    for(let y=0;y<count;y++)for(let x=0;x<count;x++){
      const wx=cx*CHUNK+x*8,wy=cy*CHUNK+y*8,r=App.getTerrainRegion(wx,wy,true);
      r.depth=App.getDepthForBody(r.body,wx,wy,r.distance);r.waterColor=waterColorAt(r,wx,wy);delete r.waterSamples;field.push(r);
    }
    for(let py=0;py<canvas.height;py++)for(let px=0;px<canvas.width;px++){
      const x=cx*CHUNK+px*STEP+1,y=cy*CHUNK+py*STEP+1,gx=(px*STEP+1)/8,gy=(py*STEP+1)/8;
      const ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy;
      const a=field[iy*count+ix],b=field[iy*count+ix+1],c=field[(iy+1)*count+ix],e=field[(iy+1)*count+ix+1];
      const d=mix(mix(a.distance,b.distance,fx),mix(c.distance,e.distance,fx),fy);
      const r={...(fy<.5?(fx<.5?a:b):(fx<.5?c:e)),distance:d,water:d>=0};
      const tx=x/STEP,ty=y/STEP;
      let first="grass",second="grass",blend=0,forest=0;
      if(r.water){
        const depth=mix(mix(a.depth,b.depth,fx),mix(c.depth,e.depth,fx),fy);
        [first,second,blend]=waterPalette(r.body.zone,depth);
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
      const grass=!r.water&&(first==="grass"||second==="grass")?App.getGrassTextureSample(tx,ty):null;
      for(let channel=0;channel<3;channel++){
        let color=mix(groundPixel(first,tx,ty,channel,grass),groundPixel(second,tx,ty,channel,grass),blend);
        if(r.water){
          // Blend colour across river/lake/sea joins while retaining the quiet tile detail.
          const base=mix(mix(a.waterColor[channel],b.waterColor[channel],fx),mix(c.waterColor[channel],e.waterColor[channel],fx),fy);
          const mean=mix(tiles[first].mean[channel],tiles[second].mean[channel],blend);
          color=base+(color-mean)*.7;
        }
        if(!r.water&&d<-36){
          // Quiet grass keeps fish, buildings and the small sprites readable.
          color=mix(color,[111,143,80][channel],.42*(1-forest));
          if(grass)color+=grass.tone*[.8,1,-.45][channel]*(1-forest*.6);
          if(tiles.granite){
            const mountain=1-smooth(980,1460,y);
            const outcrop=smooth(.05,1.2,Math.sin(x*.011+Math.sin(y*.008))+Math.cos(y*.014-x*.004));
            const heath=mix(pixel('mountain-heath',tx,ty,channel),pixel('lichen',tx,ty,channel),outcrop*.65);
            const stone=mix(heath,pixel('granite',tx,ty,channel),outcrop*.72);
            color=mix(color,stone,mountain*(1-forest*.45));
          }
        }
        data[i+channel]=mix(color,pixel(r.bank,bankU,bankV,channel),bankMix);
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
    App.traceWaterBody(ctx,b);
  }
  function intersects(b,v){
    const x=b.type==="ellipse"?b.x-b.rx:b.x,y=b.type==="ellipse"?b.y-b.ry:b.y;
    const w=b.w||b.rx*2,h=b.h||b.ry*2;
    return x<v.x+v.width&&x+w>v.x&&y<v.y+v.height&&y+h>v.y;
  }
  App.drawTerrain = function(ctx,map,time,view){
    if(!ready)return false;
    if(App.waterReducedMotion)time=0;
    view=view||{x:App.HOME.x-480,y:App.HOME.y-270,width:960,height:540};
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(let y=Math.floor(view.y/CHUNK);y<=Math.floor((view.y+view.height)/CHUNK);y++)
      for(let x=Math.floor(view.x/CHUNK);x<=Math.floor((view.x+view.width)/CHUNK);x++)
        ctx.drawImage(chunk(x,y),x*CHUNK,y*CHUNK,CHUNK,CHUNK);
    for(const b of map.waterBodies){
      if(!intersects(b,view))continue;
      const river=b.zone==="elvebredden",pond=b.zone==="skogstjern"||b.zone==="fjellvann";
      ctx.save();outline(ctx,b);ctx.clip();
      // Stable colour tiles underneath; only sparse painted highlights move.
      const kind=river?"river":pond?"pond":"sea",motion=App.WATER_MOTION?.[kind];
      if(!motion){ctx.restore();continue;}
      const {cell,row}=motion;
      const left=Math.max(view.x,b.x-motion.width),right=Math.min(view.x+view.width,b.x+b.w);
      const top=Math.max(view.y,b.y-motion.height),bottom=Math.min(view.y+view.height,b.y+b.h);
      for(let gy=Math.floor(top/row)-1;gy<=bottom/row;gy++)
        for(let gx=Math.floor(left/cell)-1;gx<=right/cell;gx++){
          const placement=App.getWaterMotionPlacement(kind,time,gx,gy);
          const {x,y}=placement,layers=App.getWaterMotionLayers?.(kind,time,placement.offset)||[];
          if(x+motion.width<view.x||x>view.x+view.width||y+motion.height<view.y||y>view.y+view.height)continue;
          for(const layer of layers){
            if(!layer.frame||layer.alpha<.001)continue;
            ctx.globalAlpha=motion.opacity*layer.alpha*placement.alpha;
            ctx.drawImage(layer.frame.img,x,y,motion.width,motion.height);
          }
        }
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
  const entries=Object.entries({...App.TERRAIN_ART,...App.CALM_WATER_ART,...App.BIOME_ART});
  entries.forEach(([name,src])=>{
    const img=new Image();
    img.onload=()=>{
      const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
      const c=canvas.getContext("2d");c.imageSmoothingEnabled=false;
      c.drawImage(img,0,0,64,64);
      const pixels=c.getImageData(0,0,64,64).data;
      if(name==="grass"){
        // Discard the contaminated outer edge and mirror clean interior pixels.
        // Opposite borders now match exactly, without a pale averaged seam.
        const clean=new Uint8ClampedArray(pixels);
        for(let y=0;y<64;y++)for(let x=0;x<64;x++){
          const sx=8+(x<32?x:63-x),sy=8+(y<32?y:63-y);
          for(let ch=0;ch<4;ch++)pixels[(y*64+x)*4+ch]=clean[(sy*64+sx)*4+ch];
        }
        // Remove broad lighting patches that otherwise repeat as a checkerboard.
        const even=new Uint8ClampedArray(pixels),mean=[0,0,0];
        for(let i=0;i<4096;i++)for(let ch=0;ch<3;ch++)mean[ch]+=even[i*4+ch]/4096;
        for(let y=0;y<64;y++)for(let x=0;x<64;x++)for(let ch=0;ch<3;ch++){
          let local=0;
          for(let dy=-8;dy<=8;dy+=4)for(let dx=-8;dx<=8;dx+=4)local+=even[(((y+dy+64)%64)*64+(x+dx+64)%64)*4+ch]/25;
          pixels[(y*64+x)*4+ch]=clamp(mean[ch]+(even[(y*64+x)*4+ch]-local)*.8,0,255);
        }
      }
      // Feather opposite texture edges. Bank tiles repeat only along the shore.
      for(let axis=0;axis<(name==="grass"?0:name.endsWith("-edge")?1:2);axis++){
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
      const ground=c.createImageData(64,64);ground.data.set(pixels);c.putImageData(ground,0,0);
      const mean=[0,0,0];for(let i=0;i<4096;i++)for(let channel=0;channel<3;channel++)mean[channel]+=pixels[i*4+channel]/4096;
      tiles[name]={pixels,canvas,mean};
      loaded++;ready=loaded===entries.length;
    };
    img.src=src;
  });
})();
