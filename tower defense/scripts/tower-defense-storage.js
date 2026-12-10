(function attachStorage(global) {
  'use strict';

  const KEYS = Object.freeze({
    bestScores: 'mountedVillageDefenseHighScoreV5',
    survivalScores: 'mountedVillageDefenseSurvivalHighScoresV41',
    achievements: 'mountedVillageDefenseAchievementsV70',
    progress: 'mountedVillageDefenseProgressV88',
    zoom: 'towerDefenseWorldZoom'
  });

  // Resolve storage lazily: file URLs, private browsing and denied access can all
  // throw on the localStorage property itself, before getItem is called.
  function createStorage({getStorage = () => global.localStorage} = {}) {
    const getItem = key => getStorage().getItem(key);
    const setItem = (key, value) => getStorage().setItem(key, value);
    const removeItem = key => getStorage().removeItem(key);
    function readRaw(key, fallback = null) {
      try { const value = getItem(key); return value === null ? fallback : value; }
      catch { return fallback; }
    }
    function readJSON(key, fallback = null) {
      try { const value = getItem(key); return value ? JSON.parse(value) : fallback; }
      catch { return fallback; }
    }
    function writeRaw(key, value) {
      try { setItem(key, value); return true; } catch { return false; }
    }
    function writeJSON(key, value) {
      try { setItem(key, JSON.stringify(value)); return true; } catch { return false; }
    }
    function remove(key) {
      try { removeItem(key); return true; } catch { return false; }
    }
    // The raw-compatible methods preserve callers whose existing catch branch
    // deliberately returns a different value when a read or write fails.
    return Object.freeze({getItem, setItem, removeItem, readRaw, readJSON, writeRaw, writeJSON, remove});
  }

  function createProgression({
    storage, getState, ensureState, markDirty, now = () => Date.now(),
    keys = KEYS
  }) {
    function load() {
      const parsed = storage.readJSON(keys.progress);
      return parsed && typeof parsed === 'object' ? parsed : null;
    }
    function serialize() {
      ensureState();
      const state = getState();
      return {
        version: 1,
        savedAt: now(),
        research: {...(state.research || {})},
        researchLevels: {...((state.v65 && state.v65.researchLevels) || {})},
        difficultyRecords: {...(state.v88.records || {})},
        highScores: storage.readRaw(keys.bestScores, '') || '',
        survivalHighScores: storage.readRaw(keys.survivalScores, '') || '',
        achievements: storage.readRaw(keys.achievements, '') || ''
      };
    }
    function updateDifficultyRecord() {
      if (!getState()) return;
      ensureState();
      const state = getState(), key = state.difficultyKey || 'normal';
      const record = state.v88.records[key] || {bestWave: 0, bestScore: 0};
      const activeWave = state.activeWave && state.activeWave.waveNumber ? state.activeWave.waveNumber : 0;
      const wave = Math.max(record.bestWave || 0, state.highestWaveReached || 0, activeWave, state.nextWave || 0);
      const score = Math.max(record.bestScore || 0, state.score ? (state.score.best || state.score.final || 0) : 0);
      state.v88.records[key] = {bestWave: wave, bestScore: Math.round(score), updatedAt: now()};
    }
    function save(status = 'Browser progression saved.') {
      ensureState();
      updateDifficultyRecord();
      const state = getState();
      try {
        storage.setItem(keys.progress, JSON.stringify(serialize()));
        state.v88.progressStatus = status;
      } catch {
        state.v88.progressStatus = 'Could not save progression.';
      }
      markDirty();
    }
    function apply(progress = load(), status = 'Browser progression loaded.') {
      ensureState();
      const state = getState();
      if (!progress) {
        state.v88.progressStatus = 'No saved progression found.';
        markDirty();
        return false;
      }
      if (!state.research) state.research = {};
      Object.assign(state.research, progress.research || {});
      if (!state.v65) state.v65 = {};
      if (!state.v65.researchLevels) state.v65.researchLevels = {};
      Object.assign(state.v65.researchLevels, progress.researchLevels || {});
      state.v88.records = {...(progress.difficultyRecords || {})};
      try {
        if (progress.highScores) storage.setItem(keys.bestScores, progress.highScores);
        if (progress.survivalHighScores) storage.setItem(keys.survivalScores, progress.survivalHighScores);
        if (progress.achievements) storage.setItem(keys.achievements, progress.achievements);
      } catch {}
      state.v88.progressStatus = status;
      markDirty();
      return true;
    }
    function clear() {
      ensureState();
      storage.remove(keys.progress);
      const state = getState();
      state.v88.records = {};
      state.v88.progressStatus = 'Browser progression cleared.';
      state.v88.confirmClearUntil = 0;
      markDirty();
    }
    function signature() {
      const state = getState(), levels = (state.v65 && state.v65.researchLevels) || {};
      return JSON.stringify({r: state.research || {}, l: levels, d: state.difficultyKey || 'normal'});
    }
    return Object.freeze({load, serialize, updateDifficultyRecord, save, apply, clear, signature});
  }

  global.TowerDefenseStorage = Object.freeze({KEYS, createStorage, createProgression});
})(typeof window !== 'undefined' ? window : globalThis);
