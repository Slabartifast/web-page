// Test-only player constructions; never loaded by the game or offered as hints.
import {sceneTools} from './scene-tools.mjs';
export function solveBuilding(w,id,t){
 if(t!==0)return;
 const {rect,cup}=sceneTools(w);
 if(id==='tnt-cup'){rect(132,128,7,24,19);for(let x=144;x<=150;x+=2)for(let y=115;y<=123;y+=4)w.set(x,y,3);w.set(138,127,7);}
 if(id==='salt-back'){cup(80,78,80,45);rect(84,124,72,5,11);}
 if(id==='rain-builder'){rect(50,45,140,4,16);cup(85,110,70,40);rect(89,127,62,18,2);rect(89,151,62,5,11);}
}
