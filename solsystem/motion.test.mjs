import test from 'node:test';import assert from 'node:assert/strict';
import {ease,coast,travelDuration} from './motion.mjs';
test('flyturen starter og slutter nøyaktig, uten overskyting',()=>{
 assert.equal(ease(0),0);assert.equal(ease(1),1);assert.equal(ease(.5),.5);
 let previous=0;for(let i=0;i<=100;i++){const x=ease(i/100);assert.ok(x>=previous&&x<=1);previous=x;}
 assert.ok(ease(.01)<.00001);assert.ok(1-ease(.99)<.00001);
});
test('treghet bevarer retning, bremser og er uavhengig av bilderate',()=>{
 const step=coast(1000,1),half=coast(1000,.5),second=coast(half.velocity,.5);
 assert.ok(step.velocity>0&&step.velocity<1000);assert.ok(Math.abs(step.distance-half.distance-second.distance)<1e-9);
 assert.equal(coast(-1000,1).distance,-step.distance);
 assert.equal(travelDuration(0,1000),1200);assert.ok(travelDuration(1e15,1000)<=5200);
});
