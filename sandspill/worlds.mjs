import {M,W,H,scene} from './engine.mjs?v=8';
export const worlds=[
 {id:'volcano',icon:'🌋',title:'Vulkanøya',description:'Et glødende fjell og et kjølig hav.',tips:['Kan du lede lavastrømmen ned til havet?','Prøv vann på den røde strømmen.','Kan du bygge en vei forbi vulkanen?']},
 {id:'garden-world',icon:'🌷',title:'Den lille hagen',description:'Bed, frø, trær og en dam.',tips:['Gi frøene litt vann, og vent.','Lag en bekk fra dammen til bedet.','Prøv vind over dammen.']},
 {id:'river',icon:'🏞️',title:'Elva og demningen',description:'Et vannmagasin venter bak demningen.',tips:['Visk bort en liten bit av demningen.','Hva skjer om åpningen blir større?','Kan du lage en bro over elva?']},
 {id:'ice-world',icon:'🏔️',title:'Is og glør',description:'Et isfjell, et varmt basseng og plass til å prøve.',tips:['Legg litt is over det varme bassenget.','Prøv å bygge et tak og se hvor dråpene tar veien.','Åpne «Slik leker du» hvis du vil prøve åpen bunn.']}
];
export function makeWorld(w,id){if(!worlds.some(p=>p.id===id))throw Error('Ukjent verden');scene(w,'blank');
const rect=(x,y,a,b,m)=>{for(let yy=y;yy<y+b;yy++)for(let xx=x;xx<x+a;xx++)w.set(xx,yy,m);};
rect(0,156,W,4,M.WALL);
if(id==='volcano'){
 for(let x=12;x<166;x++){let top=151-Math.max(0,92-Math.abs(x-90)*1.22);rect(x,Math.floor(top),1,156-Math.floor(top),M.WALL);}
 rect(75,58,42,34,M.AIR);rect(75,90,42,3,M.WALL);rect(78,63,36,27,M.LAVA);
 for(let n=0;n<61;n++){let x=110+n,y=Math.floor(78+n*.98);w.disk(x,y,3,M.AIR);}
 for(let n=0;n<61;n++){let x=110+n,y=Math.floor(78+n*.98);w.set(x,y,M.LAVA);w.set(x,y+1,M.LAVA);}
 rect(174,137,66,19,M.WATER);rect(182,132,6,5,M.ICE);
}else if(id==='garden-world'){
 rect(12,142,117,14,M.WALL);rect(15,137,110,5,M.SOIL);for(const [x,kind]of[[28,2],[60,3],[92,1]])w.set(x,136,M.SEED,kind);
 rect(145,132,4,24,M.WALL);rect(217,132,4,24,M.WALL);rect(149,136,68,20,M.WATER);
 rect(190,110,4,26,M.WOOD);for(let y=94;y<114;y++)for(let x=179;x<204;x++)if((x-191)**2+(y-104)**2<115){w.set(x,y,M.PLANT);w.life[y*W+x]=0;}
 rect(37,118,2,19,M.PLANT);for(let x=34;x<42;x++){w.set(x,118,M.PLANT);w.life[118*W+x]=0;}w.life[118*W+37]=0;
}else if(id==='river'){
 rect(0,143,92,13,M.WALL);rect(92,147,55,9,M.WALL);rect(147,152,93,4,M.WALL);
 rect(0,89,88,54,M.WATER);rect(88,82,5,61,M.WALL);
 rect(152,145,80,7,M.WATER);rect(231,138,4,18,M.WALL);
 rect(122,137,9,10,M.ROCK);rect(17,140,30,3,M.SOIL);
}else{
 rect(10,99,65,57,M.ICE);rect(9,152,69,4,M.WALL);
 rect(124,133,4,23,M.WALL);rect(213,133,4,23,M.WALL);rect(128,139,85,17,M.LAVA);
 rect(135,73,69,8,M.ICE);rect(86,149,22,7,M.WOOD);
}
}
