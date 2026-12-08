import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION, getItems, ORDER, sourceItemNumber} from './data.mjs';
import {score, exploratoryZ, validateDraft} from './scoring.mjs';
import {compare, availableGroups, referenceData, toSeven, validatePersonal} from './comparison.mjs';

test('the study form uses its own five-point key and matching Norwegian reference',()=>{
 const items=getItems('study');assert.equal(items.length,20);
 for(const f of ORDER)assert.equal(items.filter(i=>i.factor===f).length,4);
 for(const target of [1,3,5]){
  const answers=Object.fromEntries(items.map(i=>[i.id,i.reverse?6-target:target]));
  assert.deepEqual(Object.values(score('study',answers).factors),ORDER.map(()=>target));
  assert.equal(score('study',answers).facets,null);
 }
 assert.equal(compare('study','E',3.06,'aasvik-2025').z,0);
 assert.ok(Math.abs(compare('study','N',2.9,'aasvik-2025').z-1)<1e-12);
 assert.equal(compare('short','E',4,'aasvik-2025'),null);
 assert.equal(compare('study','E',4,'norway'),null);
 assert.deepEqual(availableGroups('study').map(g=>g.id),['aasvik-2025']);
 assert.equal(validatePersonal({E:6,N:3,C:3,O:3,A:3},5),null);
 const draft={version:VERSION,mode:'study',page:0,answers:{'study-1':5}};
 assert.ok(validateDraft(draft));assert.equal(validateDraft({...draft,answers:{'study-1':6}}),null);
});

