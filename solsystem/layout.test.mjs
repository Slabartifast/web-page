import test from 'node:test';import assert from 'node:assert/strict';
import {AU,find} from './data.mjs';import {orderedBodies,overviewLayout,orbitRadius,journeyPosition,journeyObjects,belts,labelLayout} from './layout.mjs';
test('overview preserves diameter ratios and never puts Mercury inside the Sun',()=>{
 for(const w of [1050,1200,1600])for(const h of [350,450,520])for(const hide of [false,true]){
  const layout=overviewLayout(w,h,hide);const j=layout.find(p=>p.body.id==='jupiter'),e=layout.find(p=>p.body.id==='earth');
  assert.ok(Math.abs(j.r/e.r-j.body.diameter/e.body.diameter)<1e-10);
  for(let i=1;i<layout.length;i++)assert.ok(layout[i].x-layout[i].r>layout[i-1].x+layout[i-1].r);
  assert.ok(layout.at(-1).x+layout.at(-1).r<w);
 }
});
test('dwarf planets follow orbital distance and compressed orbits clear the Sun',()=>{
 assert.equal(orderedBodies.findIndex(b=>b.id==='ceres'),5);assert.ok(orderedBodies.findIndex(b=>b.id==='ceres')<orderedBodies.findIndex(b=>b.id==='jupiter'));
 for(const r of [120,160,220]){let previous=0;for(const b of orderedBodies.slice(1)){const radius=orbitRadius(b.au,r);assert.ok(radius>previous);previous=radius;}assert.ok(orbitRadius(find('mercury').au,r)>12+2+10);}
 assert.ok(belts[0].inner>find('mars').au&&belts[0].outer<find('jupiter').au);
});
test('journey includes moons with exact parent-centric offsets, without changing planet distances',()=>{
 assert.equal(journeyPosition(find('earth')),AU);assert.equal(journeyPosition(find('moon'))-AU,384400);
 assert.equal(journeyObjects(false).some(b=>b.parent),false);assert.equal(journeyObjects(true).filter(b=>b.parent).length,21);
 const sorted=journeyObjects(true);for(let i=1;i<sorted.length;i++)assert.ok(journeyPosition(sorted[i])>=journeyPosition(sorted[i-1]));
});

test('all moon names fit without colliding, even in narrow clustered views',()=>{for(const width of[320,600,1400]){const labels=labelLayout(journeyObjects(true).map(b=>({name:b.name,x:width/2})),width,350,s=>s.length*7);assert.equal(labels.length,journeyObjects(true).length);for(let i=0;i<labels.length;i++){const a=labels[i];assert.ok(a.left>=0&&a.right<=width);for(const b of labels.slice(i+1))assert.ok(Math.abs(a.y-b.y)>=17||a.right<=b.left||a.left>=b.right);}}});
