(function(global){
  'use strict';
  const HEAL_COSTS=Object.freeze([5,10,15]),HEAL_RATES=Object.freeze([0,2.5,5,7.5]);
  // Level is the already-owned level: the first two purchases stay unchanged.
  function upgradePrice(price,level){return Math.round(price*([1,1,1.10,1.20,1.35][Math.min(4,Math.max(0,level))]));}
  function goldReward(price,wave){return Math.max(0,Math.round(price*(wave>=6?.95:1)));}
  function healingLevel(state){return Math.max(0,Math.min(3,Math.floor(state.v65?.researchLevels?.townHealing||0)));}
  function healingRate(state){return HEAL_RATES[healingLevel(state)];}
  function healthColor(ratio){
    const r=Math.max(0,Math.min(1,ratio)),a=r>.5?[235,205,99]:[229,106,97],b=r>.5?[135,207,124]:[235,205,99],t=r>.5?(r-.5)*2:r*2;
    return '#'+a.map((n,i)=>Math.round(n+(b[i]-n)*t).toString(16).padStart(2,'0')).join('');
  }
  function hpVariation(boss,draw){return boss?1:draw;}
  global.TowerDefenseBalance={hpVariation,upgradePrice,goldReward,healingLevel,healingRate,healthColor,HEAL_COSTS,HEAL_RATES};
})(typeof window!=='undefined'?window:globalThis);
