(function(){
  const A=window.FjordFritert;
  // Tiny pixel constructions reuse the existing terrain props and palette.
  // Project progress changes scenery only; no fishing or restaurant modifiers.
  A.drawLegacyWorld=function(ctx,s,time){
    const l=s.legacy;if(!l)return;
    for(const p of A.LEGACY_LANDMARKS){
      if(Math.abs(s.player.x-p.x)>850||Math.abs(s.player.y-p.y)>650||p.boat)continue;
      if(p.id==='headland'){
        const n=l.projects.lighthouse.level;
        ctx.save();ctx.translate(p.x,p.y);
        ctx.fillStyle='#43525b';ctx.fillRect(-24,-5,48,12);
        ctx.fillStyle=n?'#d8c9a1':'#7b8170';ctx.fillRect(-16,-65,32,64);
        ctx.fillStyle='#a86548';ctx.fillRect(-16,-38,32,9);ctx.fillRect(-16,-13,32,9);
        ctx.fillStyle='#304b52';ctx.fillRect(-20,-75,40,14);ctx.fillRect(-10,-21,14,22);
        ctx.fillStyle=n?'#edc561':'#728889';ctx.fillRect(-11,-73,22,12);
        ctx.fillStyle='#645549';ctx.fillRect(-22,-80,44,5);ctx.fillRect(-14,-86,28,6);
        if(n>=2){ctx.fillStyle='#f4e4a5';ctx.fillRect(-3,-72,6,11);ctx.fillStyle='#73868a';ctx.fillRect(-25,-59,50,4);}
        if(n===3){ctx.fillStyle='#edc561';ctx.fillRect(0,-101,3,16);ctx.fillRect(3,-101,18,8);}
        ctx.restore();
      }else{
        const kind=p.id==='old_falls'?'rock-slate':p.id==='mountain_cairn'?'rock-split':'rock-moss';
        A.drawWorldProp?.(ctx,kind,p.x,p.y,35);
        ctx.fillStyle=l.landmarks[p.id]?'#e0c37b':'#a6b6a1';ctx.fillRect(p.x-3,p.y-20,6,5);
      }
    }
    if(l.projects.atlas.level&&Math.abs(s.player.x-2160)<850&&Math.abs(s.player.y-3240)<650){
      ctx.fillStyle='#644b32';ctx.fillRect(2304,3222,5,30);ctx.fillRect(2346,3222,5,30);
      ctx.fillStyle='#deca94';ctx.fillRect(2300,3200,55,30);
      ctx.fillStyle='#527f80';ctx.fillRect(2307,3207,18,15);ctx.fillStyle='#a1ac70';ctx.fillRect(2326,3207,21,15);
      for(let i=1;i<l.projects.atlas.level;i++){ctx.fillStyle=i===1?'#ac6546':'#5b7a69';ctx.fillRect(2297-i*8,3224-i*3,7,16);}
    }
    if(l.projects.feast.level){
      ctx.fillStyle='#774b35';ctx.fillRect(2302,2894,196,3);
      for(let i=0;i<7;i++){ctx.fillStyle=i%2?'#e8bf68':'#c46f4e';ctx.fillRect(2304+i*28,2897,12,12);ctx.fillRect(2307+i*28,2909,6,4);}
      if(l.projects.feast.level>=2){ctx.fillStyle='#dcb965';ctx.fillRect(2304,2919,8,12);ctx.fillRect(2482,2919,8,12);}
      if(l.projects.feast.level===3){ctx.fillStyle='#e9c55f';ctx.fillRect(2380,2914,40,4);ctx.fillStyle='#729268';ctx.fillRect(2388,2918,24,4);}
    }
  };
})();