test('the inventories contain the expected independent domain and facet coverage',()=>{
 for(const [mode,size,perDomain] of [['short',30,6],['long',120,24]]){
  const items=getItems(mode);assert.equal(items.length,size);assert.equal(new Set(items.map(i=>i.id)).size,size);
  for(const f of ORDER)assert.equal(items.filter(i=>i.factor===f).length,perDomain);
  for(let p=0;p<size;p+=5)assert.equal(new Set(items.slice(p,p+5).map(i=>i.factor)).size,5);
 }
 const long=getItems('long');assert.equal(long.filter(i=>i.reverse).length,55);
 assert.equal(getItems('short').filter(i=>i.reverse).length,15);
 assert.equal(new Set(long.map(i=>i.sourceNumber)).size,120);
 assert.equal(sourceItemNumber('C4',0),50);assert.equal(sourceItemNumber('C4',1),20);
 assert.equal(sourceItemNumber('C4',2),110);assert.equal(sourceItemNumber('C4',3),80);
 assert.equal(sourceItemNumber('A3',0),44);assert.equal(sourceItemNumber('A3',1),14);
 for(const facet of new Set(long.map(i=>i.facet)))assert.equal(long.filter(i=>i.facet===facet).length,4);
});
test('directional endpoint profiles correctly reverse all negative items',()=>{
 for(const mode of ['short','long']) for(const expected of [1,4,7]){
  const answers=Object.fromEntries(getItems(mode).map(i=>[i.id,i.reverse?8-expected:expected]));
  const report=score(mode,answers);assert.deepEqual(Object.values(report.factors),[expected,expected,expected,expected,expected]);
  if(mode==='long')assert.ok(Object.values(report.facets).every(v=>v===expected));else assert.equal(report.facets,null);
  assert.equal(Object.values(answers)[0],expected);
 }
});
test('a mixed hand-scored profile produces different domain means and catches uniform raw responding',()=>{
 const answers=Object.fromEntries(getItems('long').map(i=>[i.id,7]));
 const report=score('long',answers);assert.equal(report.factors.E,5.5);assert.equal(report.factors.N,5.25);assert.equal(report.uniform,true);
 const short=Object.fromEntries(getItems('short').map(i=>{const value=i.factor==='N'?2:6;return [i.id,i.reverse?8-value:value];}));assert.equal(score('short',short).factors.N,2);
});
test('missing, fractional, text, and out-of-range answers cannot produce a result',()=>{
 const answers=Object.fromEntries(getItems('short').map(i=>[i.id,4])),id=getItems('short')[0].id;
 for(const value of [undefined,0,8,3.5,'4',NaN])assert.throws(()=>score('short',{...answers,[id]:value}));
 assert.throws(()=>getItems('invalid'));
});
test('each reference uses its own units and length-specific standard deviation',()=>{
 assert.ok(Math.abs(exploratoryZ('long','N',4,'usa-published')-(12-11.10)/2.66)<1e-12);
 assert.ok(Math.abs(exploratoryZ('long','C',7,'usa-published')-(20-14.95)/2.34)<1e-12);
 assert.ok(Math.abs(exploratoryZ('long','A',4,'danish-study')-(72-97)/8.7)<1e-12);
 for(const mode of ['short','long'])for(const group of availableGroups(mode))for(const f of ORDER){
  const m=group.modes[mode][f].mean;
  assert.ok(Math.abs(compare(mode,f,toSeven(m),group.id).z)<1e-10);
  assert.equal(compare(mode,f,1,group.id).reference,toSeven(m));
 }
 assert.notEqual(exploratoryZ('short','E',4,'norway'),exploratoryZ('long','E',4,'norway'));
 assert.equal(exploratoryZ('short','E',4,'usa-published'),null);
 assert.equal(exploratoryZ('short','E',4,'danish-study'),null);
 assert.equal(exploratoryZ('long','X',4),null);assert.equal(exploratoryZ('long','E',8),null);
 assert.equal(compare('short','E',4,'unknown'),null);
});
test('private profiles produce differences and never invent population z scores',()=>{
 assert.deepEqual(compare('short','E',5,'personal',{E:4}),{kind:'person',reference:4,delta:1,z:null});
 assert.equal(compare('long','E',4,'personal',null),null);
 assert.equal(validatePersonal({E:4,N:4,C:4,O:4,A:8}),null);
 assert.equal(validatePersonal({E:4,N:4,C:4,O:4}),null);
 assert.deepEqual(validatePersonal({E:4,N:4,C:4,O:4,A:4}),{E:4,N:4,C:4,O:4,A:4});
});
test('frozen reference data documents the input hash, filters and actual sample counts',()=>{
 assert.equal(referenceData.inputSha256,'526daf7ebe7d480ba71258cd20f0fc3b37ab3a43a2e4191c19a49e185a1df53b');
 assert.equal(referenceData.groups.find(g=>g.id==='norway').n,748);
 assert.equal(referenceData.groups.find(g=>g.id==='nordic').n,4197);
 assert.equal(referenceData.groups.find(g=>g.id==='international').n,339788);
 assert.equal(referenceData.filters.rows-referenceData.filters.excluded.incomplete,410376);
 assert.equal(referenceData.itemVersion,VERSION);
});
test('restored storage cannot skip unanswered pages, inject unknown answers or claim an incomplete result',()=>{
 const draft={version:VERSION,mode:'short',page:5,answers:{'short-E1-1':4},complete:true};
 assert.equal(validateDraft(draft).page,0);assert.equal(validateDraft(draft).complete,false);
 assert.equal(validateDraft({...draft,version:'old'}),null);assert.equal(validateDraft({...draft,page:-1}),null);
 assert.equal(validateDraft({...draft,answers:{bad:4}}),null);assert.equal(validateDraft({...draft,answers:{'short-E1-1':'4'}}),null);
 assert.equal(validateDraft(null),null);
 assert.equal(validateDraft({...draft,version:'2026-12-04.1'}),null);
 const full=Object.fromEntries(getItems('long').map(i=>[i.id,4]));assert.equal(validateDraft({version:VERSION,mode:'long',page:23,answers:full,complete:true}).complete,true);
 assert.equal(validateDraft({version:'2026-12-04.1',mode:'long',page:23,answers:full,complete:true}).complete,true);
});
