const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const c=vm.createContext({window:{FjordFritert:{}},Image:class{constructor(){this.complete=true;this.naturalWidth=64;this.naturalHeight=64;}}});
for(const f of ["worldArtData","worldArt"])vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert;
for(const name of ["pond","river","sea","grass"]){
 const frames=A.ANIMATION_ART[name];assert.equal(frames.length,4);assert.equal(new Set(frames).size,4,name+" has four distinct painted frames");
 const seen=new Set();for(let i=0;i<280;i++)seen.add(A.getWorldAnimation(name,i*.05).index);
 assert.equal(seen.size,4,name+" actually changes frame over time");
 assert.equal(A.getWorldAnimation(name,3.21),A.getWorldAnimation(name,3.21),"Paused animation is stable and reuses decoded frames");
 for(const src of frames){const bytes=Buffer.from(src.split(",")[1],"base64");assert.equal(bytes.readUInt32BE(16),64);assert.equal(bytes.readUInt32BE(20),64);}
}
assert.equal(Object.keys(A.WORLD_ART).length,12);
assert.equal(new Set(["rock-moss","rock-split","rock-pebbles","rock-slate"].map(k=>A.WORLD_ART[k])).size,4);
console.log("Four-frame raster water/grass loops, stable slots, cached decoding and 12 new props passed");
