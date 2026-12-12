// Fixed sources are separate from moving matter. Never overwrite a blocked outlet.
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
 for(const s of w.sources){const y=s.y+(s.material===13?-2:2);for(const dx of[-1,0,1])if(w.at(s.x+dx,y)===0)w.set(s.x+dx,y,s.material);}
}
export function restoreSources(s){
 if(s===undefined)return [];
 if(!Array.isArray(s)||s.length>24||s.some(p=>!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<2||p.x>237||p.y<2||p.y>157||!sourceMaterials.includes(p.material)))throw Error('Ugyldige brønner');
 return s.map(({x,y,material})=>({x,y,material}));
}
