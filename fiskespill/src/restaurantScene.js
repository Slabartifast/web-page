(function(){
 const A=window.FjordFritert,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const canvases=new WeakMap();
 A.getRestaurantScenePlan=function(s){
   const e=s.equipment,capacity=2+(A.CHAIRS[e.chairsLevel]?.seats||0);
   const tables=[1,2,4,6,9,12][e.chairsLevel]||1;
   const columns=tables>6?4:tables>2?3:2,rows=Math.ceil(tables/columns),items=[];
   const comfort=e.comfortLevel||0,level=e.restaurantLevel||1;
   const table=comfort>=3?'table-deluxe':comfort>=1?'table-cloth':'table-plain';
   const chair=comfort?'chair-padded':'chair-plain';
   for(let i=0;i<tables;i++){
     const col=i%columns,row=Math.floor(i/columns),x=tables===1?635:370+col*(470/Math.max(1,columns-1));
     const y=rows===1?438:342+row*(155/Math.max(1,rows-1));
     items.push({id:'table-'+i,table,chair,x,y,width:rows===3?72:90});
   }
   const layers=[{id:'kitchen-'+clamp(e.kitchenLevel||0,0,3),x:168,y:292,width:235}];
   if(e.tankLevel)layers.push({id:'tank-'+clamp(e.tankLevel,1,3),x:166,y:445,width:155+e.tankLevel*12});
   if(level>=2)layers.push({id:'rug',x:625,y:470,width:320,flat:true});
   if(level>=3){layers.push({id:'painting',x:480,y:161,width:130},{id:'shelf',x:145,y:168,width:150});}
   if(level>=4)layers.push({id:'chandelier',x:565,y:105,width:100});
   if(level>=5)layers.push({id:'chandelier',x:790,y:105,width:100},{id:'curtains',x:683,y:204,width:142});
   if(comfort>=1)layers.push({id:'plant',x:890,y:321,width:85});
   if(comfort>=2)layers.push({id:'plant',x:300,y:282,width:66});
   if(comfort>=3)layers.push({id:'curtains',x:258,y:204,width:142});
   if(e.serviceLevel)layers.push({id:'service-cart',x:260,y:460,width:95});
   if(e.serviceLevel>=2)layers.push({id:'service-cart',x:885,y:465,width:80});
   return {capacity,tableCount:tables,items,layers,serviceLevel:e.serviceLevel||0,level,comfort};
 };
 A.drawRestaurantScene=function(ctx,s,width=960,height=540){
   const plan=A.getRestaurantScenePlan(s),room=A.getArtImage?.(A.RESTAURANT_ROOM);let ready=!!room;
   ctx.save();ctx.scale(width/960,height/540);ctx.imageSmoothingEnabled=false;
   ctx.clearRect(0,0,960,540);if(room)ctx.drawImage(room,0,0,960,540);
   function item(id,x,y,w,anchor=.895){
     const img=A.getArtImage?.(A.DINING_ART?.[id]);if(!img){ready=false;return;}
     ctx.drawImage(img,x-w/2,y-w*anchor,w,w);
   }
   for(const l of plan.layers.filter(l=>l.flat)){ctx.save();ctx.globalAlpha=.72;item(l.id,l.x,l.y,l.width,.72);ctx.restore();}
   for(const l of plan.layers.filter(l=>!l.flat))item(l.id,l.x,l.y,l.width);
   for(let i=0;i<plan.items.length;i++){
     const p=plan.items[i],w=p.width;
     A.drawContactShadow?.(ctx,p.x,p.y+2,w*.9,w*.18,.26);
     item(p.chair,p.x,p.y-w*.68,w*.48);
     item(p.table,p.x,p.y,w);
     item(p.chair,p.x,p.y+w*.26,w*.48);
   }
   ctx.restore();return {ready,plan};
 };
 A.renderRestaurantIllustration=function(s){
   if(!['restaurant','evening'].includes(s.phase)||typeof document==='undefined')return;
   const canvas=document.getElementById(s.phase==='evening'?'eveningScene':'restaurantScene');if(!canvas)return;
   const e=s.equipment,key=[s.phase,e.restaurantLevel,e.kitchenLevel,e.chairsLevel,e.tankLevel,e.comfortLevel,e.serviceLevel,
     s.day].join('/');
   if(canvases.get(canvas)===key)return;
   const result=A.drawRestaurantScene(canvas.getContext('2d'),s,canvas.width,canvas.height);
   canvas.setAttribute('aria-label',`Restaurantnivå ${result.plan.level}, kjøkken ${e.kitchenLevel}, ${result.plan.capacity} sitteplasser. Møbler og innredning i hovedsalen.`);
   if(result.ready)canvases.set(canvas,key);
 };
})();
