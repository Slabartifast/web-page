import {sceneTools} from './scene-tools.mjs?v=12';
export const buildingChallenges=[
 {id:'tnt-cup',icon:'🧨',title:'Grus til værs',text:'Bruk TNT til å skyte minst 5 gruskorn oppi koppen. Tegn alt du trenger selv.',goal:5,tool:16},
 {id:'salt-back',icon:'🧂',title:'Skatten i saltvannet',text:'Få minst 12 saltkorn tilbake fra saltvannet. Tegn utstyret du vil bruke.',goal:12,tool:16},
 {id:'rain-builder',icon:'🌧️',title:'Ditt eget regnvær',text:'Lag regn fra et tak du tegner selv. Få minst 20 dråper til å falle fra taket.',goal:20,tool:16}
];
export const buildingTargets={'tnt-cup':{x:164,y:130,w:56,h:22,material:3}};
export function buildChallenge(w,id){
 const {rect,cup}=sceneTools(w);rect(0,156,240,4,16);
 if(id==='tnt-cup')cup(160,126,64,30);
 if(id==='salt-back')rect(96,80,48,8,21);
}
export function buildingProgress(w,id){
 if(id==='salt-back')return w.saltRecovered;
 if(id==='rain-builder')return w.roofRain;
 const t=buildingTargets[id];if(!t)return 0;
 let count=0;for(let y=t.y;y<t.y+t.h;y++)for(let x=t.x;x<t.x+t.w;x++){const i=y*240+x;if(w.cells[i]===3&&w.discovery[i]===1)count++;}return count;
}
