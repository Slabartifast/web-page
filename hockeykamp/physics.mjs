export const FRICTION=[.045,.28,.8];
export const W=1000,H=600,R=36,P=16,EDGE=24,GOAL=190;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function reflectedY(y){const span=H-2*(EDGE+P),t=((y-EDGE-P)%(span*2)+span*2)%(span*2);return EDGE+P+(t>span?span*2-t:t);}
export class Match{
 constructor({mode='cpu',difficulty='easy',rule='goals',limit=5,friction=0}={}){this.setFriction(friction);this.onEvent=null;this.mode=mode;this.difficulty=difficulty;this.rule=rule;this.limit=limit;this.scores=[0,0];this.remaining=rule==='time'?limit:0;this.elapsed=0;this.over=false;this.winner=null;this.cpuClock=0;this.hits=0;this.round(0);}
 setFriction(level){this.friction=Number.isInteger(level)&&level>=0&&level<FRICTION.length?level:0;}
 event(type,speed=0,side=null){this.onEvent?.({type,speed,side});}
 round(receiver){this.players=[{x:210,y:H/2,tx:210,ty:H/2,vx:0,vy:0},{x:790,y:H/2,tx:790,ty:H/2,vx:0,vy:0}];this.puck={x:receiver===0?350:650,y:H/2,vx:0,vy:0};this.wait=1;this.receiver=receiver;this.notice='Klar for avslag';this.still=0;}
 target(side,x,y){const p=this.players[side];p.tx=clamp(x,side?W/2+R:EDGE+R,side?W-EDGE-R:W/2-R);p.ty=clamp(y,EDGE+R,H-EDGE-R);}
 cpu(dt){this.cpuClock-=dt;if(this.cpuClock>0)return;const hard=this.difficulty==='hard';this.cpuClock=hard?.055:.20;const p=this.puck,a=this.players[1];let x,y;
  if(p.x>W/2+P){const error=hard?0:Math.sin(this.elapsed*1.8)*48;if(p.x>a.x+15){x=Math.min(925,p.x+65);y=p.y+(p.y<H/2?1:-1)*(hard?90:45)+error;}else{x=p.x-18;y=p.y+(hard?(p.y>H/2?12:-12):error);}}
  else{x=hard?825:850;const t=p.vx>60?Math.max(0,(x-p.x)/p.vx):0;y=hard&&t<2?reflectedY(p.y+p.vy*t):H/2+(p.y-H/2)*.45;}
  this.target(1,x,y);
 }
 score(side){this.scores[side]++;this.event('goal',0,side);if(this.rule==='goals'&&this.scores[side]>=this.limit){this.finish();return;}this.round(1-side);this.notice=(side===0?'Blå':'Rød')+' scorer!';}
 finish(){this.over=true;this.winner=this.scores[0]===this.scores[1]?null:this.scores[0]>this.scores[1]?0:1;this.notice=this.winner===null?'Uavgjort!':(this.winner===0?'Blå':'Rød')+' vinner!';}
 step(dt){if(this.over)return;this.elapsed+=dt;if(this.rule==='time'){this.remaining=Math.max(0,this.remaining-dt);if(this.remaining===0){this.finish();return;}}
  if(this.wait>0){this.wait-=dt;if(this.wait<=0)this.notice='';return;}
  if(this.mode==='cpu')this.cpu(dt);
  for(let side=0;side<2;side++){const a=this.players[side],speed=side===1&&this.mode==='cpu'?(this.difficulty==='hard'?850:430):1050,dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy),f=d?Math.min(1,speed*dt/d):0;a.vx=dx*f/dt;a.vy=dy*f/dt;a.x+=dx*f;a.y+=dy*f;}
  const b=this.puck;const speed=Math.hypot(b.vx,b.vy);if(speed>1500){b.vx*=1500/speed;b.vy*=1500/speed;}b.vx*=Math.exp(-FRICTION[this.friction]*dt);b.vy*=Math.exp(-FRICTION[this.friction]*dt);b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.y<EDGE+P){this.event('wall',Math.abs(b.vy));b.y=EDGE+P;b.vy=Math.abs(b.vy)*.98;}if(b.y>H-EDGE-P){this.event('wall',Math.abs(b.vy));b.y=H-EDGE-P;b.vy=-Math.abs(b.vy)*.98;}
  // Rounded posts prevent a puck clipping through the corners of the mouth.
  for(const x of [EDGE,W-EDGE])for(const y of [(H-GOAL)/2,(H+GOAL)/2]){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy),r=P+5;if(d<r){const nx=d?dx/d:(x===EDGE?1:-1),ny=d?dy/d:0;b.x=x+nx*r;b.y=y+ny*r;const v=b.vx*nx+b.vy*ny;if(v<0){this.event('wall',-v);b.vx-=1.95*v*nx;b.vy-=1.95*v*ny;}}}
  const inMouth=b.y>(H-GOAL)/2+P&&b.y<(H+GOAL)/2-P;
  if(!inMouth){if(b.x<EDGE+P){this.event('wall',Math.abs(b.vx));b.x=EDGE+P;b.vx=Math.abs(b.vx)*.98;}if(b.x>W-EDGE-P){this.event('wall',Math.abs(b.vx));b.x=W-EDGE-P;b.vx=-Math.abs(b.vx)*.98;}}
  if(b.x<-P){this.score(1);return;}if(b.x>W+P){this.score(0);return;}
  for(const a of this.players){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<R+P){const nx=d?dx/d:(a.x<W/2?1:-1),ny=d?dy/d:0;b.x=a.x+nx*(R+P+.2);b.y=a.y+ny*(R+P+.2);const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(relative<0){b.vx-=1.85*relative*nx;b.vy-=1.85*relative*ny;this.hits++;this.event('racket',-relative);}}}
  // A gentle fresh serve only when play has genuinely become motionless.
  if(Math.hypot(b.vx,b.vy)<8)this.still+=dt;else this.still=0;if(this.still>7){this.round(b.x<W/2?0:1);this.notice='Nytt avslag';}
 }
}
