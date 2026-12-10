export const WIDTH=900,HEIGHT=560,RADIUS=10;
export const levels=[
 {name:'Den første rampen',intro:'Kula vil til bøtta. Tegn en vei den kan rulle på.',start:{x:130,y:85},goal:{x:620,y:425,w:150,h:80},walls:[],hints:['Hva skjer hvis du slipper kula uten å tegne?','En skrå strek kan gi kula fart mot høyre.','Prøv en lang rampe fra under kula til over bøtta.']},
 {name:'Forbi tårnet',intro:'En fast vegg står i veien. Finn en vei rundt.',start:{x:155,y:75},goal:{x:660,y:430,w:130,h:80},walls:[{a:{x:430,y:150},b:{x:430,y:315}}],hints:['Du kan komme rundt en vegg på flere måter.','Se på rommet under veggen.','Prøv en kort rampe først, og en ny rampe lenger nede.']},
 {name:'Den lange omveien',intro:'Denne gangen ligger målet på den andre siden.',start:{x:745,y:65},goal:{x:125,y:435,w:115,h:80},walls:[{a:{x:500,y:100},b:{x:500,y:270}},{a:{x:300,y:320},b:{x:600,y:320}}],hints:['Kula må få fart mot venstre.','Den lange hylla kan hjelpe deg på veien.','Prøv en første rampe over hylla og en ny rampe under den.']}
];
export const distanceToSegment=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/q)):0,x=a.x+t*dx,y=a.y+t*dy;return {distance:Math.hypot(p.x-x,p.y-y),x,y};};
export function segments(strokes){return strokes.flatMap(points=>points.slice(1).map((b,i)=>({a:points[i],b})));}
export function validStroke(points,level){return Array.isArray(points)&&points.length>=2&&points.length<=220&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=WIDTH&&p.y>=0&&p.y<=HEIGHT)&&segments([points]).every(s=>distanceToSegment(level.start,s.a,s.b).distance>27);}
export function simplify(points,tolerance=2){if(points.length<3)return points;let max=tolerance,index=-1;for(let i=1;i<points.length-1;i++){const d=distanceToSegment(points[i],points[0],points.at(-1)).distance;if(d>max){max=d;index=i;}}return index<0?[points[0],points.at(-1)]:[...simplify(points.slice(0,index+1),tolerance).slice(0,-1),...simplify(points.slice(index),tolerance)];}
export class Run{
 constructor(level,strokes=[]){this.level=level;this.ball={...level.start,vx:0,vy:0,angle:0};this.time=0;this.settled=0;this.state='running';const g=level.goal;this.lines=[...level.walls,...segments(strokes),{a:{x:g.x,y:g.y},b:{x:g.x,y:g.y+g.h}},{a:{x:g.x+g.w,y:g.y},b:{x:g.x+g.w,y:g.y+g.h}},{a:{x:g.x,y:g.y+g.h},b:{x:g.x+g.w,y:g.y+g.h}}];}
 step(dt=1/120){if(this.state!=='running')return;const b=this.ball;this.time+=dt;for(let sub=0;sub<2;sub++){const d=dt/2;b.vy+=560*d;const speed=Math.hypot(b.vx,b.vy);if(speed>850){b.vx*=850/speed;b.vy*=850/speed;}b.x+=b.vx*d;b.y+=b.vy*d;
 for(let pass=0;pass<3;pass++)for(const line of this.lines){const q=distanceToSegment(b,line.a,line.b),r=RADIUS+4;if(q.distance>=r)continue;let nx=(b.x-q.x)/(q.distance||1),ny=(b.y-q.y)/(q.distance||1);if(q.distance<.001){const dx=line.b.x-line.a.x,dy=line.b.y-line.a.y,l=Math.hypot(dx,dy)||1;nx=dy/l;ny=-dx/l;}b.x+=nx*(r-q.distance+.01);b.y+=ny*(r-q.distance+.01);const vn=b.vx*nx+b.vy*ny;if(vn<0){const bounce=Math.abs(vn)>65?.23:0;b.vx-=(1+bounce)*vn*nx;b.vy-=(1+bounce)*vn*ny;const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty,friction=.003;b.vx-=vt*friction*tx;b.vy-=vt*friction*ty;}}
 b.angle+=b.vx*d/RADIUS;}
 const g=this.level.goal,inside=b.x>g.x+RADIUS&&b.x<g.x+g.w-RADIUS&&b.y>g.y+RADIUS&&b.y<g.y+g.h;if(inside&&Math.hypot(b.vx,b.vy)<75)this.settled+=dt;else this.settled=0;if(this.settled>.3)this.state='won';else if(b.y>HEIGHT+50||b.x< -50||b.x>WIDTH+50||this.time>35)this.state='retry';
 }
}
