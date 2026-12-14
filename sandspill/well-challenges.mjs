import {sceneTools} from './scene-tools.mjs?v=11';
import {placeSource} from './sources.mjs?v=11';
export const wellChallenges=[
 {id:'well-pond',icon:'🏞️',title:'Bekken til dammen',text:'Få bekken fra brønnen til å fylle den tomme dammen.',hints:['Følg vannet. Hvor havner det nå, og hvor vil du ha det?','Vann følger underlaget og renner nedover. Kan du forandre veien?','Prøv en skrå vegg fra åpningen ved bekken og bort mot dammen.'],goal:100,tool:16},
 {id:'well-sand',icon:'⏳',title:'Sanden i beholderen',text:'Få sanden fra brønnen ned i beholderen.',hints:['Følg sanden. Hva stopper den?','Kan du forandre noe som ligger mellom brønnen og beholderen?','En liten åpning i taket kan være nok. Viskelæret kan lage åpninger.'],goal:80,tool:1}
];
export const wellTargets={
 'well-pond':{x:159,y:120,w:62,h:32,material:2},
 'well-sand':{x:144,y:119,w:62,h:33,material:1}
};
export function wellProgress(w,id){const t=wellTargets[id];if(!t)return 0;let n=0;for(let y=t.y;y<t.y+t.h;y++)for(let x=t.x;x<t.x+t.w;x++)if(w.at(x,y)===t.material)n++;return n;}
export function buildWellChallenge(w,id){
 const {rect,cup}=sceneTools(w);rect(0,156,240,4,16);
 if(id==='well-pond'){
  rect(15,52,4,40,16);rect(15,88,80,4,16);rect(91,52,4,28,16);
  rect(19,77,72,11,2);cup(155,116,70,40);placeSource(w,45,38,2);w.sourceMaterial=2;
 }else if(id==='well-sand'){
  cup(140,115,70,41);rect(104,78,124,4,16);placeSource(w,174,25,1);w.sourceMaterial=1;
 }
}
