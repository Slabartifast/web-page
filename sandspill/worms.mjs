export function placeWorm(w,x,y){
 if(w.worms.length>=32||![0,4,17].includes(w.at(x,y))||w.worms.some(p=>Math.hypot(p.x-x,p.y-y)<5))return false;
 w.worms.push({x,y,age:0});return true;
}
export function stepWorms(w){
 if(w.ticks%8)return;
 const born=[];
 for(const p of w.worms){
  const habitat=(x,y)=>{let soil=0,plants=0,wet=false;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const m=w.at(x+dx,y+dy);if(m===4||m===17)soil++;if(m===9)plants++;if(m===17||m===2)wet=true;}return {soil,plants,wet,score:plants*4+soil*.05+(wet?3:0)};};
  const {soil,plants,wet}=habitat(p.x,p.y);
  p.age=soil>8&&plants>2&&wet?p.age+8:Math.max(0,p.age-8);
  if(soil){const dir=w.random()<.5?-1:1,candidates=[[dir,0],[dir,1],[0,1],[-dir,0],[0,-1],[0,0]].filter(([dx,dy])=>[4,17].includes(w.at(p.x+dx,p.y+dy))&&w.heat[(p.y+dy)*240+p.x+dx]<55).map(([dx,dy])=>({dx,dy,score:habitat(p.x+dx,p.y+dy).score+w.random()*2})).sort((a,b)=>b.score-a.score);if(candidates.length){p.x+=candidates[0].dx;p.y+=candidates[0].dy;}}
  else if(w.at(p.x,p.y+1)===0)p.y=Math.min(159,p.y+1);
  if(p.age>=900&&w.worms.length+born.length<32){for(const dx of[-6,6])if([4,17].includes(w.at(p.x+dx,p.y))&&!w.worms.concat(born).some(q=>Math.hypot(q.x-p.x-dx,q.y-p.y)<5)){born.push({x:p.x+dx,y:p.y,age:0});p.age=0;break;}}
 }
 w.worms=w.worms.filter(p=>w.at(p.x,p.y)!==16&&w.heat[p.y*240+p.x]<100);w.worms.push(...born);
}
