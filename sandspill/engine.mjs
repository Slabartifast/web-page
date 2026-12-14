import {wellChallenges,buildWellChallenge,wellProgress,wellTargets} from './well-challenges.mjs?v=10';
import {placeSource,emitSources,restoreSources,sourceMaterials} from './sources.mjs?v=10';
import {transferHeat} from './heat.mjs?v=10';
import {growPlants} from './plants.mjs?v=10';
import {detonate,flyParticles} from './blast.mjs?v=10';
import {placeWorm,stepWorms} from './worms.mjs?v=10';
export const W=240,H=160;
export const M={AIR:0,SAND:1,WATER:2,ROCK:3,SOIL:4,SEED:5,WOOD:6,FIRE:7,ICE:8,PLANT:9,STEAM:10,LAVA:11,OIL:12,GAS:13,SMOKE:14,SPARK:15,WALL:16,MUD:17,BURNING_OIL:18,TNT:19,SALT:20,BRINE:21};
export const materials=[
[1,'Sand','⏳','#e9b75d','Sand faller, synker i vann og kan blåses av vinden.'],
[2,'Vann','💧','#52b9ef','Vann renner, slukker ild og kjøler lava til stein.'],
[3,'Grus','🪨','#99a7b7','Grus faller, slipper vann gjennom og kan slipes til sand. Bruk Vegg hvis du vil bygge noe som står fast.'],
[16,'Vegg','🧱','#71828e','Vegg står fast og leder varme. Tynne vegger varmes raskere enn tykke. Prøv en stekepanne over et bål!'],
[4,'Jord','🌱','#a77650','Frø i jord spirer når vannet kommer nær.'],
[5,'Frø','🌻','#d5e66d','Frø spirer i våt jord. Plantene drikker vann og vokser inn i det!'],
[6,'Tre','🪵','#b48358','Tre står fast og brenner når ild eller lava kommer nær.'],
[8,'Is','🧊','#b2edf2','Varme stiger! Is kan smelte over et bål, også uten å berøre flammen.'],
[7,'Ild','🔥','#ff9869','Flammer, røyk og gnister stiger. Vann slukker bålet.'],
[11,'Lava','🌋','#ff663b','Lava flyter sakte, varmer og tenner på tre. Vann kjøler lava til grus og damp.'],
[12,'Olje','🛢️','#bd8951','Olje flyter på vann. Lun olje kan bli gass; antent olje mater flammer lenge, som i en liten lampe.'],
[13,'Gass','☁️','#c4afe9','Denne lekegassen er lettere enn luft og brennbar. Den stiger og fyller rom under tak.'],
[19,'TNT','🧨','#d85650','TNT tennes av ild eller sterk varme. Mer TNT gir et større puff. Grus er tyngre enn sand, og vegger stopper og leder trykkbølgen. Dette er bare spillfysikk.'],
[20,'Salt','🧂','#f6f0de','Salt løser seg i vann og kan smelte is. Saltvann trenger mer varme før det koker. Når vannet fordamper, blir salt igjen.'],
[101,'Mark','🪱','#d78c9c','Ett trykk plasserer én mark. De graver i jord og formerer seg langsomt der det er fuktig jord og mange plantedeler. Maks 32 mark.'],
[100,'Brønn','🚰','#99d4de','Plasser en brønn som slipper ut materiale hele tiden. Velg innhold under Brønn. Viskelæret fjerner den.'],
[99,'Vind','🌬️','#b6dcd4','Dra for å blåse i den retningen! Hold stille for å fortsette.'],
[0,'Viskelær','◌','#eee9e0','Visk ut en tunnel eller gjør plass til noe nytt.']
].map(([id,name,icon,color,hint])=>({id,name,icon,color,hint}));
const dirs=[[0,-1],[-1,0],[1,0],[0,1]];
export class World{
 constructor(random=Math.random){this.worms=[];this.blasts=0;for(const field of ['vx','vy','rx','ry'])this[field]=new Float32Array(W*H);this.cells=new Uint8Array(W*H);this.life=new Uint16Array(W*H);this.heat=new Float32Array(W*H);this.wx=new Float32Array(W*H);this.wy=new Float32Array(W*H);this.nextHeat=new Float32Array(W*H);this.species=new Uint8Array(W*H);this.parts=new Uint8Array(W*H);this.roots=new Uint16Array(W*H);this.seedType=0;this.sources=[];this.sourceMaterial=2;this.random=random;this.ticks=0;this.grown=0;this.melted=0;this.quenched=0;this.burnedOil=0;this.burnedGas=0;this.windMoved=0;this.openBottom=false;this.cooling=new Uint8Array(W*H);this.sap=new Uint8Array(W*H);this.rainMade=0;this.filtered=0;this.mudMade=0;this.mudDried=0;}
 at(x,y){return x<0||x>=W||y<0||y>=H?M.WALL:this.cells[y*W+x];}
 set(x,y,m,species=0){if(x<0||x>=W||y<0||y>=H)return;let i=y*W+x;this.cells[i]=m;for(const field of ['vx','vy','rx','ry'])this[field][i]=0;this.species[i]=m===M.SEED||m===M.PLANT?species:0;this.parts[i]=0;this.roots[i]=0;this.cooling[i]=0;this.sap[i]=0;this.life[i]=m===M.BURNING_OIL?600+Math.floor(this.random()*301):m===M.FIRE?50+Math.floor(this.random()*60):m===M.STEAM?220:m===M.SMOKE?90:m===M.SPARK?12:m===M.PLANT?18:0;}
 worm(x,y){return placeWorm(this,x,y);}
 source(x,y){return placeSource(this,x,y);}
 disk(x,y,r,m){if(m===0)this.worms=this.worms.filter(p=>Math.hypot(p.x-x,p.y-y)>r+2);if(m===0)this.sources=this.sources.filter(s=>Math.hypot(s.x-x,s.y-y)>r+2);if(m===99){this.blow(x,y,r*3,2,0);return;}for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)if(j*j+k*k<=r*r&&(m===0||this.at(x+k,y+j)===0||m===M.WALL))this.set(x+k,y+j,m,m===M.SEED?this.seedType:0);}
 blow(x,y,r,dx,dy){const len=Math.hypot(dx,dy)||1;for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){let xx=x+k,yy=y+j;if(xx<0||xx>=W||yy<0||yy>=H||k*k+j*j>r*r)continue;let i=yy*W+xx;if(this.cells[i]===M.WALL)continue;let force=2.8*(1-Math.hypot(k,j)/(r+1));this.wx[i]=dx/len*force;this.wy[i]=dy/len*force;}}
 snapshot(){const s={worms:this.worms.map(p=>({...p})),sources:this.sources.map(s=>({...s})),sourceMaterial:this.sourceMaterial,seedType:this.seedType,species:Array.from(this.species),parts:Array.from(this.parts),roots:Array.from(this.roots),cells:Array.from(this.cells),life:Array.from(this.life),cooling:Array.from(this.cooling),sap:Array.from(this.sap)};for(const k of['heat','wx','wy','vx','vy','rx','ry'])s[k]=Array.from(this[k],v=>Math.round(v*100)/100);for(const k of['grown','melted','quenched','burnedOil','burnedGas','windMoved','rainMade','filtered','mudMade','mudDried'])s[k]=this[k];s.openBottom=this.openBottom;return s;}
 restore(s){if(s?.worms!==undefined&&(!Array.isArray(s.worms)||s.worms.length>32||s.worms.some(p=>!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.x>=W||p.y<0||p.y>=H||!Number.isInteger(p.age)||p.age<0||p.age>10000)))throw Error('Ugyldige mark');this.worms=(s?.worms||[]).map(p=>({...p}));const sources=restoreSources(s?.sources);if(s?.sourceMaterial!==undefined&&!sourceMaterials.includes(s.sourceMaterial))throw Error('Ugyldig brønnmateriale');const valid=(a,max)=>Array.isArray(a)&&a.length===W*H&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=max);if(!s||!valid(s.cells,21)||!valid(s.life,65535))throw Error('Ugyldig verden');for(const k of['heat','wx','wy','vx','vy','rx','ry'])if(s[k]&&(!Array.isArray(s[k])||s[k].length!==W*H||!s[k].every(n=>Number.isFinite(n)&&Math.abs(n)<=2000)))throw Error('Ugyldig felt');for(const [field,max]of [['species',3],['parts',4],['roots',W*H]])if(s[field]&&!valid(s[field],max))throw Error('Ugyldig plantedata');if(s.seedType!==undefined&&(!Number.isInteger(s.seedType)||s.seedType<0||s.seedType>3))throw Error('Ugyldig frøtype');for(const field of ['species','parts','roots']){this[field].fill(0);if(s[field])this[field].set(s[field]);}this.seedType=s.seedType||0;if(s.cooling&&!valid(s.cooling,2))throw Error('Ugyldig nedkjøling');if(s.sap&&!valid(s.sap,4))throw Error('Ugyldig plantesaft');this.sap.fill(0);if(s.sap)this.sap.set(s.sap);this.cooling.fill(0);if(s.cooling)this.cooling.set(s.cooling);this.sources=sources;this.sourceMaterial=s.sourceMaterial||2;this.openBottom=s.openBottom===true;this.cells.set(s.cells);this.life.set(s.life);for(const k of['heat','wx','wy','vx','vy','rx','ry']){this[k].fill(0);if(s[k])this[k].set(s[k]);}for(const k of['grown','melted','quenched','burnedOil','burnedGas','windMoved','rainMade','filtered','mudMade','mudDried'])this[k]=Number.isFinite(s[k])?Math.max(0,s[k]):0;}
 evaporate(x,y){if(this.at(x,y)===M.BRINE){const outlet=dirs.find(([dx,dy])=>this.at(x+dx,y+dy)===M.AIR);if(!outlet)return false;this.set(x,y,M.SALT);this.set(x+outlet[0],y+outlet[1],this.random()<.85?M.STEAM:M.AIR);return true;}this.set(x,y,this.random()<.85?M.STEAM:M.AIR);return true;}
 ignite(x,y){const n=this.at(x,y);if(n===M.TNT){this.heat[y*W+x]=200;return;}if([M.WOOD,M.PLANT,M.SEED,M.OIL,M.GAS].includes(n)){if(n===M.OIL){this.burnedOil++;this.set(x,y,M.BURNING_OIL);return;}if(n===M.GAS){this.burnedGas++;this.blow(x,y,9,(this.random()-.5)*1.5,-1);}this.set(x,y,M.FIRE);}}
 step(){const done=new Uint8Array(W*H);this.ticks++;emitSources(this);stepWorms(this);const reverse=this.ticks%2;if(this.ticks%6===0)growPlants(this);
 transferHeat(this,W,H);
 flyParticles(this,done);
 const move=(x,y,nx,ny)=>{if(nx<0||nx>=W||ny<0||ny>=H)return false;let i=y*W+x,j=ny*W+nx,a=this.cells[i],b=this.cells[j];const gas=[M.GAS,M.SMOKE,M.STEAM,M.SPARK];let allowed=b===0||gas.includes(b)&&!gas.includes(a)&&a!==M.FIRE||([M.SAND,M.SEED,M.SOIL,M.ROCK,M.LAVA,M.MUD,M.TNT,M.SALT].includes(a)&&[M.WATER,M.OIL,M.BURNING_OIL,M.BRINE].includes(b))||([M.WATER,M.BRINE].includes(a)&&[M.OIL,M.BURNING_OIL].includes(b)&&ny>=y)||([M.OIL,M.BURNING_OIL].includes(a)&&[M.WATER,M.BRINE].includes(b)&&ny<y);if(!allowed)return false;this.cells[i]=b;this.cells[j]=a;[this.life[i],this.life[j]]=[this.life[j],this.life[i]];[this.cooling[i],this.cooling[j]]=[this.cooling[j],this.cooling[i]];for(const a of [this.species,this.parts,this.roots,this.sap,this.vx,this.vy,this.rx,this.ry])[a[i],a[j]]=[a[j],a[i]];done[i]=done[j]=1;return true;};
 for(let y=H-1;y>=0;y--)for(let xx=0;xx<W;xx++){let x=reverse?W-1-xx:xx,i=y*W+x,m=this.cells[i];if(!m||done[i])continue;if(this.openBottom&&y===H-1&&[M.SAND,M.WATER,M.ROCK,M.SOIL,M.SEED,M.OIL,M.LAVA,M.MUD,M.BURNING_OIL,M.TNT,M.SALT,M.BRINE].includes(m)){this.set(x,y,0);continue;}const d=this.random()<.5?-1:1,near=type=>dirs.some(([a,b])=>this.at(x+a,y+b)===type);
 if(m===M.TNT&&(this.heat[i]>85||near(M.FIRE)||near(M.LAVA)||near(M.SPARK))){detonate(this,i);continue;}
 if(m===M.SALT){let dissolved=false;for(const[dx,dy]of dirs){const n=this.at(x+dx,y+dy);if(n===M.WATER||n===M.ICE){this.set(x+dx,y+dy,M.BRINE);this.set(x,y,M.AIR);if(n===M.ICE)this.melted++;this.heat[(y+dy)*W+x+dx]*=.3;dissolved=true;break;}}if(dissolved)continue;}
 if(m===M.BRINE&&this.heat[i]>92){this.evaporate(x,y);continue;}
 if(m===M.WALL||m===M.WOOD){if(m===M.WOOD&&this.heat[i]>55)this.ignite(x,y);continue;}
 if(m===M.ICE){if(this.heat[i]>16||near(M.LAVA)||near(M.FIRE)){this.set(x,y,M.WATER);this.melted++;this.heat[i]*=.25;}continue;}
 if(m===M.SEED){let soil=false,wet=false;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){soil ||= [M.SOIL,M.MUD].includes(this.at(x+a,y+b));wet ||= [M.WATER,M.MUD].includes(this.at(x+a,y+b));}if(soil&&wet){const species=this.species[i];this.set(x,y,M.PLANT,species);this.roots[i]=i+1;this.grown++;continue;}}
 if(m===M.PLANT){if(this.life[i]>0)this.life[i]--;if(this.heat[i]>65)this.ignite(x,y);continue;}
 if(m===M.SOIL&&near(M.WATER)&&this.ticks%12===0){for(const[a,b]of dirs)if(this.at(x+a,y+b)===M.WATER){this.set(x+a,y+b,0);this.set(x,y,M.MUD);this.mudMade++;break;}continue;}
 if(m===M.MUD){if(this.heat[i]>45||near(M.FIRE)||near(M.LAVA)){this.set(x,y,M.SOIL);this.mudDried++;if(this.at(x,y-1)===0)this.evaporate(x,y-1);}else if(this.ticks%3===0)move(x,y,x,y+1)||move(x,y,x+d,y+1)||move(x,y,x+d,y);continue;}
 if(m===M.ROCK){if(this.cooling[i]&&this.ticks%3===0){if(this.heat[i]>55&&this.at(x,y-1)===0){this.cooling[i]=0;this.evaporate(x,y-1);}else{for(const[dx,dy]of [[0,1],[d,1],[-d,1]]){const j=(y+dy)*W+x+dx,n=this.at(x+dx,y+dy);if(n===M.ROCK&&this.cooling[j]===0){this.cooling[j]=1;this.cooling[i]=0;break;}if(n===0){this.set(x+dx,y+dy,M.WATER);this.filtered++;this.cooling[i]=0;break;}}}}if(this.heat[i]>240){if(++this.life[i]>90){this.set(x,y,M.LAVA);continue;}}else this.life[i]=0;if(!this.cooling[i]&&near(M.WATER)&&this.random()<.0015){this.set(x,y,M.SAND);continue;}}
 if(m===M.OIL&&this.heat[i]>24&&this.heat[i]<100&&this.random()<.006){this.set(x,y,M.GAS);continue;}
 if(m===M.LAVA){if(near(M.WATER)||near(M.BRINE)){for(const[a,b]of dirs){if(this.cooling[i]>=2)break;if([M.WATER,M.BRINE].includes(this.at(x+a,y+b))&&this.evaporate(x+a,y+b))this.cooling[i]++;}if(this.cooling[i]>=2){this.set(x,y,M.ROCK);this.heat[i]*=.05;this.quenched++;continue;}}for(const[a,b]of dirs)this.ignite(x+a,y+b);if(this.ticks%3===0)move(x,y,x,y+1)||move(x,y,x+d,y+1)||move(x,y,x+d,y);continue;}
 if(m===M.BURNING_OIL){if(near(M.WATER)||near(M.BRINE)){this.set(x,y,M.OIL);continue;}if(this.life[i]===0){this.set(x,y,0);continue;}this.life[i]--;if(this.at(x,y-1)===0&&this.ticks%8===0)this.set(x,y-1,M.FIRE);if(this.at(x,y-1)===M.SMOKE&&this.ticks%12===0)this.set(x,y-1,M.FIRE);}
 if(m===M.FIRE){if(near(M.WATER)||near(M.BRINE)){this.set(x,y,M.SMOKE);continue;}if(this.life[i]===0){this.set(x,y,this.random()<.6?M.SMOKE:0);continue;}this.life[i]--;for(const[a,b]of dirs)if(this.random()<.28)this.ignite(x+a,y+b);if(this.at(x,y-1)===0&&this.random()<.12)this.set(x,y-1,this.random()<.65?M.SMOKE:M.SPARK);if(this.ticks%3===0)move(x,y,x,y-1)||move(x,y,x+d,y-1);continue;}
 if(m===M.GAS&&(near(M.FIRE)||this.heat[i]>100)){this.ignite(x,y);continue;}
 if(m===M.WATER&&this.ticks%3===0&&near(M.ROCK)){let soaked=false;for(const[dx,dy]of dirs){const j=(y+dy)*W+x+dx;if(this.at(x+dx,y+dy)===M.ROCK&&!this.cooling[j]){this.cooling[j]=1;this.set(x,y,0);soaked=true;break;}}if(soaked)continue;}
 if(m===M.WATER&&near(M.FIRE)){for(const[a,b]of dirs)if(this.at(x+a,y+b)===M.FIRE)this.set(x+a,y+b,M.SMOKE);if(this.random()<.15){this.evaporate(x,y);continue;}}
 if(m===M.WATER&&this.heat[i]>80){this.evaporate(x,y);continue;}
 if(m===M.OIL&&(near(M.FIRE)||near(M.BURNING_OIL)&&this.random()<.02||this.heat[i]>110)){this.ignite(x,y);continue;}
 // Wind affects light material, not rocks, ice, walls or rooted plants.
 if([M.SAND,M.SEED,M.SOIL,M.WATER,M.OIL,M.BURNING_OIL,M.GAS,M.SMOKE,M.STEAM,M.SPARK].includes(m)){let wx=this.wx[i],wy=this.wy[i],threshold=[M.GAS,M.SMOKE,M.STEAM,M.SPARK].includes(m)?.15:.4;if(Math.max(Math.abs(wx),Math.abs(wy))>threshold&&this.random()<.8){if(move(x,y,x+(Math.abs(wx)>threshold?Math.sign(wx):0),y+(Math.abs(wy)>threshold?Math.sign(wy):0))){this.windMoved++;continue;}}}
 if([M.GAS,M.SMOKE,M.STEAM,M.SPARK].includes(m)){if(m!==M.GAS){if(this.life[i]===0){this.set(x,y,m===M.STEAM?M.WATER:0);continue;}this.life[i]--;}if(m===M.STEAM&&(y===0||([M.WALL,M.ICE,M.WOOD].includes(this.at(x,y-1))&&this.life[i]<200&&this.heat[i]<35))){this.set(x,y,M.WATER);this.rainMade++;continue;}if(y===0||(m===M.STEAM&&(x===0||x===W-1))){this.set(x,y,0);continue;}if(m===M.STEAM&&this.random()<.4&&move(x,y,x+d,y-1))continue;move(x,y,x,y-1)||move(x,y,x+d,y-1)||move(x,y,x+d,y)||move(x,y,x-d,y);continue;}
 if([M.SAND,M.ROCK,M.SOIL,M.SEED,M.TNT,M.SALT].includes(m)){move(x,y,x,y+1)||move(x,y,x+d,y+1)||move(x,y,x-d,y+1);continue;}
 if([M.WATER,M.OIL,M.BURNING_OIL,M.BRINE].includes(m)){if(this.ticks%3===0&&this.at(x,y+1)===M.ROCK){let depth=1;while(depth<8&&this.at(x,y+depth)===M.ROCK)depth++;if(move(x,y,x,y+depth))continue;}if([M.OIL,M.BURNING_OIL].includes(m)&&[M.WATER,M.BRINE].includes(this.at(x,y-1))){move(x,y,x,y-1);continue;}move(x,y,x,y+1)||move(x,y,x+d,y+1)||move(x,y,x-d,y+1)||move(x,y,x+d,y)||move(x,y,x-d,y);}
 }
 }
}
export const challenges=[...wellChallenges,
{id:'rain',icon:'🌧️',title:'Regn i rommet',text:'Kan du få tjue regndråper til å falle under taket?',hints:['Undersøk det som står under taket. Hva kan du forandre?','Hva pleier å skje med vann når det blir varmt?','Prøv å varme opp vannet med ild ved veden. Følg det som stiger.'],goal:20,tool:1},
{id:'filter',icon:'🪨',title:'Gjennom gruset',text:'Få vannet til å finne veien ned i det nederste gruslaget.',hints:['Se hvordan gruset ligger. Det er noe annet enn en fast vegg.','Prøv å helle litt vann på gruset og vent.','Hold vannpenselen over grushaugen. Se etter blått, vått grus lenger nede.'],goal:20,tool:0},
{id:'mud-cycle',icon:'🌱',title:'Fra vått til tørt',text:'Få tolv jordkorn til å skifte form – og tilbake igjen.',hints:['Se på jorda. Prøv å forandre den.','Undersøk hva vann gjør med jorda.','Prøv deretter varme på den våte jorda.'],goal:12,tool:1},

{id:'garden',icon:'🌻',title:'Vekk hagen',text:'Vann de tre frøene og la de små plantene vokse litt. Det tar litt tid!',tip:'Hell vann rundt frøene. Plantene vokser også videre inn i vannet.',goal:12,tool:2},
{id:'ice',icon:'🧊',title:'Varme stiger',text:'Tenn på veden under isen. Klarer varmen å smelte 50 isbiter?',tip:'Velg ild og tegn på den tomme plassen rett over veden.',goal:50,tool:7},
{id:'cup',icon:'💧',title:'Fyll skålen',text:'Fyll skålen med vann. Veggene holder vannet på plass.',tip:'Tegn vann inne i skålen, nederst mellom veggene.',goal:350,tool:2},
{id:'float',icon:'🛢️',title:'Olje på toppen',text:'Hell olje i vannkaret. Samle minst 80 oljedråper på toppen!',tip:'Tegn olje like over vannflaten. Se at olje flyter oppå vannet.',goal:80,tool:12},
{id:'gas',icon:'☁️',title:'Fang en sky',text:'Slipp gass under taket og fyll rommet med en lilla sky.',tip:'Tegn gass midt under åpningen. Se hvordan den stiger opp!',goal:100,tool:13},
{id:'wind',icon:'🌬️',title:'Sand på tur',text:'Blås sanden over til høyre side av verdenen.',tip:'Dra vinden mot høyre gjennom sandhaugen. Følg etter sanden med penselen!',goal:30,tool:99},
{id:'lava',icon:'🌋',title:'Lag nytt grus',text:'Kjøl ned lava med vann og lag minst 10 nye gruskorn.',tip:'Tegn vann over eller inntil den glødende lavaen.',goal:10,tool:2},
{id:'flame',icon:'🔥',title:'Den lille oljelampa',text:'Tenn på oljen. La minst 35 oljedråper bli til flammer.',tip:'Tegn ild rett over oljen. Følg med på røyk og flammer!',goal:35,tool:7}
];
export function progress(w,id){if(wellTargets[id])return wellProgress(w,id);if(id==='rain')return w.rainMade;if(id==='filter'){let wet=0;for(let y=143;y<153;y++)for(let x=80;x<161;x++)if(w.at(x,y)===M.ROCK&&w.cooling[y*W+x])wet++;return wet;}if(id==='mud-cycle')return Math.min(w.mudMade,w.mudDried);if(id==='garden')return w.grown;if(id==='ice')return w.melted;if(id==='lava')return w.quenched;if(id==='flame')return w.burnedOil;let n=0;const boxes={cup:[80,110,160,145,M.WATER],float:[60,66,180,95,M.OIL],gas:[80,24,160,65,M.GAS],wind:[130,100,239,156,M.SAND]};const b=boxes[id];if(b)for(let y=b[1];y<b[3];y++)for(let x=b[0];x<b[2];x++)if(w.at(x,y)===b[4])n++;return n;}
export function scene(w,id='free'){w.sources=[];w.worms=[];w.blasts=0;for(const field of ['vx','vy','rx','ry'])w[field].fill(0);for(const k of['cells','life','heat','wx','wy','cooling','sap','species','parts','roots'])w[k].fill(0);for(const k of['grown','melted','quenched','burnedOil','burnedGas','windMoved','rainMade','filtered','mudMade','mudDried'])w[k]=0;
 const rect=(x,y,a,b,m)=>{for(let j=y;j<y+b;j++)for(let i=x;i<x+a;i++)w.set(i,j,m);},cup=(x,y,width,height)=>{rect(x,y,4,height,M.WALL);rect(x+width-4,y,4,height,M.WALL);rect(x,y+height-4,width,4,M.WALL);};
 if(wellTargets[id]){buildWellChallenge(w,id);}
 else if(id==='rain'){rect(0,156,240,4,M.WALL);rect(55,35,130,4,M.WALL);cup(75,113,70,43);rect(79,151,62,1,M.WOOD);rect(79,137,62,3,M.ICE);rect(80,124,60,13,M.WATER);}
 else if(id==='filter'){rect(0,156,240,4,M.WALL);cup(65,100,110,56);rect(84,131,72,21,M.ROCK);}
 else if(id==='mud-cycle'){rect(0,156,240,4,M.WALL);rect(65,135,110,21,M.SOIL);}
 else if(id==='garden'){rect(25,142,190,18,M.SOIL);for(let x of[65,120,175])rect(x,141,1,1,M.SEED);}
 else if(id==='ice'){rect(0,154,240,6,M.WALL);rect(95,111,50,18,M.ICE);rect(99,142,42,12,M.WOOD);}
 else if(id==='cup'){cup(75,90,90,60);}
 else if(id==='float'){cup(55,62,130,88);rect(59,90,122,56,M.WATER);}
 else if(id==='gas'){rect(76,20,88,4,M.WALL);rect(76,20,4,50,M.WALL);rect(160,20,4,50,M.WALL);}
 else if(id==='wind'){rect(0,156,240,4,M.WALL);rect(70,140,25,16,M.SAND);}
 else if(id==='lava'){cup(60,100,120,54);rect(65,125,110,25,M.LAVA);}
 else if(id==='flame'){cup(75,125,90,30);rect(80,140,80,10,M.OIL);}
 else if(id==='free'){rect(0,153,240,7,M.WALL);for(let x=0;x<W;x++){let h=Math.round(7+12*Math.sin(x/45)**2);rect(x,153-h,1,h,M.SAND);}rect(25,137,35,5,M.SOIL);rect(31,134,2,3,M.SEED);rect(46,134,2,3,M.SEED);}
}
