import test from 'node:test';import assert from 'node:assert/strict';
import snapshot from './mission-positions.mjs';import {missions} from './mission-data.mjs';import {journeyEnd} from './navigation.mjs';import {AU} from './data.mjs';
test('probe snapshot preserves units, timestamp and original Horizons query',()=>{
 assert.equal(snapshot.positions.length,3);assert.equal(snapshot.epoch,'2026-12-09 00:00 TDB');
 for(const p of snapshot.positions){assert.ok(Math.abs(Math.hypot(...p.xyz)-p.au)<1e-10);assert.match(p.source,/horizons.api/);assert.ok(missions.some(m=>m.id===p.id));}
 const one=snapshot.positions.find(p=>p.id==='voyager1'),two=snapshot.positions.find(p=>p.id==='voyager2');assert.ok(one.au>two.au&&two.au>100);assert.ok(one.au*AU>journeyEnd);assert.ok(journeyEnd/AU<70);
});
test('mission selection has no empty or duplicate entries and includes all requested categories',()=>{
 assert.equal(missions.length,new Set(missions.map(m=>m.id)).size);
 for(const m of missions){for(const field of ['name','status','where','goal','story','source'])assert.ok(m[field]?.length);assert.ok(m.milestones.length>=3);}
 for(const group of ['Sonder','Teleskoper','Bemannet'])assert.ok(missions.filter(m=>m.group===group).length>1);
});

test('Earth distances use geocentric vectors, with provenance matching the solar snapshot',()=>{
 for(const p of snapshot.positions){assert.ok(Math.abs(Math.hypot(...p.earthXyz)-p.earthAu)<1e-10);const query=new URL(p.earthSource).searchParams;assert.equal(query.get('CENTER'),"'500@399'");assert.equal(query.get('START_TIME'),"'2026-12-09'");assert.ok(Math.abs(p.earthAu-p.au)<1.02);}
 const v=snapshot.positions.find(p=>p.id==='voyager1');assert.ok(v.earthAu>173&&v.earthAu<174);
});
