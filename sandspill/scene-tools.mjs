import {shapeFor} from './botany.mjs?v=11';
export function sceneTools(w){
 const rect=(x,y,width,height,m)=>{for(let yy=y;yy<y+height;yy++)for(let xx=x;xx<x+width;xx++)w.set(xx,yy,m);};
 const cup=(x,y,width,height)=>{rect(x,y,4,height,16);rect(x+width-4,y,4,height,16);rect(x,y+height-4,width,4,16);};
 const line=(x,y,X,Y,r=2,m=16)=>{const n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));for(let i=0;i<=n;i++)w.disk(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),r,m);};
 // Pre-grown specimens keep their identity and can be edited and watered.
 const plant=(x,y,kind,fraction=1)=>{const root=y*240+x+1;const shape=shapeFor(kind);for(const p of shape.slice(0,Math.ceil(shape.length*fraction))){const xx=x+p.x,yy=y-p.h;if(xx<0||xx>=240||yy<0||yy>=160)continue;w.set(xx,yy,9,kind);const i=yy*240+xx;w.roots[i]=root;w.parts[i]=p.part;w.life[i]=0;}};
 return {rect,cup,line,plant};
}
