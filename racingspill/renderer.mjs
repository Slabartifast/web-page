import {WORLD,pointAt,nearestPoint,wallEdges} from './tracks.mjs';

const W=WORLD.width,H=WORLD.height;
function pathTrack(ctx,track) {
  ctx.beginPath();track.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
}
function roundRect(ctx,x,y,w,h,r,color) {ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function tree(ctx,x,y,size) {
  ctx.fillStyle='#122c2b55';ctx.beginPath();ctx.ellipse(x+5,y+7,size,size*.72,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#355b46';ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#477158';ctx.beginPath();ctx.arc(x-size*.22,y-size*.25,size*.62,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#6c8860';ctx.beginPath();ctx.arc(x-size*.3,y-size*.35,size*.22,0,Math.PI*2);ctx.fill();
}

export function drawTrack(ctx,track,{mini=false}={}) {
  ctx.fillStyle='#29483d';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#9ebc8220';ctx.lineWidth=1;
  for(let x=0;x<W;x+=40) {ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=0;y<H;y+=40) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  // Deterministic scenery stays clear of all road branches.
  for(let i=0;i<110;i++) {
    const x=35+((i*173+71)%1130),y=35+((i*239+39)%730),size=10+(i%4)*3;
    if(nearestPoint(track,x,y).distance>track.width/2+size+32) tree(ctx,x,y,size);
  }
  ctx.lineJoin='round';ctx.lineCap='round';
  pathTrack(ctx,track);ctx.strokeStyle='#142525';ctx.lineWidth=track.width+24;ctx.stroke();
  pathTrack(ctx,track);ctx.strokeStyle='#dfdfc6';ctx.lineWidth=track.width+10;ctx.stroke();
  pathTrack(ctx,track);ctx.strokeStyle='#da604a';ctx.lineWidth=track.width+10;ctx.setLineDash([18,20]);ctx.stroke();ctx.setLineDash([]);
  pathTrack(ctx,track);ctx.strokeStyle='#414b4c';ctx.lineWidth=track.width;ctx.stroke();
  pathTrack(ctx,track);ctx.strokeStyle='#b6b79a64';ctx.lineWidth=2;ctx.setLineDash([17,22]);ctx.stroke();ctx.setLineDash([]);
  // Low guard rails stop at the figure-eight intersection.
  ctx.strokeStyle='#132625';ctx.lineWidth=4;ctx.beginPath();
  for(const e of wallEdges(track)){ctx.moveTo(e.ax,e.ay);ctx.lineTo(e.bx,e.by);}ctx.stroke();
  const start=pointAt(track,0);
  ctx.save();ctx.translate(start.x,start.y);ctx.rotate(start.angle);
  for(let row=0;row<2;row++) for(let j=0;j<Math.ceil(track.width/10);j++) {
    ctx.fillStyle=(row+j)%2?'#1b2629':'#f4f0d9';ctx.fillRect(row*9-9,-track.width/2+j*10,9,10);
  }
  ctx.restore();
  for(let i=0;i<8;i++) {
    const p=pointAt(track,-(Math.floor(i/2)+1)*43),lane=(i%2===0?-1:1)*23;
    ctx.save();ctx.translate(p.x-p.ty*lane,p.y+p.tx*lane);ctx.rotate(p.angle);
    ctx.strokeStyle='#e8ecd26b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-18,-13);ctx.lineTo(15,-13);ctx.lineTo(15,13);ctx.lineTo(-18,13);ctx.stroke();ctx.restore();
  }
  if(!mini) {
    ctx.fillStyle='#c9d4b7';ctx.font='700 17px monospace';ctx.textAlign='left';ctx.fillText('FULLGASS MOTORPARK',30,35);
    ctx.fillStyle='#97ac94';ctx.font='12px monospace';ctx.fillText('GNISSEL · GNISTER · GJENSYN',30,55);
    // Grandstands along the outer edge.
    for(let x=390;x<805;x+=23) {
      roundRect(ctx,x,24,18,12,2,(x/23|0)%2?'#ac6b4a':'#adbd9a');
      roundRect(ctx,x,42,18,9,2,'#18332d');
    }
    ctx.textAlign='right';ctx.fillStyle='#d4ddc4';ctx.font='bold 14px monospace';ctx.fillText('KONTAKTSPORT',1170,35);
  }
}

export function drawCar(ctx,car,{label=true,ghost=false,scale=1}={}) {
  ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.angle);ctx.scale(scale,scale);
  ctx.globalAlpha=ghost?.7:1;
  roundRect(ctx,-16,-8,34,20,5,'#071b2459');
  for(const x of [-11,9]) for(const y of [-12,8]) roundRect(ctx,x-4,y,9,5,1,'#17232a');
  roundRect(ctx,-16,-9,32,18,4,car.color);
  roundRect(ctx,-5,-7,12,14,2,'#172f3a');
  roundRect(ctx,3,-6,4,12,1,'#99c3c9');
  roundRect(ctx,-13,-7,4,14,1,'#23353e');
  ctx.fillStyle='#ffffffb0';ctx.fillRect(9,-2,6,4);
  ctx.fillStyle='#fff1b7';ctx.fillRect(14,-7,3,4);ctx.fillRect(14,3,3,4);
  ctx.fillStyle='#f43932';ctx.fillRect(-17,-7,2,4);ctx.fillRect(-17,3,2,4);
  ctx.restore();
  if(label) {
    const human=car.player!==null;
    ctx.save();ctx.translate(car.x,car.y-27);ctx.textAlign='center';ctx.textBaseline='middle';
    if(human) {
      roundRect(ctx,-18,-9,36,18,4,'#132632');ctx.fillStyle=car.color;ctx.font='bold 12px monospace';ctx.fillText(`P${car.player+1}`,0,0);
      ctx.fillStyle=car.color;ctx.beginPath();ctx.moveTo(-4,9);ctx.lineTo(4,9);ctx.lineTo(0,14);ctx.fill();
    } else {ctx.fillStyle='#15292ce0';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f1f0dc';ctx.font='bold 10px monospace';ctx.fillText(String(car.id+1),0,0);}
    ctx.restore();
  }
}

export class RaceRenderer {
  constructor(canvas) {
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});
    this.background=document.createElement('canvas');this.background.width=W;this.background.height=H;
    this.trailCanvas=document.createElement('canvas');this.trailCanvas.width=W;this.trailCanvas.height=H;
    this.trails=this.trailCanvas.getContext('2d');this.particles=[];this.lastTrailTick=0;this.track=null;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  setTrack(track) {
    if(this.track===track)return;
    this.track=track;drawTrack(this.background.getContext('2d',{alpha:false}),track);
    this.trails.clearRect(0,0,W,H);this.particles=[];this.lastTrailTick=0;
  }
  reset(track) {this.track=null;this.setTrack(track);}
  acceptEvents(events) {
    if(this.reduced)return;
    for(const e of events) if(e.type==='wall'||e.type==='car') {
      for(let i=0;i<Math.min(12,3+e.power/25);i++) {
        const a=Math.random()*Math.PI*2,v=25+Math.random()*110;
        this.particles.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.15+Math.random()*.25});
      }
    }
    if(this.particles.length>160)this.particles.splice(0,this.particles.length-160);
  }
  render(race,dt=0) {
    this.setTrack(race.track);
    const ctx=this.ctx;ctx.drawImage(this.background,0,0);
    if(race.ticks>this.lastTrailTick+5) {
      this.lastTrailTick=race.ticks;
      this.trails.globalCompositeOperation='destination-out';this.trails.fillStyle='#00000003';this.trails.fillRect(0,0,W,H);this.trails.globalCompositeOperation='source-over';
      for(const c of race.cars) {
        const lateral=Math.abs(-Math.sin(c.angle)*c.vx+Math.cos(c.angle)*c.vy);
        if(lateral>25||c.wallCooldown>.08) {
          this.trails.save();this.trails.translate(c.x,c.y);this.trails.rotate(c.angle);this.trails.fillStyle='#14232983';
          this.trails.fillRect(-13,-10,9,2);this.trails.fillRect(-13,8,9,2);this.trails.restore();
        }
      }
    }
    ctx.drawImage(this.trailCanvas,0,0);
    for(const car of race.cars.filter(c=>!c.eliminated).sort((a,b)=>a.y-b.y))drawCar(ctx,car);
    for(const p of this.particles) {
      p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.fillStyle=p.life>.15?'#fff8a5':'#f5a34f';ctx.fillRect(p.x,p.y,3,3);
    }
    this.particles=this.particles.filter(p=>p.life>0);
  }
}

export function drawThumbnail(canvas,track) {
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.scale(canvas.width/W,canvas.height/H);
  ctx.lineJoin='round';ctx.lineCap='round';pathTrack(ctx,track);ctx.strokeStyle='#293d3d';ctx.lineWidth=track.width+24;ctx.stroke();
  pathTrack(ctx,track);ctx.strokeStyle='#b3bd9b';ctx.lineWidth=track.width;ctx.stroke();
  const p=pointAt(track,0);ctx.fillStyle='#f65b45';ctx.beginPath();ctx.arc(p.x,p.y,28,0,Math.PI*2);ctx.fill();ctx.restore();
}
