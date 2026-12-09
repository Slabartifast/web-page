import {journeyObjects,journeyPosition} from './layout.mjs?v=6';
export const journeyEnd=Math.max(...journeyObjects(true).map(journeyPosition));
export const locationFraction=km=>Math.max(0,Math.min(1,km/journeyEnd));
// Round upwards to a 1/2/5 step so long AE labels have room at every zoom.
export function rulerStep(span,width,labelWidth=120){
 const raw=span/Math.max(1,Math.floor(width/labelWidth));
 const power=10**Math.floor(Math.log10(raw));
 return [1,2,5,10].find(n=>n*power>=raw)*power;
}
