import {AU,bodies,moons} from './data.mjs?v=4';
export const orderedBodies=[...bodies].sort((a,b)=>a.au-b.au);
export const belts=[{name:'Asteroidebeltet',inner:2.1,outer:3.3,color:'#d2b782'},{name:'Kuiperbeltet',inner:30,outer:50,color:'#73bdca'}];
export function overviewLayout(width,height,hideSun=false){
 const list=orderedBodies.filter(b=>!hideSun||b.id!=='sun');
 const extent=b=>b.id==='saturn'?1.8:1;
 const gap=24,pad=28,diameters=list.reduce((n,b)=>n+b.diameter*extent(b),0);
 const scale=Math.min(height*.56/Math.max(...list.map(b=>b.diameter)),(width-pad*2-gap*(list.length-1))/diameters);
 const radii=list.map(b=>b.diameter*scale/2);
 const spare=width-pad*2-radii.reduce((n,r,i)=>n+2*r*extent(list[i]),0);
 let cursor=pad;return list.map((body,i)=>{const r=radii[i],outer=r*extent(body),x=cursor+outer;cursor+=2*outer+spare/(list.length-1);return {body,x,y:height*.49,r};});
}
export const orbitRadius=(au,maxRadius)=>28+Math.log1p(au/.3)/Math.log1p(70/.3)*(maxRadius-28);
export function journeyPosition(body){return body.parent?bodies.find(b=>b.id===body.parent).au*AU+body.radius:body.au*AU;}
export const journeyObjects=showMoons=>[...bodies,...(showMoons?moons:[])].sort((a,b)=>journeyPosition(a)-journeyPosition(b));
export const overviewNote='Alle viste kuler har samme diameterskala. Avstandene mellom dem er tilpasset plassen, ikke i målestokk. Små objekter er derfor virkelig små; bruk knappene for å velge dem.';
export const moonJourneyNote='Månene legges skjematisk på utsiden av moderplanetens store halvakse, med sin gjennomsnittlige baneradius som tillegg. Dette er en lokal avstandssammenligning, ikke månens faktiske solavstand. De vertikale prikkstrekene er hjelpelinjer til avstandsaksen, ikke banehelning eller månebaner. Høydeforskjellene gjør navnene lesbare.';
