const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const c=vm.createContext({window:{},Math,Date,console,Image:class{constructor(){this.complete=true;this.naturalWidth=this.naturalHeight=64;}}});
for(const name of ['gameState','spriteData','fishData','fishArt','maps','worldGeometry','world','environmentArt','shop','player','fishBehavior','fishing','restaurant','worldArtData','worldArt','natureArtData','nature','worldLife','terrain'])
 vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
const A=c.window.FjordFritert,s=A.createInitialState();A.beginCareer(s);
assert.equal(Object.keys(A.NATURE_ART).length,16);
assert.equal(new Set(Object.values(A.NATURE_ART)).size,16,'All silhouettes are distinct');
for(const data of Object.values(A.NATURE_ART)){
 const png=Buffer.from(data.split(',')[1],'base64');assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),64);assert.ok(png.length>500,'Nonempty drawn sprite');
}
const seen=new Set();let count=0;
const ctx=new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
for(const [x,y] of [[2400,3000],[2700,2230],[500,2300],[1300,1100],[3020,2200]]){
 Object.assign(s.player,{x,y});const scenery=A.getVisibleScenery(s);
 for(const d of scenery){if(!d.nature)continue;count++;seen.add(d.nature.id);
  assert.ok(A.NATURE_ART[d.nature.id]);assert.ok(d.nature.width>=30&&d.nature.width<=50);
  assert.equal(A.drawNatureSprite(ctx,d,2),true);
  if(['leaf-litter','fallen-branch'].includes(d.type))assert.equal(!!A.getWaterBody(d.x,d.y),false,'Forest debris stays on land');
 }
}
assert.ok(seen.size>=14,'Nature variants actually occur in the world');assert.ok(count>100);
for(const name of ['grass-short','grass-arch','grass-seed','clover','daisies','bluebells','heather','fern-small','fern-wide','scrub','bilberry'])assert.ok(seen.has(name),name+' is used');
assert.ok(A.getNatureCacheInfo().decoded<=16);
let changes=0;
for(let y=0;y<1200;y+=83)for(let x=0;x<1200;x+=71){
 const a=A.getGrassTextureSample(x,y),b=A.getGrassTextureSample(x+64,y),near=A.getGrassTextureSample(x+.001,y);
 assert.deepEqual(a,A.getGrassTextureSample(x,y),'Grass sampling is deterministic');
 assert.ok(Math.abs(a.u-near.u)<.01&&Math.abs(a.v-near.v)<.01,'Chunk edges have continuous coordinates');
 if(Math.abs((a.u-x)-(b.u-x-64))>.2)changes++;
 assert.ok(a.blend>=.32&&a.blend<=.68);
}
assert.ok(changes>200,'Grass no longer repeats the same offset every old tile width');
for(const kind of ['pond','river','sea'])assert.ok(A.WATER_MOTION[kind].opacity>=.25&&A.WATER_MOTION[kind].opacity<=.30);
assert.ok(fs.statSync('src/natureArtData.js').size<180000,'Nature art is bounded');
const html=fs.readFileSync('index.html','utf8');assert.ok(html.indexOf('src/nature.js')<html.indexOf('src/worldLife.js'));
console.log(JSON.stringify({natureSprites:seen.size,placedInSampledAreas:count,cached:A.getNatureCacheInfo().decoded}));
console.log('Sixteen nature sprites, varied real scenery, continuous nonrepeating grass, bounded decoding and clearer water passed');
