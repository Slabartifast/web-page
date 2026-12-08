import {getItems, ORDER, VERSION,scaleMax} from './data.mjs?v=2026-12-08.1';
import {compare} from './comparison.mjs?v=2026-12-08.1';
export const mean = xs => xs.reduce((a,b)=>a+b,0)/xs.length;
export function score(mode, answers) {
 const items=getItems(mode);
 const max=scaleMax(mode);
 if(items.some(item=>!Number.isInteger(answers[item.id])||answers[item.id]<1||answers[item.id]>max)) throw new Error(`Alle utsagn må besvares fra 1 til ${max}.`);
 const keyed=item=>item.reverse?max+1-answers[item.id]:answers[item.id];
 const factors=Object.fromEntries(ORDER.map(factor=>[factor,mean(items.filter(i=>i.factor===factor).map(keyed))]));
 const facets=mode==='long'?Object.fromEntries([...new Set(items.map(i=>i.facet))].map(f=>[f,mean(items.filter(i=>i.facet===f).map(keyed))])):null;
 return {factors,facets,answered:items.length,uniform:new Set(items.map(i=>answers[i.id])).size===1};
}
// Subset-specific reference SDs are required for the new short form.
export function exploratoryZ(mode,factor,value,reference='norway') {return compare(mode,factor,value,reference)?.z??null;}
export function responseBand(value) { return value<3?'low':value>5?'high':'middle'; }
export function validateDraft(draft) {
 if(!draft||!['short','long','study'].includes(draft.mode)) return null;
 // Long-form items and keys are unchanged; old short forms cannot inherit new norms.
 if(draft.version!==VERSION&&!(draft.version==='2026-12-04.1'&&draft.mode==='long'))return null;
 const items=getItems(draft.mode);
 if(!Number.isInteger(draft.page)||draft.page<0||draft.page>=items.length/5||!draft.answers||typeof draft.answers!=='object'||Array.isArray(draft.answers)) return null;
 const allowed=new Set(items.map(i=>i.id));
 if(Object.entries(draft.answers).some(([id,v])=>!allowed.has(id)||!Number.isInteger(v)||v<1||v>scaleMax(draft.mode))) return null;
 // A restored draft may revisit a page but must not jump past unanswered pages.
 const firstMissing=items.findIndex(i=>!draft.answers[i.id]);
 const page=firstMissing<0?draft.page:Math.min(draft.page,Math.floor(firstMissing/5));
 return {mode:draft.mode,page,answers:{...draft.answers},complete:draft.complete===true&&firstMissing<0};
}
