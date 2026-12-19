(function(){
  const A=window.FjordFritert,images=new Map();
  const choose=(items,seed)=>items[Math.abs(Math.floor(seed*1.61803398875))%items.length];
  const groundTypes=new Set(['grass-short','grass-arch','grass-seed','grass-dry','clover','leaf-litter','pebbles','fallen-branch','moss-stone']);
  A.getNatureDefinition=function(type,seed,x,y){
    let id,width;
    if(type==='wind-grass'||type==='grass'){
      const forest=(A.FOREST_GROVES||[]).some(g=>Math.hypot((x-g.x)/g.rx,(y-g.y)/g.ry)<1.05);
      const exposed=x>2800&&y>1700;
      id=choose(forest?['grass-short','fern-small','clover','leaf-litter']:
        exposed?['grass-short','grass-arch','grass-seed','grass-dry','clover']:
        ['grass-short','grass-arch','grass-seed','clover'],seed);
      width=id==='grass-seed'?42:34+Math.abs(seed%9);
    }else if(type==='flowers'){id=choose(['daisies','bluebells'],seed);width=38;}
    else if(type==='heather'){id='heather';width=42;}
    else if(type==='fern'){id=choose(['fern-small','fern-wide'],seed);width=id==='fern-wide'?43:34;}
    else if(type==='bush'){id=choose(['scrub','bilberry'],seed);width=50;}
    else if(type==='stone'&&seed%3===0){id=choose(['moss-stone','pebbles'],seed/3);width=38;}
    else if(type==='leaf-litter'||type==='fallen-branch'){id=type;width=type==='leaf-litter'?39:46;}
    return id?{id,width,wind:!groundTypes.has(id)||id.startsWith('grass-')}:null;
  };
  A.drawNatureSprite=function(ctx,detail,time){
    const definition=detail.nature,src=A.NATURE_ART?.[definition?.id];
    if(!src)return false;
    if(A.VEGETATION_ART?.[definition.id]&&A.drawVegetation?.(ctx,definition.id,detail.x,detail.y,definition.width,time,detail.seed))return true;
    if(!images.has(definition.id)){const img=new Image();img.src=src;images.set(definition.id,img);}
    const img=images.get(definition.id);if(!img.complete||!img.naturalWidth)return true;
    const t=A.waterReducedMotion?0:time;
    const width=definition.width,mirror=detail.seed%2?-1:1;
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(detail.x),Math.round(detail.y));
    ctx.scale(mirror,1);
    if(definition.wind)ctx.transform(1,0,Math.sin(t*.7+detail.seed)*.035,1,0,0);
    ctx.drawImage(img,-width/2,-width*.86,width,width);ctx.restore();return true;
  };
  A.getNatureCacheInfo=()=>({decoded:images.size,limit:16});
})();
