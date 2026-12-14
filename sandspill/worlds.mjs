import {M,W,scene} from './engine.mjs?v=10';
import {sceneTools} from './scene-tools.mjs?v=10';
import {placeSource} from './sources.mjs?v=10';
export const worlds=[
 {id:'rain-factory',icon:'🌧️',title:'Regnfabrikken',description:'Et varmt kar, et kaldt tak og et blomsterbed.',tips:['Følg vannet fra brønnen. Hvor tar det veien?','Prøv å forandre taket eller lage en renne til blomstene.','Hva skjer hvis du slipper det varme og det kalde sammen?']},
 {id:'hanging-gardens',icon:'🌳',title:'De hengende hagene',description:'Små fosser, vått grus og et tre som vil vokse seg stort.',tips:['Følg bekkene fra den øverste hagen.','Prøv å lede mer vann til de plantene du liker best.','Treet kan drikke gjennom hele kroppen. Se etter nye greiner!']},
 {id:'island-world',icon:'🏝️',title:'Øybyggeren',description:'To brønner møter et hav. Hva vokser opp fra bunnen?',tips:['Følg strømmen som møter vannet.','Prøv å endre hvor de to brønnene slipper ut materiale.','Kan du bygge en bro eller gjøre plass til en plante på den nye øya?']},
 {id:'volcano',icon:'🌋',title:'Vulkanøya',description:'Et levende krater og et kjølig hav.',tips:['Kan du lede lavastrømmen ned til havet?','Prøv vann på den røde strømmen.','Brønnene holder vulkanen og havet i gang. Du kan viske dem bort.']},
 {id:'garden-world',icon:'🌷',title:'Den lille hagen',description:'Et vannet blomsterbed, et stort tre og en dam.',tips:['Gi frøene litt tid til å vokse.','Lag en bekk fra bedet til dammen.','Kan du få enda et stort tre til å vokse?']},
 {id:'river',icon:'🏞️',title:'Elva og demningen',description:'En liten bekk sildrer gjennom demningen.',tips:['Prøv å endre åpningen i demningen.','Hva skjer om åpningen blir større?','Kan du lage en bro over elva?']},
 {id:'ice-world',icon:'🏔️',title:'Is og glør',description:'Isfjell, en oljelampe og et varmt basseng.',tips:['Legg litt is over det varme bassenget.','Prøv å bygge et tak og se hvor dråpene tar veien.','Kan du forandre oljelampa så den varmer isen?']}
];
export function makeWorld(w,id){
 if(!worlds.some(p=>p.id===id))throw Error('Ukjent verden');scene(w,'blank');
 const {rect,cup,line,plant}=sceneTools(w);rect(0,156,W,4,M.WALL);
 if(id==='volcano'){
  for(let x=12;x<170;x++){const top=Math.floor(151-Math.max(0,99-Math.abs(x-90)*1.24));rect(x,top,1,156-top,M.WALL);}
  // A deep chamber, three submerged pumps and one open chimney. The rising
  // magma has to reach the crater before spilling down the mountain.
  rect(67,98,47,48,M.AIR);rect(84,49,13,51,M.AIR);
  rect(67,124,47,22,M.LAVA);rect(84,91,13,33,M.LAVA);
  for(const x of[74,90,106])placeSource(w,x,137,M.LAVA);
  rect(80,49,21,7,M.AIR);rect(174,138,66,18,M.WATER);rect(185,129,13,9,M.ICE);
  placeSource(w,213,143,M.WATER);
 }else if(id==='garden-world'){
  rect(12,142,117,14,M.WALL);rect(12,132,3,10,M.WALL);rect(125,132,4,10,M.WALL);rect(15,137,110,5,M.SOIL);
  for(const [x,kind]of[[28,2],[60,3],[92,1]])w.set(x,136,M.SEED,kind);
  rect(145,132,4,24,M.WALL);rect(217,132,4,24,M.WALL);rect(149,136,68,20,M.WATER);
  plant(185,135,1);placeSource(w,62,113,M.WATER);
 }else if(id==='river'){
  rect(0,143,92,13,M.WALL);rect(92,147,55,9,M.WALL);rect(147,152,93,4,M.WALL);
  rect(0,89,88,54,M.WATER);rect(88,82,5,61,M.WALL);rect(88,121,5,4,M.AIR);
  rect(152,145,80,7,M.WATER);rect(231,138,4,18,M.WALL);rect(122,137,9,10,M.ROCK);rect(17,140,30,3,M.SOIL);placeSource(w,28,55,M.WATER);
 }else if(id==='ice-world'){
  rect(10,99,65,57,M.ICE);rect(9,152,69,4,M.WALL);
  rect(124,133,4,23,M.WALL);rect(213,133,4,23,M.WALL);rect(128,139,85,17,M.LAVA);rect(135,73,69,8,M.ICE);
  cup(84,136,31,20);rect(88,148,23,4,M.OIL);for(let x=94;x<103;x++){w.set(x,147,M.BURNING_OIL);w.life[147*240+x]=750;}placeSource(w,99,121,M.OIL);
 }else if(id==='rain-factory'){
  rect(18,25,205,4,M.WALL);cup(34,124,68,13);rect(38,128,60,5,M.LAVA);
  cup(34,103,68,22);rect(38,114,60,7,M.WATER);placeSource(w,51,77,M.WATER);
  cup(128,132,93,24);rect(132,147,85,5,M.SOIL);
  for(const [x,kind]of[[148,2],[184,3],[206,0]])w.set(x,146,M.SEED,kind);
  line(110,116,137,135,2);rect(156,43,41,7,M.ICE);
 }else if(id==='hanging-gardens'){
  rect(10,86,76,4,M.WALL);rect(10,74,4,16,M.WALL);rect(82,74,4,5,M.WALL);rect(14,82,68,4,M.SOIL);
  w.set(30,81,M.SEED,2);w.set(60,81,M.SEED,3);placeSource(w,42,30,M.WATER);
  line(86,88,112,111,2);cup(98,108,60,20);rect(102,120,52,4,M.SOIL);w.set(123,119,M.SEED,2);
  rect(160,148,66,8,M.SOIL);rect(143,144,12,12,M.ROCK);plant(184,147,1,.15);placeSource(w,183,86,M.WATER);w.set(214,147,M.SEED,0);
 }else if(id==='island-world'){
  cup(25,100,190,56);rect(29,116,182,36,M.WATER);
  for(let x=75;x<122;x++){const top=Math.floor(145-Math.max(0,19-Math.abs(x-98)*.8));rect(x,top,1,152-top,M.ROCK);}
  rect(90,113,8,3,M.LAVA);rect(165,104,30,12,M.ICE);placeSource(w,93,65,M.LAVA);placeSource(w,115,88,M.WATER);
 }
}
