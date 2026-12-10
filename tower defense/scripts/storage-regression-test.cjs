const {test} = require('node:test');
const assert = require('node:assert/strict');
require('./tower-defense-storage.js');
const {KEYS, createStorage, createProgression} = globalThis.TowerDefenseStorage;

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: key => { values.delete(key); }
  };
}
function harness(raw = memoryStorage(), initialState) {
  let state = initialState || {research: {old: true}, v65: {researchLevels: {old: 2}}, v88: {records: {}}, difficultyKey: 'hard', nextWave: 3};
  let dirty = 0;
  const storage = createStorage({getStorage: () => raw});
  const progression = createProgression({storage, getState: () => state,
    ensureState: () => { if (!state.v88) state.v88 = {}; if (!state.v88.records) state.v88.records = {}; },
    markDirty: () => { dirty++; }, now: () => 123456});
  return {storage, progression, raw, get state() {return state;}, set state(value) {state = value;}, get dirty() {return dirty;}};
}

test('published storage keys remain backward compatible', () => {
  assert.deepEqual(KEYS, {bestScores: 'mountedVillageDefenseHighScoreV5', survivalScores: 'mountedVillageDefenseSurvivalHighScoresV41',
    achievements: 'mountedVillageDefenseAchievementsV70', progress: 'mountedVillageDefenseProgressV88', zoom: 'towerDefenseWorldZoom'});
});
test('missing, malformed and denied storage reads have explicit fallbacks', () => {
  const raw = memoryStorage({bad: '{', empty: '', good: '{"level":3}'}), h = harness(raw);
  assert.deepEqual(h.storage.readJSON('good'), {level: 3});
  assert.equal(h.storage.readJSON('bad', 'fallback'), 'fallback');
  assert.equal(h.storage.readRaw('missing', 'fallback'), 'fallback');
  assert.equal(h.storage.readRaw('empty', 'fallback'), '');
  assert.equal(h.storage.readJSON('empty', 'fallback'), 'fallback');
  let attempts = 0;
  const denied = createStorage({getStorage: () => { attempts++; throw Error('denied'); }});
  assert.equal(attempts, 0, 'storage access must be lazy');
  assert.equal(denied.readRaw('any', 'fallback'), 'fallback');
  assert.deepEqual(denied.readJSON('any', {}), {});
  assert.equal(denied.writeRaw('any', 'value'), false);
  assert.equal(denied.remove('any'), false);
  assert.throws(() => denied.getItem('any'), /denied/, 'legacy catch behavior must remain available');
});
test('JSON writes preserve formats and safely reject circular values or quota failures', () => {
  const h = harness();
  assert.equal(h.storage.writeJSON('json', {a: [1, 2]}), true);
  assert.equal(h.raw.values.get('json'), '{"a":[1,2]}');
  const circular = {}; circular.self = circular;
  assert.equal(h.storage.writeJSON('circular', circular), false);
  assert.equal(h.raw.values.has('circular'), false);
  const denied = harness({...memoryStorage(), setItem() {throw Error('quota');}});
  assert.equal(denied.storage.writeJSON('json', {}), false);
  assert.throws(() => denied.storage.setItem('json', '{}'), /quota/);
});
test('existing progression payload and opaque achievement/score blobs round trip unchanged', () => {
  const raw = memoryStorage({[KEYS.bestScores]: '{"normal":42}', [KEYS.survivalScores]: '[{"name":"OLD","wave":4}]',
    [KEYS.achievements]: '{"version":1,"unlocked":{"first":5}}'}), h = harness(raw);
  h.state.activeWave = {waveNumber: 5}; h.state.highestWaveReached = 4; h.state.score = {best: 32.6, final: 20};
  h.progression.save('Saved from menu');
  assert.equal(h.state.v88.progressStatus, 'Saved from menu');
  const saved = h.progression.load();
  assert.deepEqual(saved, {version: 1, savedAt: 123456, research: {old: true}, researchLevels: {old: 2},
    difficultyRecords: {hard: {bestWave: 5, bestScore: 33, updatedAt: 123456}}, highScores: '{"normal":42}',
    survivalHighScores: '[{"name":"OLD","wave":4}]', achievements: '{"version":1,"unlocked":{"first":5}}'});
  h.state = {research: {new: true}, v65: {researchLevels: {new: 1}}, v88: {records: {normal: {bestWave: 9}}}};
  assert.equal(h.progression.apply(undefined, 'Loaded from menu'), true);
  assert.deepEqual(h.state.research, {new: true, old: true});
  assert.deepEqual(h.state.v65.researchLevels, {new: 1, old: 2});
  assert.deepEqual(h.state.v88.records, saved.difficultyRecords);
  assert.equal(h.state.v88.progressStatus, 'Loaded from menu');
  assert.equal(h.dirty, 2);
});
test('serialization snapshots are independent of later research and record map mutation', () => {
  const h = harness(), saved = h.progression.serialize();
  h.state.research.old = false; h.state.v65.researchLevels.old = 4; h.state.v88.records.extra = {};
  assert.deepEqual(saved.research, {old: true});
  assert.deepEqual(saved.researchLevels, {old: 2});
  assert.deepEqual(saved.difficultyRecords, {});
});
test('records never decrease and preserve original best/final score precedence', () => {
  const h = harness();
  h.state.v88.records.hard = {bestWave: 8, bestScore: 50};
  h.state.score = {best: 40, final: 99};
  h.progression.updateDifficultyRecord();
  assert.deepEqual(h.state.v88.records.hard, {bestWave: 8, bestScore: 50, updatedAt: 123456});
  h.state.score.best = 0;
  h.progression.updateDifficultyRecord();
  assert.equal(h.state.v88.records.hard.bestScore, 99);
});
test('missing or corrupt progression reports missing and does not modify research', () => {
  const h = harness(memoryStorage({[KEYS.progress]: '{'}));
  assert.equal(h.progression.load(), null);
  assert.equal(h.progression.apply(), false);
  assert.equal(h.state.v88.progressStatus, 'No saved progression found.');
  assert.deepEqual(h.state.research, {old: true});
  assert.equal(h.dirty, 1);
});
test('failed persistence keeps gameplay usable and reports the existing save failure', () => {
  const raw = {...memoryStorage(), setItem() {throw Error('quota');}}, h = harness(raw);
  h.progression.save();
  assert.equal(h.state.v88.progressStatus, 'Could not save progression.');
  assert.equal(h.state.v88.records.hard.bestWave, 3);
  assert.equal(h.dirty, 1);
  assert.equal(h.progression.apply({research: {new: true}, highScores: 'raw'}), true);
  assert.equal(h.state.research.new, true);
  assert.equal(h.state.v88.progressStatus, 'Browser progression loaded.');
});
test('legacy blob restoration retains sequential failure behavior and does not submit scores', () => {
  const writes = [], raw = {...memoryStorage(), setItem(key) {writes.push(key); throw Error('quota');}}, h = harness(raw);
  h.progression.apply({highScores: '{}', survivalHighScores: '[]', achievements: '{}'});
  assert.deepEqual(writes, [KEYS.bestScores]);
  assert.equal(h.state.v88.progressStatus, 'Browser progression loaded.');
});
test('clear removes only progression, retaining research, achievements, records and zoom outside that snapshot', () => {
  const raw = memoryStorage({[KEYS.progress]: '{}', [KEYS.achievements]: '{}', [KEYS.bestScores]: '{"normal":7}', [KEYS.zoom]: '0.7'}), h = harness(raw);
  h.state.v88.records = {hard: {bestWave: 5}}; h.state.v88.confirmClearUntil = 3;
  h.progression.clear();
  assert.equal(raw.values.has(KEYS.progress), false);
  assert.equal(raw.values.get(KEYS.achievements), '{}');
  assert.equal(raw.values.get(KEYS.bestScores), '{"normal":7}');
  assert.equal(raw.values.get(KEYS.zoom), '0.7');
  assert.deepEqual(h.state.research, {old: true});
  assert.deepEqual(h.state.v65.researchLevels, {old: 2});
  assert.deepEqual(h.state.v88.records, {});
  assert.equal(h.state.v88.confirmClearUntil, 0);
  assert.equal(h.state.v88.progressStatus, 'Browser progression cleared.');
});
test('autosave signature uses only original research, levels and difficulty fields', () => {
  const h = harness(), before = h.progression.signature();
  h.state.wood = 100; h.state.v88.menuOpen = true;
  assert.equal(h.progression.signature(), before);
  h.state.research.next = true;
  assert.notEqual(h.progression.signature(), before);
  assert.equal(h.progression.signature(), JSON.stringify({r: {old: true, next: true}, l: {old: 2}, d: 'hard'}));
});
