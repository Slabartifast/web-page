import test from 'node:test';
import assert from 'node:assert/strict';
import {transferHeat} from './heat.mjs';
import {World,M,W,H} from './engine.mjs';
test('a thin pan conducts heat; thicker walls delay it without leaking material',()=>{
 const width=48,height=48;
 function stove(thickness){
  const w={cells:new Uint8Array(width*height),heat:new Float32Array(width*height),nextHeat:new Float32Array(width*height),wx:new Float32Array(width*height),wy:new Float32Array(width*height)};
  for(let x=5;x<43;x++){w.cells[19*width+x]=M.WATER;for(let y=20;y<20+thickness;y++)w.cells[y*width+x]=M.WALL;w.cells[(20+thickness)*width+x]=M.FIRE;}
  let warmed=Infinity;for(let t=0;t<600;t++){transferHeat(w,width,height);if(w.heat[19*width+24]>65&&warmed===Infinity)warmed=t;}
  assert.ok(w.heat.every(v=>Number.isFinite(v)&&v>=0&&v<=650));
  assert.equal(w.cells[20*width+24],M.WALL);return warmed;
 }
 const thin=stove(1),thick=stove(4);assert.ok(Number.isFinite(thin));assert.ok(thick>thin*2,JSON.stringify({thin,thick}));
});
test('ice melts over an intact wall heated from below',()=>{
 const w=new World(()=>.5);for(let x=95;x<145;x++){w.set(x,100,M.WALL);w.set(x,101,M.LAVA);w.set(x,102,M.WALL);w.set(x,99,M.ICE);}
 for(let t=0;t<90;t++)w.step();assert.ok(w.melted>=30);for(let x=95;x<145;x++)assert.equal(w.at(x,100),M.WALL);
});
