export const WIDTH=900,HEIGHT=560,RADIUS=10;
import {levels} from './levels.mjs?v=4';
export {levels};
export const RULESET='v3';
export const distanceToSegment=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/q)):0,x=a.x+t*dx,y=a.y+t*dy;return {distance:Math.hypot(p.x-x,p.y-y),x,y};};
export const pointsOf=s=>Array.isArray(s)?s:s.points;
export const kindOf=s=>Array.isArray(s)?'draw':s.kind;
export const allowedTools=()=>['draw','spring','catapult'];
export function segments(strokes){return strokes.filter(s=>kindOf(s)!=='catapult').flatMap(s=>{const points=pointsOf(s);return points.slice(1).map((b,i)=>({a:points[i],b,kind:kindOf(s)}));});}
export function cost(strokes){let length=0,springs=0,catapults=0;for(const s of strokes){const p=pointsOf(s);if(kindOf(s)==='catapult')catapults++;else {if(kindOf(s)==='spring')springs++;for(let i=1;i<p.length;i++)length+=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);}}const ink=Math.ceil(length*6);return {length:Math.round(length),ink,springs,catapults,total:ink+springs*700+catapults*1800,score:Math.max(1,10000-ink-springs*700-catapults*1800)};}
export function validDrawing(stroke,level,index){const kind=kindOf(stroke),p=pointsOf(stroke);return allowedTools(index).includes(kind)&&validStroke(p,level)&&(kind!=='catapult'||p.length===2&&Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)>=25&&Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)<=121)&&(kind!=='spring'||p.length===2);}
export function validStroke(points,level){return Array.isArray(points)&&points.length>=2&&points.length<=220&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=WIDTH&&p.y>=0&&p.y<=HEIGHT)&&segments([points]).every(s=>distanceToSegment(level.start,s.a,s.b).distance>27);}
export function simplify(points,tolerance=2){if(points.length<3)return points;let max=tolerance,index=-1;for(let i=1;i<points.length-1;i++){const d=distanceToSegment(points[i],points[0],points.at(-1)).distance;if(d>max){max=d;index=i;}}return index<0?[points[0],points.at(-1)]:[...simplify(points.slice(0,index+1),tolerance).slice(0,-1),...simplify(points.slice(index),tolerance)];}
export class Run{
 constructor(level,strokes=[]){this.level=level;this.ball={...level.start,vx:0,vy:0,angle:0};this.time=0;this.settled=0;this.state='running';const g=level.goal;this.launchers=strokes.filter(s=>kindOf(s)==='catapult').map(s=>({points:pointsOf(s),used:false}));this.springHits=0;this.launches=0;this.lines=[...level.walls,...segments(strokes),{a:{x:g.x,y:g.y},b:{x:g.x,y:g.y+g.h}},{a:{x:g.x+g.w,y:g.y},b:{x:g.x+g.w,y:g.y+g.h}},{a:{x:g.x,y:g.y+g.h},b:{x:g.x+g.w,y:g.y+g.h}}];}
 step(dt=1/120){if(this.state!=='running')return;const b=this.ball;this.time+=dt;for(let sub=0;sub<2;sub++){const d=dt/2;b.vy+=560*d;const speed=Math.hypot(b.vx,b.vy);if(speed>850){b.vx*=850/speed;b.vy*=850/speed;}b.x+=b.vx*d;b.y+=b.vy*d;
 for(let pass=0;pass<3;pass++)for(const line of this.lines){const q=distanceToSegment(b,line.a,line.b),r=RADIUS+4;if(q.distance>=r)continue;let nx=(b.x-q.x)/(q.distance||1),ny=(b.y-q.y)/(q.distance||1);if(q.distance<.001){const dx=line.b.x-line.a.x,dy=line.b.y-line.a.y,l=Math.hypot(dx,dy)||1;nx=dy/l;ny=-dx/l;}b.x+=nx*(r-q.distance+.01);b.y+=ny*(r-q.distance+.01);const vn=b.vx*nx+b.vy*ny;if(vn<0){const bounce=line.kind==='spring'&&Math.abs(vn)>65?1.35:Math.abs(vn)>65?.23:0;if(line.kind==='spring'&&bounce)this.springHits++;b.vx-=(1+bounce)*vn*nx;b.vy-=(1+bounce)*vn*ny;const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty,friction=.003;b.vx-=vt*friction*tx;b.vy-=vt*friction*ty;}}
 for(const pad of this.launchers){const [a,end]=pad.points;if(!pad.used&&Math.hypot(b.x-a.x,b.y-a.y)<26){const dx=end.x-a.x,dy=end.y-a.y,len=Math.hypot(dx,dy);pad.used=true;this.launches++;const power=320+Math.min(120,len)*3;b.vx=dx/len*power;b.vy=dy/len*power;}}
 b.angle+=b.vx*d/RADIUS;}
 const g=this.level.goal,inside=b.x>g.x+RADIUS&&b.x<g.x+g.w-RADIUS&&b.y>g.y+RADIUS&&b.y<g.y+g.h;if(inside&&Math.hypot(b.vx,b.vy)<75)this.settled+=dt;else this.settled=0;if(this.settled>.3)this.state='won';else if(b.y< -20||b.y>HEIGHT+50||b.x< -50||b.x>WIDTH+50||this.time>35)this.state='retry';
 }
}
