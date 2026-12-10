(function attachTargeting(global) {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function createTargeting({ getState, gridSize, hasLineOfSight, getLiveSupportBuildings,
    getArtillerySupportBuildings = () => [], random = Math.random, now = () => performance.now() }) {
    const live = list => (list || []).filter(item => item && item.hp > 0);
    function structures({ includeBase = false, artillery = false } = {}) {
      const s = getState();
      const items = [].concat(s.barriers || [], s.towers || [], live(s.houses),
        artillery ? getArtillerySupportBuildings() : getLiveSupportBuildings(), s.torches || []);
      if (s.university && s.university.hp > 0) items.push(s.university);
      if (includeBase && s.base && s.base.hp > 0) items.push(s.base);
      return live(items);
    }
    function body(item, kind) { return { x:item.x, y:item.y, radius:item.radius, kind }; }
    function structure(item) {
      return {x:item.x,y:item.y,radius:item.radius || item.blockRadius || Math.max(item.w || gridSize,item.h || gridSize)*0.35,kind:'structure',ref:item};
    }
    function town() { return body(getState().base,'base'); }
    function withDistance(enemy, target) { return {...target,dist:distance(enemy,target)}; }
    function candidates(enemy) {
      const s=getState(),targets=[];
      // Order also defines ties: knight, town, then buildings in their existing order.
      if(s.player && s.player.alive) targets.push(withDistance(enemy,body(s.player,'player')));
      if(s.base && s.base.hp>0) targets.push(withDistance(enemy,town()));
      structures().filter(item=>item.kind!=='wall'&&item.kind!=='gate').forEach(item=>targets.push(withDistance(enemy,structure(item))));
      return targets;
    }
    function closest(enemy) { return candidates(enemy).sort((a,b)=>a.dist-b.dist)[0] || town(); }
    function rat(enemy) {
      const s=getState(),time=now();
      if(enemy._v85TargetUntil>time && enemy._v85Target){
        const saved=enemy._v85Target;
        if(saved.kind==='player'&&s.player&&s.player.alive)return body(s.player,'player');
        if(saved.kind==='base')return town();
        if(saved.ref&&saved.ref.hp>0)return structure(saved.ref);
      }
      const pool=candidates(enemy),choice=pool[Math.floor(random()*Math.max(1,pool.length))]||town();
      enemy._v85Target=choice.kind==='structure'?{kind:'structure',ref:choice.ref}:{kind:choice.kind};
      enemy._v85TargetUntil=time+1200;
      return choice;
    }
    function melee(enemy) {
      const s=getState(),player=s.player;
      const playerDist=player.alive?distance(enemy,player):Infinity,baseDist=distance(enemy,s.base);
      if(enemy.type==='raider')return withDistance(enemy,town());
      if(enemy.type==='rat'){
        if(!player.alive)return withDistance(enemy,town());
        if(!enemy._randomTargetKindV6 || enemy._randomTargetTimerV6<=0){
          enemy._randomTargetKindV6=random()<0.5?'player':'base';enemy._randomTargetTimerV6=1.25;
        }else enemy._randomTargetTimerV6-=Math.max(0,enemy._dtForSummon||0);
        return withDistance(enemy,enemy._randomTargetKindV6==='player'?body(player,'player'):town());
      }
      if(enemy.type==='splitter'&&player.alive&&playerDist<=baseDist)return withDistance(enemy,body(player,'player'));
      if(enemy.type!=='splitter'&&player.alive&&playerDist<120&&hasLineOfSight(enemy.x,enemy.y,player.x,player.y,enemy.radius*0.35))return withDistance(enemy,body(player,'player'));
      return withDistance(enemy,town());
    }
    function ranged(enemy,type) {
      const s=getState(),p=s.player;
      const pd=p.alive?distance(enemy,p):Infinity,bd=distance(enemy,s.base);
      const pv=p.alive&&hasLineOfSight(enemy.x,enemy.y,p.x,p.y,enemy.radius*0.2);
      const bv=hasLineOfSight(enemy.x,enemy.y,s.base.x,s.base.y,enemy.radius*0.2);
      const prefers=pv&&(enemy.type==='hunter'||type.behavior==='bossRanged'||pd<type.attackRange*0.95);
      return prefers?{...body(p,'player'),dist:pd,visible:pv}:{...town(),dist:bd,visible:bv};
    }
    function artillery(enemy,type) {
      let best=null,bestDist=Infinity;
      for(const item of structures({artillery:true})){
        const radius=Math.max(16,item.blockRadius||item.radius||Math.max(item.w||0,item.h||0)*0.35||20);
        const dist=distance(enemy,item)-radius;
        if(dist>type.attackRange+24)continue;
        if(dist<bestDist){best={x:item.x,y:item.y,radius,kind:'structure',obstacle:item,dist};bestDist=dist;}
      }
      return best||{...town(),obstacle:null,dist:distance(enemy,getState().base)-getState().base.radius};
    }
    function nearestTorch(enemy,maxRange) {
      let best=null,bestD2=maxRange*maxRange;
      for(const torch of getState().torches||[]){
        if(torch.hp<=0)continue;
        const d2=(torch.x-enemy.x)**2+(torch.y-enemy.y)**2;
        if(d2<bestD2){bestD2=d2;best=torch;}
      }
      return best;
    }
    function nearest(listKey,x,y,maxRange=Infinity) {
      let best=null,bestD2=maxRange*maxRange;
      for(const item of getState()[listKey]||[]){
        if(listKey==='towers' ? item.hp!==undefined&&item.hp<=0 : item.hp<=0)continue;
        const d2=(item.x-x)**2+(item.y-y)**2;
        if(d2<bestD2){bestD2=d2;best=item;}
      }
      return best;
    }
    function university(enemy) {
      const s=getState(),u=s.university&&s.university.hp>0?s.university:null;
      if(s.phase!=='wave'||!enemy||enemy.hp<=0||!u)return null;
      const d=distance(enemy,u);
      return d<190&&hasLineOfSight(enemy.x,enemy.y,u.x,u.y,(enemy.radius||12)*0.2)?{ref:u,dist:d}:null;
    }
    function tower(tower,range) {
      const visible=[];
      for(const enemy of getState().enemies||[]){
        if(!enemy||enemy.hp<=0)continue;
        const d2=(enemy.x-tower.x)**2+(enemy.y-tower.y)**2;
        if(d2>range*range||!hasLineOfSight(tower.x,tower.y,enemy.x,enemy.y,enemy.radius*0.18))continue;
        visible.push({enemy,d2});
      }
      const priority=tower.priority||'closest';
      visible.sort((a,b)=>{
        if(priority==='boss'&&!!a.enemy.boss!==!!b.enemy.boss)return Number(!!b.enemy.boss)-Number(!!a.enemy.boss);
        if(priority==='strongest'){
          const ah=Math.max(a.enemy.hp||0,a.enemy.maxHp||0),bh=Math.max(b.enemy.hp||0,b.enemy.maxHp||0);
          if(Math.abs(bh-ah)>1)return bh-ah;
        }
        if(priority==='lowest'){
          const ah=a.enemy.hp||0,bh=b.enemy.hp||0;
          if(Math.abs(ah-bh)>1)return ah-bh;
        }
        return a.d2-b.d2;
      });
      return visible[0]?.enemy||null;
    }
    return {structures,structure,town,candidates,closest,rat,melee,ranged,artillery,nearestTorch,nearest,university,tower};
  }
  global.TowerDefenseTargeting={createTargeting};
})(typeof window!=='undefined'?window:globalThis);
