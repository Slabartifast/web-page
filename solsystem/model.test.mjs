import test from 'node:test';import assert from 'node:assert/strict';
import {AU,C,all,bodies,moons,find,lightSeconds} from './data.mjs';
test('catalogue has unique identifiers, finite dimensions and valid parent links',()=>{
 assert.equal(all.length,new Set(all.map(x=>x.id)).size);assert.equal(bodies.filter(b=>b.type==='Dvergplanet').length,5);
 for(const b of all){assert.ok(Number.isFinite(b.diameter)&&b.diameter>0);if(b.parent){assert.ok(find(b.parent));assert.ok(b.radius>find(b.parent).diameter/2);assert.ok(b.period>0);}}
 assert.equal(moons.length,21);
});
test('light travel uses kilometres and seconds with physical endpoint values',()=>{
 assert.equal(lightSeconds(0),0);assert.equal(lightSeconds(C),1);assert.ok(Math.abs(lightSeconds(AU)-499.0048)<.001);
 assert.ok(Math.abs(lightSeconds(find('moon').radius)-1.2822)<.001);
});
