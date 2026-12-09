import test from 'node:test';import assert from 'node:assert/strict';
import {journeyEnd,locationFraction,rulerStep} from './navigation.mjs';
import {find,AU} from './data.mjs';import {journeyObjects,journeyPosition} from './layout.mjs';
test('position rail starts at Sun and covers every selectable object through Eris',()=>{
 assert.equal(locationFraction(0),0);assert.equal(journeyEnd,find('eris').au*AU);assert.equal(locationFraction(journeyEnd),1);
 assert.equal(locationFraction(-1000),0);assert.equal(locationFraction(journeyEnd*2),1);
 for(const body of journeyObjects(true))assert.ok(journeyPosition(body)>=0&&journeyPosition(body)<=journeyEnd);
 assert.ok(Math.abs(locationFraction(AU)-1/find('eris').au)<1e-12);
});
test('tick spacing leaves room for labels at tight moon zoom and full solar-system zoom',()=>{
 for(const width of [320,650,1200])for(const span of [1000,1812720,1e10]){
  const step=rulerStep(span,width,125);assert.ok(step>0);assert.ok(step/span*width>=125);
 }
});
