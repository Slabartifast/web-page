(function(global){
  'use strict';
  // Exponential response keeps steering and braking consistent across frame rates.
  function steer(player,x,y,dt){
    const length=Math.hypot(x,y),active=length>0,blend=1-Math.exp(-(active?18:24)*Math.max(0,dt));
    const speed=player.maxSpeed;
    player.vx+=((active?x/length*speed:0)-player.vx)*blend;
    player.vy+=((active?y/length*speed:0)-player.vy)*blend;
    const actual=Math.hypot(player.vx,player.vy);
    if(actual>speed){player.vx*=speed/actual;player.vy*=speed/actual;}
  }
  global.TowerDefenseMotion={steer};
})(typeof window!=='undefined'?window:globalThis);
