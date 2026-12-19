const fs=require("fs"),vm=require("vm");
const c=vm.createContext({window:{},Image:class {constructor(){this.complete=false;}},console,Math,Date});
for(const f of ["gameState","spriteData","fishData","fishArt","maps","worldGeometry","world","environmentArt","artDirectionData","projectArtData","artDirection","shop","legacy","legacyRender","player","fishBehavior","fishing","restaurant","worldLife","fishSchools","worldRender"])
 vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert,s=A.createInitialState();A.beginCareer(s);
const ctx=new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
A.drawWorld(ctx,s,0);
for(let level=0;level<=3;level++){
 for(const p of Object.values(s.legacy.projects))p.level=level;
 for(const point of A.LEGACY_LANDMARKS){Object.assign(s.player,{x:point.x,y:point.y});A.drawWorld(ctx,s,0);}
}
for(const [x,y] of [[1150,2350],[1680,2100],[1200,850],[2870,3310],[3900,3550]]){
 s.player.x=x;s.player.y=y;
 for(let t=0;t<120;t+=3){
   s.worldTime=t;A.updateFishSchools(s,.05);
   A.drawWorld(ctx,s,t);
   for(const f of A.getAmbientFish(s,t)){
     const choices=A.getFishChoicesAt(s,f);
     if(!choices.some(e=>e.fish.id===f.id&&e.weight>0))throw Error("Uncatchable visible fish "+f.id);
     if(!A.getWaterBody(f.x,f.y))throw Error("Fish on land");
   }
 }
}
console.log("World renderer smoke check passed");
