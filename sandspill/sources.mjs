// Fixed sources are separate from matter. A pump can raise a connected liquid
// surface, but never reaches through a wall or replaces another material.
export const sourceMaterials=[1,2,3,4,11,12,13];
export function placeSource(w,x,y,material=w.sourceMaterial){
 if(!Number.isInteger(x)||!Number.isInteger(y)||!sourceMaterials.includes(material)||x<2||x>237||y<2||y>157)return false;
 const old=w.sources.find(s=>Math.hypot(s.x-x,s.y-y)<7);
 if(old){old.material=material;return true;}
 if(w.sources.length>=24)return false;
 w.sources.push({x,y,material});return true;
}
export function emitSources(w){
 if(w.ticks%4)return;
 const blocked=[];
 for(const s of w.sources){const y=s.y+(s.material===13?-2:2);let emitted=0;for(const dx of[-1,0,1])if(w.at(s.x+dx,y)===0){w.set(s.x+dx,y,s.material);emitted++;}if(!emitted&&[2,11,12].includes(s.material))blocked.push(s);}
 if(!blocked.length)return;
 const seen=new Uint8Array(240*160),queue=new Int32Array(240*160);let region=0;
 for(const s of blocked){
  const starts=[s.x-1,s.x,s.x+1].map(x=>(s.y+2)*240+x).filter(i=>w.cells[i]===s.material);
  if(!starts.length||starts.some(i=>seen[i]))continue;
  region++;let head=0,tail=0;queue[tail++]=starts[0];seen[starts[0]]=region;const rim=new Set();
  while(head<tail){const i=queue[head++],x=i%240,y=Math.floor(i/240);for(const j of [x>0?i-1:-1,x<239?i+1:-1,y>0?i-240:-1,y<159?i+240:-1]){if(j<0)continue;if(w.cells[j]===0)rim.add(j);else if(w.cells[j]===s.material&&!seen[j]){seen[j]=region;queue[tail++]=j;}}}
  // Every connected well contributes the same small flow. Lowest reachable
  // empty cells fill first; only a full basin pushes the surface higher.
  const pumps=blocked.filter(p=>p.material===s.material&&[-1,0,1].some(dx=>seen[(p.y+2)*240+p.x+dx]===region));
  const slots=[...rim].sort((a,b)=>Math.floor(b/240)-Math.floor(a/240)||Math.abs(a%240-s.x)-Math.abs(b%240-s.x));
  for(const i of slots.slice(0,pumps.length*3))w.set(i%240,Math.floor(i/240),s.material);
 }
}
export function restoreSources(s){
 if(s===undefined)return [];
 if(!Array.isArray(s)||s.length>24||s.some(p=>!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<2||p.x>237||p.y<2||p.y>157||!sourceMaterials.includes(p.material)))throw Error('Ugyldige brønner');
 return s.map(({x,y,material})=>({x,y,material}));
}
