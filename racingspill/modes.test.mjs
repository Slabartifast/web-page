import test from 'node:test';import assert from 'node:assert/strict';
import {createRace,stepRace,STEP,standings} from './simulation.mjs';import {defaultSettings,sanitizeSettings} from './config.mjs';import {createCup,scoreCup,cupOrder,timeScore,scoreTime,randomGenerator} from './modes.mjs';
test('cup plays every course once, retains seeded cars and scores each round once',()=>{
 const settings={...defaultSettings(),mode:'cup',track:'eight'},cup=createCup(settings,123);
 assert.deepEqual(cup.tracks,['eight','twist','circle']);
 const a=createRace({...settings,track:cup.tracks[0]},{random:randomGenerator(cup.seed)}),b=createRace({...settings,track:cup.tracks[1]},{random:randomGenerator(cup.seed)});
 assert.deepEqual(a.cars.map(c=>c.stats),b.cars.map(c=>c.stats));scoreCup(cup,a.cars);scoreCup(cup,a.cars);assert.equal(cup.totals[0],10);cup.round++;scoreCup(cup,[...a.cars].reverse());assert.equal(cup.results.length,2);assert.ok(cupOrder(cup)[0].points>=cupOrder(cup).at(-1).points);
});
test('time trial is solo and lap scores preserve millisecond precision and ordering',()=>{
 const r=createRace({...defaultSettings(),mode:'time',players:2});assert.equal(r.cars.length,1);assert.equal(r.cars[0].player,0);
 assert.ok(timeScore(20)>timeScore(25));assert.equal(scoreTime(timeScore(20.123)),20.123);assert.equal(timeScore(undefined),null);assert.equal(timeScore(1),null);
 assert.equal(sanitizeSettings({mode:'time',players:2}).players,1);
});
test('elimination removes one last-place car each leader lap and ends with a survivor',()=>{
 const r=createRace({...defaultSettings(),mode:'elimination',count:3},{allCPU:true,random:randomGenerator(5)});
 let knocked=0;for(let i=0;i<120*180&&r.phase!=='finished';i++){stepRace(r,[],STEP);for(const e of r.events)if(e.type==='eliminated')knocked++;}
 assert.equal(r.phase,'finished');assert.equal(knocked,2);assert.equal(r.cars.filter(c=>!c.eliminated).length,1);assert.ok(standings(r)[0].finished);assert.ok(standings(r).at(-1).eliminated);
});
test('solo trial completes with a best lap',()=>{
 const r=createRace({...defaultSettings(),mode:'time',laps:3},{allCPU:true,random:randomGenerator(7)});
 for(let i=0;i<120*120&&r.phase!=='finished';i++)stepRace(r,[],STEP);
 assert.equal(r.phase,'finished');assert.ok(r.cars[0].bestLap>5);assert.ok(r.cars[0].bestLap<r.time);
});
