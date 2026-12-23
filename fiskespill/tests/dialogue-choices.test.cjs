const assert=require('assert/strict'),A=require('./load-story-game.cjs')();
function meet(s,id){s.phase='day';s.ui.activePanel=null;s.pendingCatch=null;s.fishing=A.createEmptyFishingState();s.onBoat=false;for(const r of s.residents)r.hidden=r.id!==id;Object.assign(s.player,{x:2430,y:3060});Object.assign(s.residents.find(r=>r.id===id),{x:2400,y:3060,hidden:false,opacity:1});return s;}
const s=A.createInitialState();A.beginCareer(s);
for(const def of A.LEGACY_PROJECTS){
 meet(s,def.residentId);assert.ok(A.startResidentConversation(s,def.residentId));assert.equal(s.dialogue.choices.length,6);assert.equal(A.hasDiscoveredProject(s,def.id),false,'Greeting does not reveal project requirements');
 assert.ok(A.chooseResidentReply(s,'tips'));assert.ok(s.dialogue.choices.some(c=>c.id==='freshwater'));assert.ok(A.chooseResidentReply(s,'freshwater'));assert.ok(s.dialogue.line.length>30);assert.equal(A.hasDiscoveredProject(s,def.id),false);
 assert.ok(A.chooseResidentReply(s,'joke'));const joke=s.dialogue.line;assert.ok(A.chooseResidentReply(s,'joke'));assert.notEqual(s.dialogue.line,joke,'Each resident has several jokes');
 assert.ok(A.chooseResidentReply(s,'project'));assert.ok(A.hasDiscoveredProject(s,def.id));assert.equal(s.dialogue.projectId,def.id);assert.ok(s.dialogue.line.includes('plakett'));
 assert.ok(A.chooseResidentReply(s,'plaque'));assert.ok(s.dialogue.line.includes('gressletta'));assert.ok(A.chooseResidentReply(s,'project'));
 const p=A.ensureLegacyState(s).projects[def.id];p.level=1;meet(s,def.residentId);assert.ok(A.startResidentConversation(s,def.residentId));assert.equal(s.dialogue.reaction.kind,'projectStage');assert.equal(s.residentMemories[def.residentId].projectStage,1);
 const reaction=s.dialogue.line;assert.ok(A.startResidentConversation(s,def.residentId));assert.notEqual(s.dialogue.line,reaction,'A completed stage is not congratulated on every greeting');
 p.level=2;assert.ok(A.startResidentConversation(s,def.residentId));assert.equal(s.dialogue.reaction.value,2);
 assert.equal(A.chooseResidentReply(s,'invent-a-reward'),false);assert.equal(A.getResidentDialogue(s,def.residentId,'unknown'),null);
}
const r=A.createInitialState();A.beginCareer(r);r.day=7;
const fish=kg=>({fishId:'abbor',name:'Abbor',weightKg:kg,qualityRank:2,qualityLabel:'Fin'});
A.recordCatchInJournal(r,fish(.5));assert.equal(r.recentRecordCatch,undefined,'First observation establishes a baseline');
A.recordCatchInJournal(r,fish(.4));assert.equal(r.recentRecordCatch,undefined);A.recordCatchInJournal(r,fish(1.6));assert.equal(r.recentRecordCatch.weightKg,1.6);
for(const id of ['astrid','ivar','mina']){meet(r,id);assert.ok(A.startResidentConversation(r,id));assert.ok(r.dialogue.line.includes('1.6 kg'));assert.ok(r.dialogue.line.includes('abbor'));const line=r.dialogue.line;assert.ok(A.startResidentConversation(r,id));assert.notEqual(r.dialogue.line,line,'Each resident remembers hearing the record');}
const saved=A.hydrateState(JSON.parse(JSON.stringify(r)));assert.equal(saved.residentMemories.mina.recordKey,r.residentMemories.mina.recordKey);assert.equal(saved.recentRecordCatch.weightKg,1.6);
meet(saved,'mina');assert.ok(A.startResidentConversation(saved,'mina'));assert.ok(!saved.dialogue.line.includes('Ny personlig'));
A.recordCatchInJournal(saved,fish(2.3));assert.ok(A.startResidentConversation(saved,'mina'));assert.ok(saved.dialogue.line.includes('2.3 kg'));
saved.day+=4;meet(saved,'ivar');assert.ok(A.startResidentConversation(saved,'ivar'));assert.ok(!saved.dialogue.line.includes('Ny personlig'),'Old catches are not presented as recent records');assert.ok(A.chooseResidentReply(saved,'catch'));assert.ok(saved.dialogue.line.includes('Største fisken'));
saved.equipment.restaurantLevel=3;meet(saved,'astrid');assert.ok(A.startResidentConversation(saved,'astrid'));assert.equal(saved.dialogue.reaction.kind,'restaurantLevel');
const before=JSON.stringify({money:saved.money,xp:saved.xp,equipment:saved.equipment,inventory:saved.inventory});
for(let i=0;i<12;i++)assert.ok(A.chooseResidentReply(saved,i%2?'joke':'tips'));
assert.equal(JSON.stringify({money:saved.money,xp:saved.xp,equipment:saved.equipment,inventory:saved.inventory}),before,'Dialogue choices never award cash, XP or equipment');
delete saved.dialogue.choices;assert.ok(A.chooseResidentReply(saved,'joke'),'Conversations saved before dialogue choices can still be used');
saved.player.x=3000;assert.equal(A.chooseResidentReply(saved,'project'),false);saved.player.x=2430;saved.pendingCatch={};assert.equal(A.startResidentConversation(saved,'astrid'),false);
assert.ok(A.escapeStoryText('<button>"fish"</button>').includes('&lt;button&gt;'));
console.log('Player-selected topics, three voices, repeatable advice/jokes, deliberate project discovery, per-resident progress/record memory, recency, saves and guarded conversations passed');
