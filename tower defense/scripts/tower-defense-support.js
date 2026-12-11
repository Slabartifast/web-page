(function(global){
  'use strict';
  function createController({getState,getBridge,types,getArcherGoal,chooseArcherTarget,chooseCampTarget,patrolNodes,chooseGuardTarget,guardConfig,fireProjectile,damageEnemy,damageCamp,hasLineOfSight,rand,playSfx}){
    let stateRef=null,nodeVersion=null,nodes=[];
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function update(dt){
      const s=getState();if(!s?.supportUnits?.length)return;
      if(s!==stateRef){stateRef=s;nodeVersion=null;nodes=[];}
      const paused=!['build','wave'].includes(s.phase)||s.townOpen||s.v33ResearchOpen||s.v33IdlePrompt||s.v88?.menuOpen;
      if(paused)return;
      const bridge=getBridge(),step=Math.min(.05,Math.max(0,dt||0));
      const version=[s.pathing?.mapVersion,s.base.x,s.base.y].join(':');
      if(version!==nodeVersion){
        nodes=patrolNodes().map(p=>bridge.searchNearestOpenPosition(p.x,p.y,12,{friendly:true})||p);
        nodeVersion=version;
      }
      for(let index=0;index<s.supportUnits.length;index++){
        const u=s.supportUnits[index];if(!u||u.dead||u.hp<=0)continue;
        u.cooldown=Math.max(0,(u.cooldown||0)-step);
        if(u.rallyBoost){u.rallyBoost=Math.max(0,u.rallyBoost-step);u.cooldown=Math.max(0,u.cooldown-step*1.1);}
        u._supportDecision=Math.max(0,(u._supportDecision||0)-step);
        if(u.type==='archer'){
          if(!u._supportGoal||u._supportDecision<=0){
            const desired=getArcherGoal(index);
            u._supportGoal=bridge.searchNearestOpenPosition(desired.x,desired.y,u.radius||10,{friendly:true})||desired;
            u._supportTarget=chooseArcherTarget(u)||chooseCampTarget(u.x,u.y,300);u._supportDecision=.2;
          }
          const goal=u._supportGoal,before={x:u.x,y:u.y};
          bridge.moveFriendlyPlanned(u,goal.x,goal.y,step,210+(u.rallyBoost?26:0),{stopDistance:12,routeMode:'follower'});
          u.vx=step?(u.x-before.x)/step:0;u.vy=step?(u.y-before.y)/step:0;
          const target=u._supportTarget;
          if(target?.hp>0&&(s.enemies.includes(target)||s.camps?.includes(target))&&u.cooldown<=0&&hasLineOfSight(u.x,u.y,target.x,target.y,6)){
            const def=types.archer;
            fireProjectile({x:u.x,y:u.y,targetX:target.x,targetY:target.y,spawnOffset:12,speed:def.projectileSpeed,damage:def.damage+(s.upgrades.player.damage||0)*.35,radius:3,color:def.color,kind:'arrow',source:'support',sourceId:'unit#'+u.id,knockback:24,impactColor:'rgba(216,232,255,.45)',canHitCamps:true});
            u.cooldown=1/def.fireRate;playSfx('arrow');
          }
        }else if(u.type==='swordsman'){
          const cfg=guardConfig;u.patrolNodeIndex=Math.max(0,Math.min(nodes.length-1,Math.floor(u.patrolNodeIndex??index)));
          const home=nodes[u.patrolNodeIndex]||s.base;
          if(u._supportDecision<=0){u._supportTarget=(s.phase==='wave'?chooseGuardTarget(u,home):null)||chooseCampTarget(u.x,u.y,110);u._supportDecision=.2;}
          let target=u._supportTarget;
          if(!target||target.hp<=0||(!s.enemies.includes(target)&&!s.camps?.includes(target))||distance(u,home)>cfg.guardBreakRadius)target=null;
          u.targetEnemyId=target?.id||null;
          let goal,speed,stop;
          if(target){goal=target;speed=cfg.guardMoveSpeed+(u.rallyBoost?28:0);stop=hasLineOfSight(u.x,u.y,target.x,target.y,2)?cfg.guardRange-4:4;u.guardState='engage';}
          else{
            u.guardState='patrol';u.patrolPause=Math.max(0,(u.patrolPause||0)-step);
            if(distance(u,home)<=cfg.patrolNodeRadius+4){
              if(u.patrolPause>0)continue;
              u.patrolNodeIndex=(u.patrolNodeIndex+1)%Math.max(1,nodes.length);u.patrolPause=rand(.35,1.1);
            }
            goal=nodes[u.patrolNodeIndex]||home;speed=distance(u,goal)>90?cfg.guardReturnSpeed:cfg.guardPatrolSpeed;stop=4;
          }
          const before={x:u.x,y:u.y};
          bridge.moveFriendlyPlanned(u,goal.x,goal.y,step,speed,{stopDistance:stop,routeMode:target?'guard-attack':'guard-patrol'});
          u.vx=step?(u.x-before.x)/step:0;u.vy=step?(u.y-before.y)/step:0;
          if(target&&distance(u,target)<=cfg.guardRange&&u.cooldown<=0&&hasLineOfSight(u.x,u.y,target.x,target.y,2)){
            if(s.camps?.includes(target))damageCamp(target,types.swordsman.damage+(s.upgrades.player.damage||0)*.28,{fromX:u.x,fromY:u.y,knockback:0});
            else damageEnemy(target,cfg.guardDamage+(s.upgrades.player.damage||0)*.28,{fromX:u.x,fromY:u.y,knockback:76,source:'supportSword',sourceId:'unit#'+u.id,ringColor:'rgba(243,211,173,.55)'});
            u.cooldown=1/cfg.guardFireRate;
          }
        }
        if(Math.hypot(u.vx||0,u.vy||0)>1)u.angle=Math.atan2(u.vy,u.vx);
      }
    }
    return {update};
  }
  global.TowerDefenseSupport={createController};
})(typeof window!=='undefined'?window:globalThis);
