// Smooth position, zero velocity and acceleration at both ends.
export const ease=t=>{const x=Math.max(0,Math.min(1,t));return x*x*x*(10+x*(-15+6*x));};
export const travelDuration=(distance,viewportSpan)=>Math.min(5200,Math.max(1200,1200+650*Math.log10(1+Math.abs(distance)/Math.max(1,viewportSpan))));
export function coast(velocity,dt){const decay=Math.exp(-2.2*dt);return {distance:velocity*(1-decay)/2.2,velocity:velocity*decay};}
