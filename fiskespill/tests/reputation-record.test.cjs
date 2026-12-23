const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
test('peak reputation persists through losses, saves and new careers; developer gains are excluded',()=>{
 const data=new Map(),ctx={window:{},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/gameState.js'),'utf8'),ctx);
 const App=ctx.window.FjordFritert,s=App.trackReputation({reputation:20,stats:{}});s.reputation=60;s.reputation=12;assert.equal(s.stats.bestReputation,60);assert.equal(JSON.parse(JSON.stringify(s)).reputation,12);
 const next=App.trackReputation({reputation:0,stats:{}});assert.equal(next.stats.bestReputation,60);next.devFreeUpgrades=true;next.reputation=100;next.devFreeUpgrades=false;assert.equal(next.stats.reputationDevUsed,true);assert.equal(data.get('fish-best-reputation'),'60');
});
