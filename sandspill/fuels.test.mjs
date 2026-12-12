import test from 'node:test';import assert from 'node:assert/strict';import {World,M,W} from './engine.mjs';import {transferHeat} from './heat.mjs';
test('lava is a gentler heat source and two water contacts still quench it',()=>{
 const w=new World(()=>.5);w.set(120,100,M.LAVA);transferHeat(w,W,160);assert.ok(Math.max(...w.heat)<300);assert.ok(Math.max(...w.heat)>100);
 w.set(120,99,M.WATER);w.set(119,100,M.WATER);w.step();assert.equal(w.quenched,1);assert.equal(w.at(120,100),M.ROCK);
});
test('a sheltered oil lamp retains fuel for seconds, emits flame, and eventually runs out',()=>{
 const w=new World(()=>.5);w.set(120,150,M.OIL);for(let x=118;x<=122;x++)w.set(x,151,M.WALL);w.set(119,150,M.WALL);w.set(121,150,M.WALL);w.ignite(120,150);assert.equal(w.at(120,150),M.BURNING_OIL);
 let flame=false;for(let n=0;n<180;n++){w.step();flame||=w.cells.includes(M.FIRE);}assert.ok(flame);assert.equal(w.at(120,150),M.BURNING_OIL);assert.ok(w.life[150*W+120]>300);
 w.life[150*W+120]=1;for(let n=0;n<3;n++)w.step();assert.equal(w.at(120,150),M.AIR);
});
test('warm oil becomes gas before automatic ignition, and water extinguishes burning oil',()=>{
 const w=new World(()=>0);w.set(120,150,M.OIL);w.set(120,151,M.WALL);w.heat[150*W+120]=80;w.step();assert.ok(w.cells.includes(M.GAS));assert.equal(w.burnedOil,0);
 w.set(100,150,M.OIL);w.ignite(100,150);w.set(100,149,M.WATER);w.step();assert.ok(!w.cells.includes(M.BURNING_OIL));
});
