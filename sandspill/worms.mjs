const safe=m=>[2,4,17].includes(m),soil=m=>m===4||m===17;
export function placeWorm(w,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=240||y<0||y>=160||w.worms.length>=32||![0,2,4,17].includes(w.at(x,y))||w.worms.some(p=>Math.hypot(p.x-x,p.y-y)<5))return false;
 w.worms.push({x,y,age:0,dry:0});return true;
}
function habitat(w,x,y){let ground=0,plants=0,wet=false;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const m=w.at(x+dx,y+dy);if(soil(m))ground++;if(dy<0&&m===9)plants++;if(m===17||m===2)wet=true;}return {ground,plants,wet,score:plants*4+ground*.05+(wet?3:0)};}
export function stepWorms(w){
 const born=[],alive=[];
 for(const p of w.worms){
  const m=w.at(p.x,p.y),heat=w.heat[p.y*240+p.x];
  if(heat>65||[7,11,15,18].includes(m))continue;
  p.dry=safe(m)?0:(p.dry||0)+1;
  if(p.dry>=120)continue;
  // Gravity always wins over nearby soil. Stop at the first material below.
  if(m===0){p.age=0;for(let n=0;n<2;n++){if(p.y===159){if(w.openBottom)p.dry=120;break;}const below=w.at(p.x,p.y+1);if(below===0){p.y++;continue;}if(safe(below)){p.y++;p.dry=0;}break;}if(p.dry<120)alive.push(p);continue;}
  if(!safe(m)){p.age=0;alive.push(p);continue;}
  const h=habitat(w,p.x,p.y);
  if(soil(m)&&h.ground>20&&h.wet&&heat<45)p.age+=1+(h.plants>2&&w.ticks%2===0?1:0);else p.age=Math.max(0,p.age-1);
  if(w.ticks%8===0){const dir=w.random()<.5?-1:1,candidates=[[dir,0],[0,1],[-dir,0],[0,-1],[0,0]].filter(([dx,dy])=>safe(w.at(p.x+dx,p.y+dy))&&w.heat[(p.y+dy)*240+p.x+dx]<55).map(([dx,dy])=>({dx,dy,score:habitat(w,p.x+dx,p.y+dy).score+w.random()*2})).sort((a,b)=>b.score-a.score);if(candidates.length){p.x+=candidates[0].dx;p.y+=candidates[0].dy;}}
  // About 80 seconds in good soil, or 53 with plants above. Water is safe
  // but does not support reproduction; a birth needs a free patch of soil.
  if(p.age>=2400&&w.worms.length+born.length<32){for(const dx of[-6,6])if(soil(w.at(p.x+dx,p.y))&&w.heat[p.y*240+p.x+dx]<45&&!w.worms.concat(born).some(q=>Math.hypot(q.x-p.x-dx,q.y-p.y)<5)){born.push({x:p.x+dx,y:p.y,age:0,dry:0});p.age=0;break;}}
  alive.push(p);
 }
 w.worms=alive.concat(born);
}
