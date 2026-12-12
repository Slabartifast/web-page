import test from 'node:test';import assert from 'node:assert/strict';
import {World,M,W} from './engine.mjs';import {growPlants} from './plants.mjs';import {seeds,shapeFor,plantColour} from './botany.mjs';
const waterRoot=w=>{for(let y=139;y<=142;y++)for(let x=117;x<=123;x++)if(w.at(x,y)!==M.PLANT)w.set(x,y,M.WATER);};
for(const seed of seeds.slice(1))test(seed.name+' reaches its own bounded, coloured adult form using water at its root',()=>{
 const w=new World(()=>.5);w.set(120,140,M.PLANT,seed.id);w.roots[140*W+120]=140*W+121;
 for(let n=0;n<shapeFor(seed.id).length+10;n++){waterRoot(w);w.ticks+=12;growPlants(w);}
 const body=[...w.cells.keys()].filter(i=>w.cells[i]===M.PLANT);assert.ok(body.length>30);assert.ok(body.length<=seed.cap);
 const height=140-Math.floor(Math.min(...body)/W);assert.equal(height,seed.height);
 const parts=new Set(body.map(i=>w.parts[i]));assert.ok(parts.has(2));if(seed.id===1)assert.ok(parts.has(1));else {assert.ok(parts.has(3));assert.ok(parts.has(4));}
 assert.ok(body.every(i=>w.species[i]===seed.id&&w.roots[i]===140*W+121));
 const count=body.length;for(let n=0;n<20;n++){waterRoot(w);w.ticks+=12;growPlants(w);}assert.equal(w.cells.filter(v=>v===M.PLANT).length,count);
});
test('young flowers wait for water, absorb it along their body, and keep their identity through saves',()=>{
 const w=new World(()=>.5);w.set(120,140,M.PLANT,2);w.roots[140*W+120]=140*W+121;
 for(let n=0;n<30;n++){w.ticks+=12;growPlants(w);}assert.equal(w.grown,0);
 for(let n=0;n<10;n++){waterRoot(w);w.ticks+=12;growPlants(w);}assert.ok(w.grown>3);
 w.seedType=3;const v=new World();v.restore(w.snapshot());assert.deepEqual(v.snapshot(),w.snapshot());
 const s=w.snapshot();delete s.species;delete s.parts;delete s.roots;delete s.seedType;v.restore(s);assert.equal(v.seedType,0);assert.ok(v.species.every(n=>n===0));
 const bad=w.snapshot();bad.species[1]=4;assert.throws(()=>v.restore(bad));
 assert.notDeepEqual(plantColour(2,3),plantColour(3,3));assert.notEqual(shapeFor(2).length,shapeFor(3).length);
});
test('the selected seed type follows a falling seed into germination',()=>{
 const w=new World(()=>.5);w.seedType=3;w.disk(120,100,1,M.SEED);for(let y=102;y<160;y++)for(let x=115;x<126;x++)w.set(x,y,M.WALL);
 w.set(120,102,M.SOIL);w.set(119,101,M.WATER);for(let n=0;n<12;n++)w.step();
 assert.ok(w.cells.some((m,i)=>m===M.PLANT&&w.species[i]===3));
});
