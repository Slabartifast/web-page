import {rulerStep} from './navigation.mjs?v=8';
import {AU,bodies,moons,find,format as f} from './data.mjs?v=4';
import {orderedBodies,belts,overviewLayout,orbitRadius,journeyPosition,journeyObjects} from './layout.mjs?v=4';
const scatter=n=>{let x=Math.imul(n^0x9e3779b9,0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return ((x^(x>>>16))>>>0)/4294967296;};
export function renderScene({ctx,w,h,view,selected,strict,kmPx,center,local,sceneDays,flight,hideSun,showMoons,orbitStrict,paint}){
 const text=(s,x,y,color='#c2d2df')=>{ctx.fillStyle=color;ctx.fillText(s,x,y);};
 if(view==='overview'){
  for(const p of overviewLayout(w,h,hideSun)){paint(p.body,p.x,p.y,p.r);text(p.body.name,p.x,h*.79);text(f(p.body.au,2)+' AE',p.x,h*.87,'#849eb5');}
  return {label:'Felles diameterskala · avstander tilpasset plassen',scale:'Rull sideveis for å se alle. AE og kilometer finnes i faktapanelet. Små kuler har store klikkfelt.'};
 }
 if(view==='distance'){
  const span=w*kmPx,left=center-span/2,step=rulerStep(span,w,Math.max(115,ctx.measureText(f(center/AU,7)+' AE').width+30));
  for(const band of belts){const a=(band.inner*AU-left)/kmPx,b=(band.outer*AU-left)/kmPx,start=Math.max(0,a),end=Math.min(w,b);if(end<=start)continue;
   const fog=ctx.createLinearGradient(0,h*.1,0,h*.76);fog.addColorStop(0,band.color+'00');fog.addColorStop(.45,band.color+'1d');fog.addColorStop(1,band.color+'03');ctx.fillStyle=fog;ctx.fillRect(start,h*.12,end-start,h*.64);
   // A fixed, sparse illustrative distribution: zooming does not multiply particles.
   for(let i=0;i<850;i++){const fraction=scatter(i+1),au=band.inner+(band.outer-band.inner)*fraction,x=(au*AU-left)/kmPx;if(x<0||x>w)continue;const y=h*(.18+.57*(scatter(i+10001)+scatter(i+20001)+scatter(i+30001))/3),r=i%7===0?2:1;ctx.fillStyle=band.color+'77';ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r*.7);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.3,y+r);ctx.closePath();ctx.fill();}
   // Faint background grain stays visible at local zoom; it is explicitly illustrative.
   ctx.fillStyle=band.color+'26';for(let i=0;i<Math.min(55,Math.ceil((end-start)/14));i++){const x=start+((i*137)%991)/991*(end-start),y=h*(.27+((i*271)%983)/983*.35);ctx.fillRect(x,y,i%8===0?2:1,1);}
   text(band.name+' · skjematisk område',Math.max(115,Math.min(w-115,(start+end)/2)),h*.18,band.color);
  }
  ctx.strokeStyle='#274054';ctx.beginPath();ctx.moveTo(0,h*.79);ctx.lineTo(w,h*.79);ctx.stroke();
  for(let k=Math.ceil(left/step)*step;k<left+span;k+=step){const x=(k-left)/kmPx;const precision=Math.max(2,Math.ceil(-Math.log10(step/AU))+1);const tick=f(k/AU,precision)+' AE',half=ctx.measureText(tick).width/2;if(x>=half+8&&x<=w-half-8)text(tick,x,h*.87,'#849eb5');}
  const nameBoxes=[];
  journeyObjects(showMoons).forEach((b,i)=>{const x=(journeyPosition(b)-left)/kmPx;
   const r=strict?b.diameter/2/kmPx:Math.max(3,Math.sqrt(b.diameter/139820)*40);
   if(x+r<0||x-r>w)return;
   const lane=b.parent?i%3:0,y=h*(b.parent ? .42+.08*lane : .48);
   if(b.parent){ctx.strokeStyle='#355364';ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(x,h*.71);ctx.lineTo(x,y+r+4);ctx.stroke();ctx.setLineDash([]);}
   paint(b,x,y,r);if(!b.parent||b.id===selected||b.radius/kmPx>60){const lx=Math.max(34,Math.min(w-34,x)),half=ctx.measureText(b.name).width/2+5,baseY=b.parent?h*(.58+.06*lane):h*.73;let ly=baseY;for(const offset of [0,-16,-32,-48]){const candidate=baseY+offset;if(!nameBoxes.some(box=>Math.abs(box.y-candidate)<14&&lx-half<box.right&&lx+half>box.left)){ly=candidate;break;}}nameBoxes.push({left:lx-half,right:lx+half,y:ly});text(b.name,lx,ly,b.parent?'#8ad9d9':'#e5e6df');}
  });
  return {label:strict?'Avstander og diametre i samme målestokk':'Lineære avstander · objekter forstørret',scale:`1 CSS-piksel = ${f(kmPx)} km · sentrum ${f(center/AU,6)} AE / ${f(center,0)} km${flight?' · På vei til '+find(flight.target).name:''}`};
 }
 if(view==='orbits'){
  const maxRadius=Math.min(w,h)*.41,cx=w/2,cy=h*.51,sunRadius=12;
  for(const band of belts){const inner=orbitRadius(band.inner,maxRadius),outer=orbitRadius(band.outer,maxRadius);ctx.beginPath();ctx.arc(cx,cy,outer,0,2*Math.PI);ctx.arc(cx,cy,inner,0,2*Math.PI,true);ctx.fillStyle=band.color+'16';ctx.fill();
   ctx.fillStyle=band.color+'88';for(let i=0;i<220;i++){const angle=i*2.399963,r=inner+(outer-inner)*((i*73%211)/211);ctx.fillRect(cx+Math.cos(angle)*r,cy+Math.sin(angle)*r,1,1);}
  }
  paint(find('sun'),cx,cy,sunRadius);
  orderedBodies.filter(b=>b.id!=='sun').forEach((b,i)=>{const radius=orbitRadius(b.au,maxRadius);ctx.strokeStyle=b.type==='Dvergplanet'?'#61728477':'#304555';ctx.setLineDash(b.type==='Dvergplanet'?[3,4]:[]);ctx.beginPath();ctx.arc(cx,cy,radius,0,2*Math.PI);ctx.stroke();ctx.setLineDash([]);
   const a=i*2.399963+sceneDays/b.period*Math.PI*2,x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius;
   const r=orbitStrict?sunRadius*b.diameter/find('sun').diameter:Math.max(2,Math.sqrt(b.diameter/139820)*9);
   paint(b,x,y,r);if(w>600||b.id===selected||b.id==='mercury')text(b.name,x,Math.min(h-24,y+Math.max(13,r+10)),b.type==='Dvergplanet'?'#e1c893':'#c2d2df');
  });
  text('Asteroidebeltet · ca. 2,1–3,3 AE',w/2,h-28,'#d2b782');text('Kuiperbeltet · ca. 30–50 AE',w/2,h-10,'#73bdca');
  return {label:'Alle planeter og dvergplaneter · avstander komprimert',scale:orbitStrict?'Felles diameterskala med sola. Små kuler kan være mindre enn én piksel.':'Kuler er forstørrede symboler, ikke samme størrelsesskala. Baner og belter er skjematiske.'};
 }
 const sat=view==='satellites',parent=sat?find('earth'):find(local);
 const list=sat?[{name:'ISS · eksempelbane',radius:6771},{name:'GPS · eksempelbane',radius:26560},{name:'Geostasjonær bane',radius:42164}]:moons.filter(m=>m.parent===local);
 const maxRadius=Math.min(w,h)*.39,cx=w/2,cy=h*.52,max=Math.max(...list.map(b=>b.radius));
 paint(parent,cx,cy,sat?maxRadius*6371/42164:20);
 list.forEach((b,i)=>{const r=b.radius/max*maxRadius;ctx.strokeStyle='#304555';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();const a=i*2.3,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;if(sat){ctx.fillStyle='#5ee5e4';ctx.fillRect(x-3,y-3,6,6);}else paint(b,x,y,Math.max(4,Math.sqrt(b.diameter/5300)*14));text(b.name,x,Math.min(h-10,y+23));});
 return {label:sat?'Satellittbaner · skjematisk snitt':'Lokalt månesystem · relative baneradier',scale:sat?'Satellitter er symboler, ikke i størrelsesskala.':`Ytterste viste baneradius: ${f(max)} km`};
}
