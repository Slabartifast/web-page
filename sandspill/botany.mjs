export const seeds=[
 {id:0,name:'Bregne',icon:'🌿',height:34,cap:160,interval:24},
 {id:1,name:'Tre',icon:'🌳',height:34,cap:320,interval:12},
 {id:2,name:'Rose',icon:'🌹',height:18,cap:100,interval:12},
 {id:3,name:'Solsikke',icon:'🌻',height:29,cap:150,interval:12}
];
// Relative to the planted root. Parts: 0 stem, 1 wood, 2 leaf,
// 3 petals, 4 flower centre. Templates constrain adult size, not water supply.
export function plantShape(kind){
 const points=new Map(),put=(x,h,part)=>points.set(x+','+h,{x,h,part});
 if(kind===1){
  for(let h=0;h<=26;h++)put(0,h,1);
  for(const side of[-1,1])for(let j=1;j<=7;j++)put(side*j,16+j,1);
  for(let h=18;h<=34;h++)for(let x=-10;x<=10;x++)if((x/10)**2+((h-26)/8)**2<=1&&!points.has(x+','+h))put(x,h,2);
 }else if(kind===2||kind===3){
  const stem=kind===2?13:23,r=kind===2?4:5;
  for(let h=0;h<=stem;h++)put(0,h,0);
  for(const [base,side]of [[4,-1],[8,1]])for(let j=1;j<=4;j++){put(side*j,base+Math.floor(j/2),2);if(j>1&&j<4)put(side*j,base+Math.floor(j/2)+1,2);}
  for(let dy=-r;dy<=r;dy++)for(let x=-r;x<=r;x++)if(x*x+dy*dy<=r*r)put(x,stem+1+dy,x*x+dy*dy<=4?4:3);
 }
 return [...points.values()];
}
const shapes=seeds.map(s=>plantShape(s.id));
export function shapeFor(kind){return shapes[kind]||[];}
export function plantColour(kind,part){
 if(part===1)return [139,99,65];
 if(part===2)return kind===1?[74,151,88]:[85,174,94];
 if(part===3)return kind===2?[233,78,129]:[255,205,56];
 if(part===4)return kind===2?[255,174,154]:[111,72,43];
 return [102,182,104];
}
