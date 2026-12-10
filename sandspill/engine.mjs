export const W=240,H=160;
export const M={AIR:0,SAND:1,WATER:2,ROCK:3,SOIL:4,SEED:5,WOOD:6,FIRE:7,ICE:8,PLANT:9,STEAM:10};
export const materials=[
 {id:1,name:'Sand',icon:'⏳',color:'#e9b75d',hint:'Sand faller og legger seg i hauger.'},
 {id:2,name:'Vann',icon:'💧',color:'#52b9ef',hint:'Vann renner ned og sprer seg til sidene.'},
 {id:3,name:'Stein',icon:'🪨',color:'#99a7b7',hint:'Stein står stille. Tegn en demning eller en skål!'},
 {id:4,name:'Jord',icon:'🌱',color:'#a77650',hint:'Legg et frø på jord og gi det vann.'},
 {id:5,name:'Frø',icon:'🌻',color:'#d5e66d',hint:'Frø trenger jord og vann for å spire her.'},
 {id:6,name:'Tre',icon:'🪵',color:'#b48358',hint:'Tre står stille, men kan brenne.'},
 {id:8,name:'Is',icon:'🧊',color:'#b2edf2',hint:'Is blir til vann når ild varmer den.'},
 {id:7,name:'Ild',icon:'🔥',color:'#ff9869',hint:'Ild sprer seg i tre. Vann slukker den.'},
 {id:0,name:'Viskelær',icon:'◌',color:'#eee9e0',hint:'Visk ut en tunnel eller gjør plass til noe nytt.'}
];
export class World{
 constructor(random=Math.random){this.cells=new Uint8Array(W*H);this.life=new Uint16Array(W*H);this.random=random;this.ticks=0;this.grown=0;this.melted=0;}
 at(x,y){return x<0||x>=W||y<0||y>=H?M.ROCK:this.cells[y*W+x];}
 set(x,y,m){if(x<0||x>=W||y<0||y>=H)return;let i=y*W+x;this.cells[i]=m;this.life[i]=m===M.FIRE?50+Math.floor(this.random()*60):m===M.STEAM?180:0;}
 disk(x,y,r,m){for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)if(j*j+k*k<=r*r&&(m===0||this.at(x+k,y+j)===0||m===3))this.set(x+k,y+j,m);}
 snapshot(){return {cells:Array.from(this.cells),life:Array.from(this.life),grown:this.grown,melted:this.melted};}
 restore(s){if(!s||s.cells?.length!==W*H||s.life?.length!==W*H||!s.cells.every(n=>Number.isInteger(n)&&n>=0&&n<=10)||!s.life.every(n=>Number.isInteger(n)&&n>=0&&n<=65535))throw Error('Ugyldig verden');this.cells.set(s.cells);this.life.set(s.life);this.grown=s.grown||0;this.melted=s.melted||0;}
 step(){const done=new Uint8Array(W*H);this.ticks++;let reverse=this.ticks%2;
 const move=(x,y,nx,ny)=>{if(nx<0||nx>=W||ny<0||ny>=H)return false;let i=y*W+x,j=ny*W+nx,a=this.cells[i],b=this.cells[j];if(b!==0&&!(b===M.WATER&&(a===M.SAND||a===M.SEED||a===M.SOIL)))return false;this.cells[i]=b;this.cells[j]=a;[this.life[i],this.life[j]]=[this.life[j],this.life[i]];done[i]=done[j]=1;return true;};
 for(let y=H-1;y>=0;y--)for(let xx=0;xx<W;xx++){let x=reverse?W-1-xx:xx,i=y*W+x,m=this.cells[i];if(!m||done[i])continue;let d=this.random()<.5?-1:1;
 const near=(type)=>[[0,1],[0,-1],[1,0],[-1,0]].some(([a,b])=>this.at(x+a,y+b)===type);
 if(m===M.SEED&&near(M.SOIL)&&near(M.WATER)){this.set(x,y,M.PLANT);this.life[i]=12;this.grown++;continue;}
 if(m===M.PLANT){if(this.life[i]>0&&this.ticks%8===0&&this.at(x,y-1)===0){const remaining=this.life[i]-1;this.set(x,y-1,M.PLANT);this.life[i]=0;this.life[i-W]=remaining;
 if(this.random()<.35&&this.at(x+d,y)===0)this.set(x+d,y,M.PLANT);
 }continue;}
 if(m===M.FIRE){if(near(M.WATER)){this.set(x,y,0);continue;}if(!this.life[i]--){this.set(x,y,0);continue;}for(const [a,b]of[[0,-1],[d,0],[0,1]]){let n=this.at(x+a,y+b);if((n===M.WOOD||n===M.PLANT||n===M.SEED)&&this.random()<.15)this.set(x+a,y+b,M.FIRE);if(n===M.ICE){this.set(x+a,y+b,M.WATER);this.melted++;}if(n===M.WATER&&this.random()<.03)this.set(x+a,y+b,M.STEAM);}continue;}
 if(m===M.STEAM){if(!this.life[i]--){this.set(x,y,M.WATER);continue;}move(x,y,x,y-1)||move(x,y,x+d,y-1)||move(x,y,x+d,y);continue;}
 if(m===M.SAND||m===M.SOIL||m===M.SEED){move(x,y,x,y+1)||move(x,y,x+d,y+1)||move(x,y,x-d,y+1);}
 if(m===M.WATER){if(near(M.FIRE)){for(const [a,b]of[[0,-1],[0,1],[-1,0],[1,0]])if(this.at(x+a,y+b)===M.FIRE)this.set(x+a,y+b,0);if(this.random()<.12){this.set(x,y,M.STEAM);continue;}}move(x,y,x,y+1)||move(x,y,x+d,y+1)||move(x,y,x-d,y+1)||move(x,y,x+d,y)||move(x,y,x-d,y);}
 }
 }
}
export const challenges=[{id:'garden',icon:'🌻',title:'Vekk hagen',text:'Frøene ligger klare i jorda. Gi dem vann og se hva som skjer!',tip:'Velg vann. Tegn forsiktig over de lyse frøene.',goal:3},{id:'ice',icon:'🧊',title:'Tin isen',text:'Kan du gjøre isen til vann? Prøv å varme den med ild.',tip:'Tegn ild inntil isen. Hva skjer med det nye vannet?',goal:50},{id:'cup',icon:'💧',title:'Fyll skålen',text:'Den tomme skålen vil ha vann. Klarer du å fylle den?',tip:'Velg vann og tegn inni skålen. Steinen holder vannet på plass.',goal:350}];
export function progress(world,id){if(id==='garden')return world.grown;if(id==='ice')return world.melted;if(id==='cup'){let n=0;for(let y=110;y<145;y++)for(let x=80;x<160;x++)if(world.at(x,y)===M.WATER)n++;return n;}return 0;}
export function scene(world,id='free'){world.cells.fill(0);world.life.fill(0);world.grown=world.melted=0;
 const rect=(x,y,w,h,m)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)world.set(i,j,m);};
 if(id==='garden'){rect(25,142,190,18,M.SOIL);for(let x of[65,120,175])rect(x,139,3,3,M.SEED);}
 else if(id==='ice'){rect(10,150,220,10,M.ROCK);rect(93,65,54,50,M.ICE);rect(85,115,70,4,M.ROCK);}
 else if(id==='cup'){rect(75,90,5,60,M.ROCK);rect(160,90,5,60,M.ROCK);rect(75,145,90,5,M.ROCK);}
 else if(id==='free'){rect(0,153,240,7,M.ROCK);for(let x=0;x<W;x++){let h=Math.round(7+12*Math.sin(x/45)**2);rect(x,153-h,1,h,M.SAND);}rect(25,137,35,5,M.SOIL);rect(31,134,2,3,M.SEED);rect(46,134,2,3,M.SEED);}
}
