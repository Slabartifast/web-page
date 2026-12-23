const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),zlib=require('zlib');
class Picture{constructor(){this.complete=true;this.naturalWidth=this.naturalHeight=64;}set src(src){this.source=src;if(src?.startsWith('data:image/png')){const b=Buffer.from(src.split(',')[1],'base64');this.naturalWidth=b.readUInt32BE(16);this.naturalHeight=b.readUInt32BE(20);}}}
const c=vm.createContext({window:{},Math,Date,console,Image:Picture});
for(const id of ['gameState','spriteData','fishData','fishArt','maps','worldGeometry','world','shop','legacy','player','fishBehavior','fishing','restaurant','residentArtData','residents','residentDialogueData','residentDialogue','artDirectionData','projectArtData','artDirection','legacyRender','legacyUI','worldLife'])vm.runInContext(fs.readFileSync('src/'+id+'.js','utf8'),c,{filename:id});
const A=c.window.FjordFritert,s=A.createInitialState();A.beginCareer(s);s.residents=[];s.day=25;s.level=8;s.money=500000;
let html=A.renderLegacyProjects(s,true);
for(const d of A.LEGACY_PROJECTS){assert.ok(html.includes(d.name));assert.ok(!html.includes(d.description));assert.ok(!html.includes(d.titles[0]));assert.equal(A.hasDiscoveredProject(s,d.id),false);}
assert.ok(html.includes('Spør de lokale'));assert.ok(html.includes('???'));assert.ok(!html.includes('Finansiert:'));assert.ok(!html.includes('Ut på tur'));assert.ok(!html.includes('project-fund'));
assert.equal(A.startResidentConversation(s,'mina'),false);assert.equal(A.hasDiscoveredProject(s,'atlas'),false,'Unreachable residents cannot reveal projects');
for(const p of A.LEGACY_PLAQUES){
 assert.ok(!A.isPointInWater(A.WORLD,p.x,p.y));assert.equal(A.canOccupyPoint(A.WORLD,s,p.x,p.y),false,'Plaque base has collision');
 for(const offset of [-55,42]){Object.assign(s.player,{x:p.x,y:p.y+offset});assert.ok(A.canOccupyPoint(A.WORLD,s,s.player.x,s.player.y));assert.equal(A.getWorldInteraction(s).projectId,p.projectId);assert.ok(A.openProjectPlaque(s,p.projectId));assert.equal(s.ui.activePanel,'projects');const panel=A.renderLegacyProjects(s,false,s.ui.projectPlaqueId);assert.ok(panel.includes('???'));assert.equal((panel.match(/legacy-card/g)||[]).length,1,'Plaque opens only its own project');}
 s.pendingCatch={};assert.equal(A.openProjectPlaque(s,p.projectId),false);s.pendingCatch=null;
 s.onBoat=true;assert.equal(A.getProjectPlaqueInteraction(s),null);s.onBoat=false;
}
Object.assign(s.player,{x:2400,y:3000});assert.equal(A.openProjectPlaque(s,'atlas'),false,'Reading requires standing at the plaque');
Object.assign(s.player,{x:2160,y:3325});s.ui.shopBuildingId='workshop';assert.equal(A.contributeToProject(s,'atlas').ok,false,'Hidden projects cannot be funded through stale UI');
let revealed=0;
for(const d of A.LEGACY_PROJECTS){
 const resident={id:d.residentId,x:2400,y:3060,hidden:false,opacity:1,walking:false};s.residents=[resident];s.ui.activePanel=null;Object.assign(s.player,{x:2430,y:3060});
 assert.ok(A.startResidentConversation(s,d.residentId));assert.equal(A.hasDiscoveredProject(s,d.id),false);assert.ok(A.chooseResidentReply(s,'project'));assert.equal(s.dialogue.projectId,d.id);assert.ok(s.dialogue.line.includes(d.name));assert.ok(A.hasDiscoveredProject(s,d.id));revealed++;
 assert.equal(A.LEGACY_PROJECTS.filter(d=>A.hasDiscoveredProject(s,d.id)).length,revealed,'Each resident reveals exactly one project');
 const panel=A.renderLegacyProjects(s,false,d.id);assert.ok(panel.includes(d.description));assert.ok(panel.includes('Finansiert:'));assert.ok(!panel.includes('project-fund'),'Plaques are status displays');
 const saved=A.hydrateState(JSON.parse(JSON.stringify(s)));assert.ok(A.hasDiscoveredProject(saved,d.id));assert.equal(saved.legacy.projects[d.id].discoveredDay,25,'Project conversations survive loading');
}
s.residents=[];Object.assign(s.player,{x:2160,y:3325});s.ui.shopBuildingId='workshop';assert.equal(A.contributeToProject(s,'atlas').ok,false,'Workshop no longer accepts project contributions');
const atlasPlaque=A.LEGACY_PLAQUES.find(p=>p.projectId==='atlas');Object.assign(s.player,{x:atlasPlaque.x,y:atlasPlaque.y+42});assert.ok(A.openProjectPlaque(s,'atlas'));assert.equal(A.contributeToProject(s,'feast').ok,false,'Each plaque accepts only its own contributions');assert.ok(A.renderLegacyProjects(s,false,'atlas').includes('project-fund'));assert.ok(A.contributeToProject(s,'atlas').ok);assert.equal(s.money,490000);
const migrated=A.hydrateState({day:30,level:9,legacy:{projects:{atlas:{paid:10000},lighthouse:{level:2},feast:{}}}});
assert.ok(A.hasDiscoveredProject(migrated,'atlas'));assert.ok(A.hasDiscoveredProject(migrated,'lighthouse'));assert.equal(A.hasDiscoveredProject(migrated,'feast'),false);assert.equal(migrated.legacy.projects.atlas.paid,10000);
// All three new tall tower stages keep their shared root and are substantially taller than houses.
const draw=[],ctx={save(){},restore(){},translate(){},rotate(){},drawImage(...args){draw.push(args);}};
for(let level=0;level<=3;level++){
 s.legacy.projects.lighthouse.level=level;const actors=A.getLegacyRenderActors(s),tower=actors.find(a=>a.key==='legacy-headland');assert.equal(actors.filter(a=>a.id.startsWith('plaque-')).length,3);draw.length=0;A.drawLegacyActor(ctx,s,tower);assert.equal(draw.length,1);
 if(level){const image=draw[0][0];assert.equal(image.naturalWidth,128);assert.equal(image.naturalHeight,256);assert.ok(draw[0][4]>=350);assert.equal(tower.anchor,246/256);}
}
Object.assign(s.player,{x:3330,y:1160});assert.ok(A.getLandmarkCameraLookUp(s,410)>150);s.onBoat=true;assert.equal(A.getLandmarkCameraLookUp(s,410),0);s.onBoat=false;
assert.ok(fs.statSync('src/projectArtData.js').size<100000,'New art remains below 100 kB');
// Verify the actual bird source selection excludes the brown rubble and retains the full gull.
for(let frame=0;frame<2;frame++){
 draw.length=0;assert.ok(A.drawAmbientBird(ctx,{x:0,y:0,width:30,angle:0,frame}));const [,sx,sy,sw,sh]=draw[0];assert.deepEqual([sx,sy,sw,sh],[0,30,64,28]);
 const b=Buffer.from(A.DECO_ART['gull-'+frame].split(',')[1],'base64');let at=8,alpha,ids=[];while(at<b.length){const n=b.readUInt32BE(at),kind=b.toString('ascii',at+4,at+8),data=b.subarray(at+8,at+8+n);if(kind==='tRNS')alpha=data;if(kind==='IDAT')ids.push(data);at+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(ids));let kept=0,removed=0,outside=0;
 for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(alpha[raw[y*65+x+1]]>128){if(y<20)removed++;else if(y>=sy&&y<sy+sh)kept++;else outside++;}
 assert.ok(removed>100,'Original sprite really contains detached brown art');assert.ok(kept>200,'Whole white bird is retained');assert.equal(outside,0,'No gull pixels are clipped');
}
console.log('Hidden project details, three reachable plaques, guarded interactions, one resident per project, save migration, large tower stages and rubble-free bird crops passed');
