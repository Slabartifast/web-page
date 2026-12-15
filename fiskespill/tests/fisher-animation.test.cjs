const fs=require("fs"),vm=require("vm"),assert=require("assert/strict");
const c=vm.createContext({window:{},Math,Date,Image:class{constructor(){this.complete=true;this.naturalWidth=96;this.naturalHeight=112;}}});
for(const f of ["gameState","spriteData","fishData","maps","shop","player","fisherArtData","fisherAnimator"])vm.runInContext(fs.readFileSync("src/"+f+".js","utf8"),c);
const A=c.window.FjordFritert,s=A.createInitialState();let count=0;
for(const action of ["walk","cast","boat"])for(const dir of ["down","right","up","left"]){
 assert.equal(A.FISHER_ART[action][dir].length,4);
 for(const uri of A.FISHER_ART[action][dir]){const png=Buffer.from(uri.split(",")[1],"base64");assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),112);count++;}
}
for(const [x,y,dir] of [[0,1,"down"],[1,0,"right"],[0,-1,"up"],[-1,0,"left"]]){
 s.player.facingX=x;s.player.facingY=y;assert.equal(A.getFisherFrame(s).direction,dir);
 s.fishing.mode="casting";
 const frames=[];for(const time of [.01,.15,.3,.45]){s.fishing.timer=time;frames.push(A.getFisherFrame(s).frame);}
 assert.equal(frames.join(","),"0,1,2,3","Full cast sequence for "+dir);
 s.onBoat=true;assert.equal(A.getFisherFrame(s).action,"boat");s.onBoat=false;s.fishing.mode="idle";
}
s.fishing.mode="aiming";
for(const aim of [0,.25,.5,.75,1]){s.fishing.aim=aim;const rod=A.getRodPose(s);assert.equal(rod.length,49,"Rod stays rigid while aiming");}
console.log(count+" consistent-size fisherman frames, four directions, casts, seating and rigid rod passed");
