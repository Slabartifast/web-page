// Toy cell physics: arbitrary game units, no real explosive quantities.
const W=240,H=160,N=W*H;
const adjacent=i=>{const x=i%W,y=Math.floor(i/W);return [x?i-1:-1,x<W-1?i+1:-1,y?i-W:-1,y<H-1?i+W:-1].filter(j=>j>=0);};
export const particleMass=m=>m===3?4:m===11?3:[4,17].includes(m)?2:1;
export function detonate(w,start){
 if(w.cells[start]!==19)return;
 const charge=[start],seen=new Uint8Array(N);seen[start]=1;
 for(let h=0;h<charge.length;h++)for(const j of adjacent(charge[h]))if(!seen[j]&&w.cells[j]===19){seen[j]=1;charge.push(j);}
 const strength=Math.min(28,7+Math.sqrt(charge.length)*2),reach=Math.min(48,12+Math.ceil(Math.sqrt(charge.length)*2));
 const queue=[],dist=new Int16Array(N);dist.fill(-1);const dx=new Float32Array(N),dy=new Float32Array(N);
 for(const i of charge){w.set(i%W,Math.floor(i/W),15);queue.push(i);dist[i]=0;}
 for(let h=0;h<queue.length;h++){
  const i=queue[h],d=dist[i];if(d>=reach)continue;
  for(const j of adjacent(i)){
   if(dist[j]>=0||w.cells[j]===16)continue;
   dist[j]=d+1;queue.push(j);
   const sx=j%W-i%W,sy=Math.floor(j/W)-Math.floor(i/W);
   // The path bends around walls: a narrow muzzle directs the wave outwards.
   // Retain the full direction from the wave's origin. Normalising at every
   // grid step biases diagonal shots towards the last horizontal/vertical step.
   const ux=dx[i]+sx,uy=dy[i]+sy,len=Math.hypot(ux,uy)||1;dx[j]=ux;dy[j]=uy;
   const m=w.cells[j];if(!m)continue;if(m===3)w.discovery[j]=1;
   if(m===19){w.heat[j]=200;continue;} // nearby separate charges ignite next step
   if([6,9,5].includes(m))w.set(j%W,Math.floor(j/W),7);
   else if(m===8)w.set(j%W,Math.floor(j/W),2);
   else if([12,13].includes(m))w.ignite(j%W,Math.floor(j/W));
   const impulse=strength*Math.pow(1-(d+1)/(reach+1),1.4)/particleMass(w.cells[j]);
   w.vx[j]=Math.max(-6,Math.min(6,w.vx[j]+ux/len*impulse));w.vy[j]=Math.max(-6,Math.min(6,w.vy[j]+uy/len*impulse));
  }
 }
 w.worms=w.worms.filter(p=>dist[p.y*W+p.x]<0);w.blasts++;
}
export function flyParticles(w,done){
 const handled=new Uint8Array(N);
 for(let i=0;i<N;i++){
  if(handled[i]||(!w.vx[i]&&!w.vy[i]))continue;
  if(!w.cells[i]||w.cells[i]===16){w.vx[i]=w.vy[i]=w.rx[i]=w.ry[i]=0;continue;}
  let x=i%W,y=Math.floor(i/W),at=i;w.vx[i]*=.985;w.vy[i]=Math.min(6,w.vy[i]+.12);
  const tx=w.rx[i]+w.vx[i],ty=w.ry[i]+w.vy[i],mx=Math.trunc(tx),my=Math.trunc(ty);w.rx[i]=tx-mx;w.ry[i]=ty-my;
  const steps=Math.max(Math.abs(mx),Math.abs(my));let collision=false;
  for(let n=1;n<=steps;n++){
   const nx=x+Math.round(mx*n/steps),ny=y+Math.round(my*n/steps),j=ny*W+nx;
   if(j===at)continue;
   if(nx<0||nx>=W||ny<0||ny>=H||![0,10,13,14,15].includes(w.cells[j])){collision=true;break;}
   for(const field of ['cells','life','cooling','sap','species','parts','roots','discovery','vx','vy','rx','ry'])[w[field][at],w[field][j]]=[w[field][j],w[field][at]];
   done[at]=done[j]=handled[at]=handled[j]=1;at=j;
  }
  done[at]=handled[at]=1;
  if(collision){w.vx[at]*=.2;w.vy[at]*=-.15;w.rx[at]=w.ry[at]=0;if(Math.hypot(w.vx[at],w.vy[at])<.35)w.vx[at]=w.vy[at]=0;}
 }
}
