// Menu wiring/phase smoke test with DOM-shaped elements, not a visual layout test.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync('index.html','utf8'),nodes=new Map();
for(const [,id] of html.matchAll(/\bid="([^"]+)"/g))nodes.set(id,{id,innerHTML:'',textContent:'',dataset:{},style:{},scrollTop:0,handlers:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(type,fn){this.handlers[type]=fn;},querySelectorAll(){return [];}});
for(const n of nodes.values())n.querySelector=()=>null;
const document={fullscreenElement:null,getElementById(id){assert.ok(nodes.has(id),'Existing element '+id);return nodes.get(id);},querySelectorAll(sel){return sel==='.panel-body'?[...nodes.values()].filter(n=>n.id.startsWith('panel-')):[];}};
const c=vm.createContext({window:{addEventListener(){}},document,console,Math,Date,Image:class{}});
for(const [,p]of html.matchAll(/<script src="\.\/(src\/[^?]+)\?/g)){if(p==='src/main.js')continue;vm.runInContext(fs.readFileSync(p,'utf8'),c,{filename:p});}
const A=c.window.FjordFritert,s=A.createInitialState();A.beginCareer(s);
const game={state:s,actions:{},hasSavedCareer:true};A.initializeUI(game);A.renderUI(game);
assert.ok(nodes.get('menuPanel').innerHTML.includes('data-panel="projects"'));
s.ui.activePanel='projects';A.renderUI(game);assert.ok(nodes.get('projectsPanel').innerHTML.includes('Fjordatlaset'));assert.ok(!nodes.get('projectsPanel').innerHTML.includes('data-action="project-fund"'));
for(const id of ['astrid','ivar','mina'])A.discoverResidentProject(s,id);
s.day=25;s.level=8;s.money=40000;s.ui.activePanel='shop';s.ui.shopBuildingId='workshop';s.ui.shopView='projects';Object.assign(s.player,{x:2160,y:3325});A.renderUI(game);
assert.ok(!nodes.get('shopPanel').innerHTML.includes('data-action="project-fund"'),'Workshop is only an overview');
let saved=0;A.saveGame=()=>saved++;
const click=(id,dataset)=>nodes.get(id).handlers.click({target:{closest(){return {dataset};}}});
const plaque=A.LEGACY_PLAQUES.find(p=>p.projectId==='atlas');Object.assign(s.player,{x:plaque.x,y:plaque.y+42});assert.ok(A.openProjectPlaque(s,'atlas'));A.renderUI(game);
assert.ok(nodes.get('projectsPanel').innerHTML.includes('data-action="project-fund"'));
click('projectsPanel',{action:'project-fund',project:'atlas'});assert.equal(s.money,30000);assert.equal(saved,1);assert.ok(nodes.get('projectsPanel').innerHTML.includes('Doner til artsarkivet'));assert.ok(nodes.get('projectsPanel').innerHTML.includes('10000 kr satt av'));
s.inventory=[{id:'donation-abbor',fishId:'abbor',name:'Abbor',weightKg:.5}];A.renderUI(game);click('projectsPanel',{action:'project-donate',fish:'donation-abbor'});assert.equal(s.inventory.length,0);assert.equal(s.legacy.projects.atlas.specimens.length,1);assert.equal(saved,2);assert.equal(s.money,30000);
s.ui.activePanel='shop';s.ui.shopBuildingId='workshop';Object.assign(s.player,{x:2160,y:3325});
click('shopPanel',{action:'project-view',view:'shop'});assert.ok(nodes.get('shopPanel').innerHTML.includes('Stoler og bord'));assert.ok(!nodes.get('shopPanel').innerHTML.includes('Finansier resten'));
s.ui.shopBuildingId='builder';Object.assign(s.player,{x:3150,y:3285});s.ui.shopView='projects';A.renderUI(game);assert.ok(!nodes.get('shopPanel').innerHTML.includes('data-action="project-fund"'));assert.ok(!nodes.get('shopPanel').innerHTML.includes('Stoler og bord'));
for(const phase of ['title','restaurant','evening','summary','dayReport','afterShop','afterSkills']){s.phase=phase;A.renderUI(game);}
console.log('All script imports, project panel, delegated plaque funding/donation, workshop overview, wrong-plaque isolation and career screen phases passed');
