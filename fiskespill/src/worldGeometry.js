(function(){
 const A=window.FjordFritert;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 A.smoothWorldPoints=function(points,closed=false,steps=4){
   const out=[],n=points.length;
   const at=i=>points[closed?(i+n)%n:clamp(i,0,n-1)];
   for(let i=0;i<(closed?n:n-1);i++)for(let j=0;j<steps;j++){
     const t=j/steps,t2=t*t,t3=t2*t,p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2);
     out.push([0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)));
   }
   if(!closed)out.push(points[n-1]);return out;
 };
 A.makeWorldPolygon=function(zone,points){
   const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   return {type:"polygon",zone,points,x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
 };
 A.distanceToPolyline=function(points,x,y){
   let best=Infinity;
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
     best=Math.min(best,(x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2);
   }
   return Math.sqrt(best);
 };
 A.makeWorldRiver=function(points,widths){
   const center=A.smoothWorldPoints(points,false,5),left=[],right=[];
   center.forEach((p,i)=>{
     const before=center[Math.max(0,i-1)],after=center[Math.min(center.length-1,i+1)];
     const dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
     const u=i/(center.length-1)*(widths.length-1),a=Math.floor(u),r=widths[a]+((widths[a+1]||widths[a])-widths[a])*(u-a);
     left.push([p[0]-dy/len*r,p[1]+dx/len*r]);right.push([p[0]+dy/len*r,p[1]-dx/len*r]);
   });
   const body=A.makeWorldPolygon("elvebredden",[...left,...right.reverse()]);body.centerline=center;return body;
 };
 A.bodyContains=function(b,x,y){
   if(b.type==="rect")return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
   if(b.type==="ellipse")return ((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2<=1;
   if(x<b.x||x>b.x+b.w||y<b.y||y>b.y+b.h)return false;
   let inside=false;
   for(let i=0,j=b.points.length-1;i<b.points.length;j=i++){
     const [ax,ay]=b.points[i],[bx,by]=b.points[j];
     if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
   }
   return inside;
 };
 A.getBodySignedDistance=function(b,x,y){
   if(b.type==="ellipse")return (1-Math.hypot((x-b.x)/b.rx,(y-b.y)/b.ry))*Math.min(b.rx,b.ry);
   const dx=Math.max(b.x-x,0,x-b.x-b.w),dy=Math.max(b.y-y,0,y-b.y-b.h);
   if(b.type==="rect")return dx||dy?-Math.hypot(dx,dy):Math.min(x-b.x,b.x+b.w-x,y-b.y,b.y+b.h-y);
   // Far from a polygon only its exterior classification is needed by terrain.
   if(dx>160||dy>160)return -Math.hypot(dx,dy);
   let distance=Infinity,inside=false;
   for(let i=0,j=b.points.length-1;i<b.points.length;j=i++){
     const [ax,ay]=b.points[i],[bx,by]=b.points[j],vx=bx-ax,vy=by-ay;
     const t=clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1),0,1);
     distance=Math.min(distance,(x-ax-vx*t)**2+(y-ay-vy*t)**2);
     if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
   }
   return Math.sqrt(distance)*(inside?1:-1);
 };
 A.traceWaterBody=function(ctx,b){
   ctx.beginPath();
   if(b.type==="rect")ctx.rect(b.x,b.y,b.w,b.h);
   else if(b.type==="ellipse")ctx.ellipse(b.x,b.y,b.rx,b.ry,0,0,Math.PI*2);
   else b.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
   ctx.closePath();
 };
 A.buildShoreEdges=function(bodies){
   const buckets=new Map(),edges=[];
   for(const b of bodies){
     const points=b.points||[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];
     for(let i=0;i<points.length;i++){
       const p=points[i],q=points[(i+1)%points.length],dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1;
       const pieces=Math.ceil(length/20);
       for(let j=0;j<pieces;j++){
         const u=(j+.5)/pieces,mx=p[0]+dx*u,my=p[1]+dy*u;
         if(mx<1||my<1||mx>4799||my>4399||bodies.some(other=>other!==b&&A.bodyContains(other,mx+dy/length*3,my-dx/length*3)))continue;
         const ax=p[0]+dx*j/pieces,ay=p[1]+dy*j/pieces,bx=p[0]+dx*(j+1)/pieces,by=p[1]+dy*(j+1)/pieces;
         const edge={ax,ay,bx,by};edges.push(edge);
         for(let cy=Math.floor((my-180)/256);cy<=Math.floor((my+180)/256);cy++)for(let cx=Math.floor((mx-180)/256);cx<=Math.floor((mx+180)/256);cx++){
           const key=cx+","+cy;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(edge);
         }
       }
     }
   }
   A.WATER_EDGES=edges;
   A.getShoreDistance=function(x,y){
     let best=180*180;
     for(const e of buckets.get(Math.floor(x/256)+","+Math.floor(y/256))||[]){
       const dx=e.bx-e.ax,dy=e.by-e.ay,t=clamp(((x-e.ax)*dx+(y-e.ay)*dy)/(dx*dx+dy*dy||1),0,1);
       best=Math.min(best,(x-e.ax-dx*t)**2+(y-e.ay-dy*t)**2);
     }
     return Math.sqrt(best);
   };
 };
})();
