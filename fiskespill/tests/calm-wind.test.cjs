const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
class Picture{constructor(){this.complete=true;this.naturalWidth=this.naturalHeight=64;}}
const c=vm.createContext({window:{},Image:Picture,Math,Date});
for(const name of ['gameState','fishData','maps','worldGeometry','world','shop','environmentArt','artDirectionData','artDirection','natureArtData','worldLife'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
const A=c.window.FjordFritert,sources=new Set(),transforms=[],roots=[];
const ctx={save(){},restore(){},translate(x,y){roots.push([x,y]);},transform(...values){transforms.push(values);},drawImage(img){sources.add(img.src);}};
for(const name of ['spruce','birch','oak','bush','scrub','bilberry']){
 sources.clear();transforms.length=0;roots.length=0;
 for(let i=0;i<1200;i++)A.drawVegetation(ctx,name,100,200,100,i/60,57);
 assert.equal(sources.size,1,name+' uses one still image through the entire wind cycle');
 assert.equal([...sources][0],A.ENV_ART[name]||A.NATURE_ART[name]);
 assert.ok(roots.every(([x,y])=>x===100&&y===200),'Wind never moves the roots');
 let previous=null;
 for(const [sx,b,shear,sy,tx,ty] of transforms){
  assert.ok(Math.abs(shear)<=.0035&&Math.abs(sx-1)<=.0012&&Math.abs(sy-1)<=.0007,'Deformation remains below one pixel at normal tree sizes');
  assert.equal(b,0);assert.equal(tx,0);assert.equal(ty,0);
  if(previous!==null)assert.ok(Math.abs(shear-previous)*114<.005,'Wind changes smoothly, with no frame jumps');previous=shear;
 }
}
const spread=new Set();let glides=0,flaps=0;
for(let time=0;time<240;time+=.25){
 for(let i=0;i<4;i++){
  const a=A.getAmbientBirdPose(i,time),b=A.getAmbientBirdPose(i,time+1/60);
  assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.angle));
  assert.ok(Math.hypot(b.x-a.x,b.y-a.y)<1.2,'Bird routes are continuous, including waypoint transitions');
  assert.equal(JSON.stringify(a),JSON.stringify(A.getAmbientBirdPose(i,time)),'Paused birds remain deterministic');
  if(a.gliding)glides++;else flaps++;
 }
 const a=A.getAmbientBirdPose(0,time),b=A.getAmbientBirdPose(1,time);spread.add(Math.round(Math.hypot(a.x-b.x,a.y-b.y)/10));
}
assert.ok(spread.size>12,'Independent routes do not preserve a fixed formation');assert.ok(glides>100&&flaps>100,'Birds alternate between gliding and individually phased flapping');
for(let i=0;i<4;i++){
 const p=A.getAmbientBirdPose(i,0),q=A.getAmbientBirdPose(i,80);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>10,'Birds do not share the old looping orbit');
}
A.waterReducedMotion=true;assert.equal(JSON.stringify(A.getAmbientBirdPose(2,0)),JSON.stringify(A.getAmbientBirdPose(2,20)));assert.equal(A.getVegetationWind(99,3).shear,0);
console.log('One original image per tree/bush, fixed roots, subpixel wind without frame cuts, independent continuous bird routes and gliding pauses passed');
