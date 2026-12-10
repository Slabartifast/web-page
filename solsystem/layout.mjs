import {AU,bodies,moons} from './data.mjs?v=4';
export const orderedBodies=[...bodies].sort((a,b)=>a.au-b.au);
export const belts=[{name:'Asteroidebeltet',inner:2.1,outer:3.3,color:'#d2b782'},{name:'Kuiperbeltet',inner:30,outer:50,color:'#73bdca'}];
export function overviewLayout(width,height,hideSun=false){
 const list=orderedBodies.filter(b=>!hideSun||b.id!=='sun');
 const extent=b=>b.id==='saturn'?1.8:1;
 const gap=50,pad=40,diameters=list.reduce((n,b)=>n+b.diameter*extent(b),0);
 const scale=Math.min(height*.56/Math.max(...list.map(b=>b.diameter)),(width-pad*2-gap*(list.length-1))/diameters);
 const radii=list.map(b=>b.diameter*scale/2);
 const spare=width-pad*2-radii.reduce((n,r,i)=>n+2*r*extent(list[i]),0);
 let cursor=pad;return list.map((body,i)=>{const r=radii[i],outer=r*extent(body),x=cursor+outer;cursor+=2*outer+spare/(list.length-1);return {body,x,y:height*.49,r};});
}
export const orbitRadius=(au,maxRadius)=>28+Math.log1p(au/.3)/Math.log1p(70/.3)*(maxRadius-28);
export function journeyPosition(body){return body.parent?bodies.find(b=>b.id===body.parent).au*AU+body.radius:body.au*AU;}
export const journeyObjects=showMoons=>[...bodies,...(showMoons?moons:[])].sort((a,b)=>journeyPosition(a)-journeyPosition(b));
export const overviewNote='Størrelser i samme skala, avstander skjematiske.';
export const moonJourneyNote='Månene vises ved moderplanetens store halvakse pluss gjennomsnittlig baneradius. Høyden i bildet er bare valgt for lesbarhet.';

export function labelLayout(items,width,height,measure){const boxes=[];return items.map(item=>{const half=Math.min(width/2-8,measure(item.name)/2+5);let found;for(let row=0;row<Math.floor(height*.6/18)&&!found;row++){const y=height*.76-row*18;for(let offset=0;offset<width;offset+=6){for(const sign of offset?[1,-1]:[1]){const x=Math.max(half+5,Math.min(width-half-5,item.x+offset*sign)),box={left:x-half,right:x+half,y};if(!boxes.some(b=>Math.abs(b.y-y)<17&&box.left<b.right+3&&box.right>b.left-3)){found={...item,...box,x};break;}}if(found)break;}}if(!found)throw Error('Label space exhausted');boxes.push(found);return found;});}
