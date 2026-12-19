const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const context=vm.createContext({window:{},Image:class{}});
for(const name of ['gameState','fishData','maps','shop','restaurant','worldArtData','worldArt','calmWaterArt','waterArtData'])
  vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),context);
const A=context.window.FjordFritert,s=A.createInitialState();
const available=()=>Array.from(A.getAvailableRecipes(s),r=>r.id);
assert.deepEqual(available(),['stekt','kokt','kaker']);
s.skills.kitchen=2;assert.ok(available().includes('filet'));assert.ok(!available().includes('suppe'));
s.skills.kitchen=3;assert.ok(available().includes('suppe'));
s.skills.kitchen=0;s.equipment.kitchenLevel=3;assert.equal(available().length,5,'Existing kitchens retain every unlocked recipe');
const filet=A.RECIPES.find(r=>r.id==='filet'),cakes=A.RECIPES.find(r=>r.id==='kaker');
const fish=q=>({fishId:'abbor',quality:q,taste:50});
assert.ok(A.getDishFoodScore(s,fish(85),filet)>A.getDishFoodScore(s,fish(85),cakes));
assert.ok(A.getDishFoodScore(s,fish(25),filet)<A.getDishFoodScore(s,fish(25),cakes));
assert.ok(filet.price>cakes.price);
assert.ok(!fs.readFileSync('src/gameState.js','utf8').includes('Senere nivåer gir større løft.'));
for(const [kind,frames] of Object.entries(A.WATER_SPRITES)){
  assert.equal(frames.length,4);assert.equal(new Set(frames).size,4);
  for(const source of frames){const png=Buffer.from(source.split(',')[1],'base64');assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),64);}
  const p=A.getWaterMotionPlacement(kind,3,4,5);assert.deepEqual(A.getWaterMotionPlacement(kind,3,4,5),p);
  if(kind==='river'){
    // Between wrap points, all current travels south at 10 world pixels/sec.
    for(let i=0;i<100;i++){
      const a=A.getWaterMotionPlacement(kind,i*.1,4,5),b=A.getWaterMotionPlacement(kind,i*.1+.01,4,5);
      if(b.y>a.y)assert.ok(Math.abs(b.y-a.y-.1)<1e-8);
      else assert.ok(a.alpha<.01&&b.alpha<.01,'Eddy fades out before recycling upstream');
    }
  }
}
assert.ok(A.WATER_MOTION.sea.width>A.WATER_MOTION.pond.width*1.5);
assert.ok(fs.statSync('src/waterArtData.js').size<65000,'All water tiles and animation frames stay under 65 kB');
const html=fs.readFileSync('index.html','utf8');
assert.ok(html.indexOf('src/waterArtData.js')<html.indexOf('src/terrain.js'));
assert.ok(html.includes('nature-v9-20261219'));
console.log('Skill recipe unlocks, existing kitchen compatibility, quality tradeoffs, southbound current, sprite frames and water budget passed');
