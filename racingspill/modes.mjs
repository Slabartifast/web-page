export const MODES={race:'Enkeltløp',cup:'Cup · tre baner',elimination:'Utslagsløp',time:'Tidskjøring'};
export function randomGenerator(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
export function createCup(settings,seed=Math.floor(Math.random()*4294967296)){
 const tracks=['circle','eight','twist'],start=tracks.indexOf(settings.track);
 return {seed,tracks:[...tracks.slice(start),...tracks.slice(0,start)],round:0,results:[],totals:Array(settings.count).fill(0),wins:Array(settings.count).fill(0)};
}
export function scoreCup(cup,order){
 if(cup.results.length>cup.round)return;
 const points=[10,8,6,5,4,3,2,1];cup.results.push(order.map(c=>c.id));
 order.forEach((car,i)=>{cup.totals[car.id]+=points[i]||0;if(i===0)cup.wins[car.id]++;});
}
export function cupOrder(cup){const last=cup.results.at(-1)||[];return cup.totals.map((points,id)=>({id,points,wins:cup.wins[id]})).sort((a,b)=>b.points-a.points||b.wins-a.wins||last.indexOf(a.id)-last.indexOf(b.id)||a.id-b.id);}
export function timeScore(seconds){const ms=Math.round(seconds*1000);return Number.isFinite(ms)&&ms>=5000&&ms<=600000?3600000-ms:null;}
export function scoreTime(score){return (3600000-score)/1000;}
