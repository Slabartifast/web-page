import test from 'node:test';import assert from 'node:assert/strict';import {World,W,H,M,scene,progress,challenges} from './engine.mjs';
export const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
export function solve(w,id,t){
 if(id==='garden'&&t<12)for(const x of[65,120,175])w.disk(x,137,4,M.WATER);
 if(id==='ice'&&t<60)for(let x=102;x<140;x+=6)w.disk(x,140,3,M.FIRE);
 if(id==='cup'&&t<20)w.disk(120,125,8,M.WATER);
 if(id==='float'&&t<20)w.disk(120,80,7,M.OIL);
 if(id==='gas'&&t<20)w.disk(120,85,8,M.GAS);
 if(id==='wind'&&t<160)w.blow(80+t*.6|0,147,21,1,0);
 if(id==='lava'&&t<20)for(let x=70;x<173;x+=8)w.disk(x,120,4,M.WATER);
 if(id==='flame'&&t<60)for(let x=82;x<159;x+=8)w.disk(x,137,3,M.FIRE);
}
for(const c of challenges)test('challenge can be solved: '+c.title,()=>{for(let seed=1;seed<=3;seed++){const w=new World(rng(seed));scene(w,c.id);let best=0;for(let t=0;t<300&&best<c.goal;t++){solve(w,c.id,t);w.step();best=Math.max(best,progress(w,c.id));}assert.ok(best>=c.goal,c.id+' seed '+seed+' reached '+best+'/'+c.goal);}});
test('stone sinks, walls remain fixed, oil floats and gas rises',()=>{const w=new World(rng(5));w.set(40,40,M.ROCK);w.set(100,40,M.WALL);w.set(150,120,M.GAS);for(let t=0;t<40;t++)w.step();assert.equal(w.at(100,40),M.WALL);assert.ok(w.cells.indexOf(M.ROCK)/W>40);assert.ok(w.cells.indexOf(M.GAS)/W<90);scene(w,'float');for(let y=100;y<110;y++)for(let x=100;x<120;x++)w.set(x,y,M.OIL);for(let t=0;t<200;t++)w.step();assert.ok(progress(w,'float')>100);});
test('plants colonize water without needing air and dry seeds wait',()=>{const w=new World(rng(8));w.set(100,150,M.SEED);w.set(100,151,M.SOIL);for(let t=0;t<20;t++)w.step();assert.equal(w.grown,0);w.set(100,158,M.SEED);w.set(100,159,M.SOIL);for(let y=145;y<158;y++)for(let x=95;x<105;x++)w.set(x,y,M.WATER);for(let t=0;t<150;t++)w.step();assert.ok(w.grown>25);assert.ok(w.cells.filter(n=>n===M.PLANT).length>25);});
test('upward heat melts ice without initial contact and fire emits rising particles',()=>{const w=new World(rng(6));w.set(120,80,M.ICE);for(let t=0;t<60;t++){w.set(120,87,M.FIRE);w.step();}assert.ok(w.melted>0);assert.ok(w.cells.some(n=>n===M.SMOKE||n===M.SPARK));});
test('lava cools to falling stone and flammable gas ignites',()=>{const w=new World(rng(4));w.set(100,100,M.LAVA);w.set(99,100,M.WATER);w.step();assert.ok(w.quenched>0);w.set(150,100,M.FIRE);w.set(150,99,M.GAS);for(let t=0;t<10;t++)w.step();assert.ok(w.burnedGas>0);});
test('saves validate all fields and old snapshots still load',()=>{const w=new World(rng(1));scene(w,'free');const s=w.snapshot(),v=new World();v.restore(s);assert.deepEqual(v.snapshot(),s);delete s.heat;delete s.wx;delete s.wy;v.restore(s);s.cells[1]=99;assert.throws(()=>v.restore(s));});
