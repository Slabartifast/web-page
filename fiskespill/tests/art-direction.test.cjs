const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),zlib=require('zlib');
class Picture{constructor(){this.complete=true;this.naturalWidth=96;this.naturalHeight=112;}set src(value){this.source=value;if(value?.startsWith('data:image/png;base64,')){const b=Buffer.from(value.split(',')[1],'base64');this.naturalWidth=b.readUInt32BE(16);this.naturalHeight=b.readUInt32BE(20);}}get src(){return this.source;}}
const c=vm.createContext({window:{},Image:Picture,Math,Date,console});
for(const name of ['gameState','spriteData','fishData','fishArt','maps','worldGeometry','world','environmentArt','villageSprites','houseSprites','shop','player','fishBehavior','fishing','restaurant','legacy','residentArtData','residents','fisherArtData','artDirectionData','artDirection','fisherAnimator','worldArtData','worldArt','natureArtData','nature','worldLife','fishSchools','worldRender','legacyRender','restaurantScene'])vm.runInContext(fs.readFileSync('src/'+name+'.js','utf8'),c);
const A=c.window.FjordFritert;
function pixels(source){
 const b=Buffer.from(source.split(',')[1],'base64'),w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert.equal(b[25],3,'Runtime art uses compact indexed PNG');
 let at=8,alpha,ids=[];while(at<b.length){const length=b.readUInt32BE(at),kind=b.toString('ascii',at+4,at+8),data=b.subarray(at+8,at+8+length);if(kind==='tRNS')alpha=data;if(kind==='IDAT')ids.push(data);at+=length+12;}
 const raw=zlib.inflateSync(Buffer.concat(ids)),out=[];for(let y=0;y<h;y++){assert.equal(raw[y*(w+1)],0);for(let x=0;x<w;x++)out.push(alpha[raw[y*(w+1)+x+1]]);}
 return {w,h,alpha:out};
}
let frameCount=0;
for(const [name,frames] of Object.entries(A.VEGETATION_ART)){
 assert.equal(frames.length,4);assert.equal(new Set(frames).size,4,name+' has four genuinely different frames');
 for(const source of frames){const p=pixels(source),tree=['spruce','birch','oak'].includes(name),size=tree?128:64,root=tree?120:56;assert.equal(p.w,size);assert.equal(p.h,size);
  let maxY=0,painted=0;for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(p.alpha[y*size+x]){maxY=Math.max(maxY,y);painted++;}
  assert.ok(Math.abs(maxY-root)<=2,name+' roots share a stable baseline');assert.ok(painted>150&&painted<size*size*.85,'Sprite has transparency and visible drawing');frameCount++;
 }
}
assert.equal(frameCount,24);
for(let t=0;t<30;t+=.1){const wind=A.getVegetationWind(t,42);assert.ok(Math.abs(wind.shear)<=.0035);assert.ok(Math.abs(wind.scaleY-1)<=.0007);}
A.waterReducedMotion=true;assert.deepEqual(JSON.parse(JSON.stringify(A.getVegetationWind(7,9))),{shear:0,scaleX:1,scaleY:1});A.waterReducedMotion=false;
for(const name of ['kelp','flag','clothes','nets','crane','well','barrel','lamp','lily','mushrooms','lighthouse-0','lighthouse-3','gull-0','gull-1','butterfly-0','dragonfly-1','fishing-rod','shadow','glow'])assert.ok(A.DECO_ART[name]);
assert.ok(pixels(A.DECO_ART.shadow).alpha.some(a=>a>0&&a<255),'Contact shadows have soft raster alpha');
const s=A.createInitialState();A.beginCareer(s);s.residents=[];
function position(x,y){Object.assign(s.player,{x,y});return A.getWorldRenderQueue(s);}
let q=position(2400,2770);assert.ok(q.findIndex(a=>a.key==='player')<q.findIndex(a=>a.key==='restaurant'),'Player behind house is drawn first');
q=position(2400,3000);assert.ok(q.findIndex(a=>a.key==='player')>q.findIndex(a=>a.key==='restaurant'),'Player in front of house is drawn last');
const tree=A.getVisibleScenery({player:{x:400,y:2350}}).find(d=>d.type==='oak'||d.type==='spruce');
for(const offset of [-12,20]){q=position(tree.x,tree.y+offset);const p=q.findIndex(a=>a.kind==='player'),t=q.findIndex(a=>a.detail===tree);assert.ok(t>=0);assert.ok(offset<0?p<t:p>t,'Tree occludes according to the player foot position');}
const tower=A.LEGACY_LANDMARKS.find(p=>p.id==='headland');q=position(tower.x,tower.y+25);assert.ok(q.findIndex(a=>a.key==='player')>q.findIndex(a=>a.key==='legacy-headland'),'Lighthouse follows the same depth rule');
let drawnPlayer=0;const draws=[],ctx=new Proxy({}, {get:(o,k)=>k==='drawImage'?(...args)=>draws.push(args):o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
A.drawWorld(ctx,s,2,()=>drawnPlayer++);assert.equal(drawnPlayer,1,'Player is drawn exactly once');
const light=hour=>{s.phase='day';s.dayTimeRemaining=(18-hour)*15;return A.getDayLighting(s);};
const morning=light(6),noon=light(12),dusk=light(18);assert.ok(morning.alpha>noon.alpha);assert.ok(dusk.alpha>morning.alpha);assert.equal(morning.lamps,0);assert.ok(dusk.lamps>.9);
let last=light(6);for(let hour=6.05;hour<=18;hour+=.05){const current=light(hour);assert.ok(Math.abs(current.alpha-last.alpha)<.01,'Light transitions are continuous');last=current;}
s.phase='restaurant';s.customerMix=Array(100).fill('lokale');
for(const [field,levels] of [['restaurantLevel',5],['kitchenLevel',3],['chairsLevel',5],['comfortLevel',3],['serviceLevel',2],['tankLevel',3]]){
 const original={...s.equipment},plans=new Set();for(let n=field==='restaurantLevel'?1:0;n<=levels;n++){s.equipment[field]=n;plans.add(JSON.stringify(A.getRestaurantScenePlan(s)));}assert.equal(plans.size,field==='restaurantLevel'?5:levels+1,field+' changes the scene at every level');s.equipment=original;
}
Object.assign(s.equipment,{restaurantLevel:5,kitchenLevel:3,chairsLevel:5,comfortLevel:3,serviceLevel:2,tankLevel:3});s.phase='evening';s.evening={elapsed:3};s.lastDaySummary={served:100};
draws.length=0;
const before=JSON.stringify(s),result=A.drawRestaurantScene(ctx,s);assert.ok(result.ready);assert.equal(result.plan.capacity,100);assert.equal(result.plan.tableCount,12);assert.ok(result.plan.layers.some(l=>l.id==='kitchen-3'));assert.ok(result.plan.layers.some(l=>l.id==='tank-3'));assert.equal(JSON.stringify(s),before,'Illustration never changes gameplay or saved state');
const people=new Set(Object.values(A.RESIDENT_ART).flatMap(person=>Object.values(person).flat()));
assert.ok(!draws.some(args=>people.has(args[0]?.src)),'Restaurant illustration contains furnishings, no people');
const cache=A.getArtCacheInfo().images;for(let i=0;i<20;i++)A.drawRestaurantScene(ctx,s);assert.equal(A.getArtCacheInfo().images,cache,'Raster decoding is reused across frames');
assert.ok(fs.statSync('src/artDirectionData.js').size<800000,'Full graphic package remains below 800 kB');
for(const file of ['src/worldLife.js','src/legacyRender.js'])assert.ok(!/ctx\.(fillRect|arc|ellipse|quadraticCurveTo)/.test(fs.readFileSync(file,'utf8')),file+' no longer draws geometric scenery');
const html=fs.readFileSync('index.html','utf8');assert.ok(html.includes('art-v10-20261219'));assert.ok(html.includes('id="restaurantScene"'));assert.ok(html.includes('id="eveningScene"'));
console.log(JSON.stringify({vegetationFrames:frameCount,decorSprites:Object.keys(A.DECO_ART).length,restaurantLayers:Object.keys(A.DINING_ART).length,packedBytes:fs.statSync('src/artDirectionData.js').size}));
console.log('Fixed vegetation roots, depth ordering, one player, raster props, continuous daylight, every restaurant upgrade, service layers, unchanged gameplay and cached drawing passed');
