import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION, getItems, ORDER} from './data.mjs';
import {score, exploratoryZ, validateDraft} from './scoring.mjs';

test('the inventories contain the expected independent domain and facet coverage',()=>{
 for(const [mode,size,perDomain] of [['short',30,6],['long',120,24]]){
  const items=getItems(mode);assert.equal(items.length,size);assert.equal(new Set(items.map(i=>i.id)).size,size);
  for(const f of ORDER)assert.equal(items.filter(i=>i.factor===f).length,perDomain);
  for(let p=0;p<size;p+=5)assert.equal(new Set(items.slice(p,p+5).map(i=>i.factor)).size,5);
 }
 const long=getItems('long');assert.equal(long.filter(i=>i.reverse).length,55);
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
 const short=Object.fromEntries(getItems('short').map(i=>[i.id,i.factor==='N'?2:6]));assert.equal(score('short',short).factors.N,2);
});
test('missing, fractional, text, and out-of-range answers cannot produce a result',()=>{
 const answers=Object.fromEntries(getItems('short').map(i=>[i.id,4])),id=getItems('short')[0].id;
 for(const value of [undefined,0,8,3.5,'4',NaN])assert.throws(()=>score('short',{...answers,[id]:value}));
 assert.throws(()=>getItems('invalid'));
});
test('reference comparison uses facet-sum units and is never applied to the custom short test',()=>{
 // At a seven-point mean of 4, the equivalent four-item sum is 12.
 assert.ok(Math.abs(exploratoryZ('long','N',4)-(12-11.10)/2.66)<1e-12);
 assert.ok(Math.abs(exploratoryZ('long','C',7)-(20-14.95)/2.34)<1e-12);
 assert.equal(exploratoryZ('short','E',4),null);assert.equal(exploratoryZ('long','X',4),null);assert.equal(exploratoryZ('long','E',8),null);
});
test('restored storage cannot skip unanswered pages, inject unknown answers or claim an incomplete result',()=>{
 const draft={version:VERSION,mode:'short',page:5,answers:{'short-E1-1':4},complete:true};
 assert.equal(validateDraft(draft).page,0);assert.equal(validateDraft(draft).complete,false);
 assert.equal(validateDraft({...draft,version:'old'}),null);assert.equal(validateDraft({...draft,page:-1}),null);
 assert.equal(validateDraft({...draft,answers:{bad:4}}),null);assert.equal(validateDraft({...draft,answers:{'short-E1-1':'4'}}),null);
 assert.equal(validateDraft(null),null);
 const full=Object.fromEntries(getItems('long').map(i=>[i.id,4]));assert.equal(validateDraft({version:VERSION,mode:'long',page:23,answers:full,complete:true}).complete,true);
});
