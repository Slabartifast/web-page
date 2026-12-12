import test from 'node:test';import assert from 'node:assert/strict';
import {World,M,scene,W} from './engine.mjs';import {emitSources,placeSource} from './sources.mjs';
test('a well emits repeatedly while its material uses normal movement',()=>{
 const w=new World(()=>.5);w.sourceMaterial=M.WATER;assert.ok(w.source(100,20));for(let n=0;n<20;n++)w.step();assert.ok(w.cells.filter(m=>m===M.WATER).length>=12);assert.ok(w.cells.slice(30*W).includes(M.WATER));assert.equal(w.sources.length,1);
});
test('a blocked outlet stops without deleting the obstruction and resumes when cleared',()=>{
 const w=new World();w.source(100,20);for(let x=99;x<=101;x++)w.set(x,22,M.WALL);w.ticks=4;emitSources(w);assert.equal(w.cells.filter(m=>m===M.WATER).length,0);for(let x=99;x<=101;x++)assert.equal(w.at(x,22),M.WALL);w.set(100,22,M.AIR);emitSources(w);assert.equal(w.at(100,22),M.WATER);
});
test('gas outlets emit upwards and sand outlets downwards',()=>{
 const w=new World();placeSource(w,60,80,M.GAS);placeSource(w,100,80,M.SAND);w.ticks=4;emitSources(w);assert.equal(w.at(60,78),M.GAS);assert.equal(w.at(100,82),M.SAND);for(let n=0;n<12;n++)w.step();assert.ok(w.cells.slice(0,75*W).includes(M.GAS));
});
test('eraser, scene reset, saved worlds and old saves handle wells',()=>{
 const w=new World();w.sourceMaterial=M.OIL;w.source(100,20);const s=w.snapshot(),v=new World();v.restore(s);assert.deepEqual(v.sources,w.sources);assert.equal(v.sourceMaterial,M.OIL);v.disk(100,20,1,0);assert.equal(v.sources.length,0);v.restore(s);scene(v,'blank');assert.equal(v.sources.length,0);delete s.sources;delete s.sourceMaterial;v.restore(s);assert.equal(v.sources.length,0);assert.equal(v.sourceMaterial,M.WATER);s.sources=[{x:0,y:20,material:2}];assert.throws(()=>v.restore(s));
});
test('nearby placement changes the existing well and the source limit is enforced',()=>{
 const w=new World();w.source(10,10);w.sourceMaterial=M.SAND;w.source(12,10);assert.equal(w.sources.length,1);assert.equal(w.sources[0].material,M.SAND);for(let x=20;x<235;x+=8)w.source(x,10);assert.equal(w.sources.length,24);assert.equal(w.source(100,100),false);
});
test('water from a well can cool lava through the existing reaction',()=>{
 const w=new World(()=>.5);for(let x=90;x<111;x++)w.set(x,151,M.WALL);for(let y=136;y<151;y++){for(const x of[90,91,109,110])w.set(x,y,M.WALL);}for(let x=92;x<109;x++)for(let y=146;y<151;y++)w.set(x,y,M.LAVA);w.source(100,143);for(let n=0;n<80;n++)w.step();assert.ok(w.quenched>0);
});

