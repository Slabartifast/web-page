const test = require('node:test');
const assert = require('node:assert/strict');
require('./tower-defense-input.js');

function event(type, values = {}) {
  const value = new Event(type, {cancelable: true});
  for (const [key, item] of Object.entries(values)) Object.defineProperty(value, key, {value: item});
  return value;
}
function setup() {
  const calls = [], canvas = new EventTarget(), eventWindow = new EventTarget();
  canvas.width = 1120; canvas.height = 720;
  canvas.getBoundingClientRect = () => ({left: 10, top: 20, width: 560, height: 360});
  const ui = Object.fromEntries(['startWaveBtn','cancelBuildBtn','toggleSoundBtn','focusBossBtn','townScreenBtn']
    .map(key => [key, new EventTarget()]));
  const pointer = {}, keys = new Set();
  let state = {phase: 'build', camera: {x: 400, y: 600}, v33: {ui: {actionButtons: []}}, v88: {menuOpen: false}};
  const actions = {};
  for (const key of ['unlockAudio','setDifficulty','beginRunFromStartScreen','openWaveBriefing',
    'beginWaveFromBriefing','closeMenu','handleStartScreenClick','dismissRaidSummary',
    'handleTownPlacementClick','handleMenuSelection','openMenuForContext','startWave','toggleAudio','markDirty']) {
    actions[key] = (...args) => calls.push([key, ...args]);
  }
  actions.buildPhase = 'build';
  actions.setGamePhase = (state, phase) => { state.phase = phase; };
  actions.getMapSelectHandler = () => (...args) => calls.push(['mapselect', ...args]);
  actions.getHoveredMenuOption = () => null;
  const input = global.TowerDefenseInput.createInputRuntime({canvas, ui, getState: () => state,
    pointer, keys, width: 1120, height: 720, eventWindow,
    screenToWorld: (x,y) => ({x: x / 1.6 + state.camera.x, y: y / 1.6 + state.camera.y}), actions});
  return {input, canvas, ui, eventWindow, pointer, keys, calls, actions,
    get state() { return state; }, replaceState: value => { state = value; }};
}

test('input registry preserves registration order and removes listeners on disposal', () => {
  const {input, canvas} = setup(), result = [];
  const first = () => result.push('first'), second = () => result.push('second');
  const stop = input.listen(canvas, 'click', first, true);
  input.listen(canvas, 'click', second);
  canvas.dispatchEvent(event('click'));
  assert.deepEqual(result, ['first','second']);
  stop();
  canvas.dispatchEvent(event('click'));
  assert.deepEqual(result, ['first','second','second']);
  input.dispose();
  canvas.dispatchEvent(event('click'));
  assert.equal(result.length, 3);
  assert.equal(input.listenerCount, 0);
});

test('input registry unlisten matches capture mode and native handler identity', () => {
  const {input, canvas} = setup();
  let count = 0; const callback = () => count++;
  input.listen(canvas, 'click', callback, {capture: true});
  input.unlisten(canvas, 'click', callback, {capture: true});
  canvas.dispatchEvent(event('click'));
  assert.equal(count, 0);
  assert.equal(input.listenerCount, 0);
});

test('pointer mapping follows CSS scale, camera and world zoom', () => {
  const {input, pointer} = setup();
  input.updatePointerFromEvent({clientX: 290, clientY: 200});
  assert.deepEqual(pointer, {screenX: 560, screenY: 360, x: 750, y: 825, inside: true});
  input.updatePointerFromEvent({clientX: 9, clientY: 20});
  assert.equal(pointer.inside, false);
});

test('core movement keys, difficulty and briefing Escape retain phase semantics', () => {
  const h = setup(); h.input.installCore();
  h.eventWindow.dispatchEvent(event('keydown', {key: 'W'}));
  assert.equal(h.keys.has('w'), true);
  h.eventWindow.dispatchEvent(event('keyup', {key: 'W'}));
  assert.equal(h.keys.has('w'), false);
  h.state.phase = 'start';
  h.eventWindow.dispatchEvent(event('keydown', {key: '3'}));
  assert.ok(h.calls.some(call => call[0] === 'setDifficulty' && call[1] === 'hard'));
  h.state.phase = 'briefing'; h.state.briefingWave = {};
  h.eventWindow.dispatchEvent(event('keydown', {key: 'Escape'}));
  assert.equal(h.state.phase, 'build'); assert.equal(h.state.briefingWave, null);
  assert.equal(h.calls.at(-1)[0], 'closeMenu');
  h.input.dispose();
});

test('core routes phases and radial selections through current action callbacks', () => {
  const h = setup(), click = {clientX: 290, clientY: 200};
  for (const [phase, expected] of [['start','handleStartScreenClick'],['mapselect','mapselect'],
    ['summary','dismissRaidSummary'],['briefing','beginWaveFromBriefing'],
    ['townPlacement','handleTownPlacementClick'],['build','openMenuForContext']]) {
    h.state.phase = phase; h.input.handlePrimaryCanvasClick(click);
    assert.equal(h.calls.at(-1)[0], expected, phase);
  }
  const option = {key: 'torch'};
  h.actions.getHoveredMenuOption = () => option;
  h.input.handlePrimaryCanvasClick(click);
  assert.deepEqual(h.calls.at(-1), ['handleMenuSelection', option]);
  h.actions.handleMenuSelection = selected => h.calls.push(['replacement', selected]);
  h.input.handlePrimaryCanvasClick(click);
  assert.deepEqual(h.calls.at(-1), ['replacement', option]);
  h.state.phase = 'wave';
  assert.equal(h.input.handlePrimaryCanvasClick(click), false);
});

test('core buttons use replacement state after a new run and resolve latest actions', () => {
  const h = setup(); h.input.installCore();
  h.replaceState({phase: 'build', focusBoss: false});
  h.ui.focusBossBtn.dispatchEvent(event('click'));
  assert.equal(h.state.focusBoss, true);
  h.actions.startWave = () => h.calls.push(['newStartWave']);
  h.ui.startWaveBtn.dispatchEvent(event('click'));
  assert.deepEqual(h.calls.at(-1), ['newStartWave']);
  h.input.dispose();
});

test('context menu cancels briefing or radial menu and preserves unrelated right-clicks', () => {
  const h = setup(); h.state.phase = 'briefing'; h.state.briefingWave = {};
  const cancel = event('contextmenu'); h.input.contextmenu(cancel);
  assert.equal(cancel.defaultPrevented, true);
  assert.equal(h.state.phase, 'build'); assert.equal(h.state.briefingWave, null);
  const normal = event('contextmenu'); h.input.contextmenu(normal);
  assert.equal(normal.defaultPrevented, false);
});

test('preview debounce preserves exact 1100 ms boundary and forwards this/arguments', () => {
  const h = setup(); let now = 5000;
  const guard = h.input.createActionDebounce({now: () => now, markDirty: h.actions.markDirty});
  let begun = 0;
  const open = guard.wrapOpenWaveBriefing(() => { h.state.phase = 'briefing'; });
  const begin = guard.wrapBeginWaveFromBriefing(function (amount) { begun += amount; return this.marker; });
  open();
  now += 1099; assert.equal(begin.call({marker: 8}, 2), undefined); assert.equal(begun, 0);
  now += 1; assert.equal(begin.call({marker: 8}, 2), 8); assert.equal(begun, 2);
});

test('startWave debounce marks preview time and blocks the duplicate briefing transition', () => {
  const h = setup(); let now = 5000, started = 0;
  const guard = h.input.createActionDebounce({now: () => now, markDirty: h.actions.markDirty});
  const start = guard.wrapStartWave(() => { started++; h.state.phase = 'briefing'; });
  start(); assert.equal(started, 1);
  now += 1099; start(); assert.equal(started, 1);
  now += 1; start(); assert.equal(started, 2);
});

test('town debounce swallows duplicate opening clicks without reopening town actions', () => {
  const h = setup(); let now = 5000;
  const guard = h.input.createActionDebounce({now: () => now, markDirty: h.actions.markDirty});
  h.state.v33.ui.actionButtons = [{key:'town', rect:{x:0,y:0,w:100,h:100}}];
  const click = values => event('click', {target:h.canvas,clientX:20,clientY:30,...values});
  guard.click(click());
  h.state.townOpen = true;
  now += 1099; const duplicate = click(); guard.click(duplicate);
  assert.equal(duplicate.defaultPrevented, true);
  now += 1; const allowed = click(); guard.click(allowed);
  assert.equal(allowed.defaultPrevented, false);
});

function townSetup() {
  const h = setup(), calls = [], pointInRect = (x,y,r) => !!r && x >= r.x && y >= r.y && x <= r.x+r.w && y <= r.y+r.h;
  const rect = (x,y) => ({x,y,w:10,h:10});
  const layout = {panelX:0,panelY:0,panelW:200,panelH:200,close:rect(0,0),researchBtn:rect(20,0),
    jobRows:[{key:'wood',minus:rect(0,20),plus:rect(20,20)}],hireButtons:[{key:'guard',rect:rect(0,40)}],
    upgradeButtons:[{key:'archers',rect:rect(0,60)}]};
  const d = {getTownLayout: () => layout, pointInRect, idleVillagers: () => 1,
    logMessage: (...args) => calls.push(['log',...args]), markDirty: () => calls.push(['dirty']),
    adjustJob: (...args) => calls.push(['job',...args]), hireSupport: key => calls.push(['hire',key]),
    attemptVillageUpgrade: key => calls.push(['upgrade',key]), getSupportApi: () => ({hasSupportBuilding: () => false}),
    showTownNotice: (...args) => calls.push(['notice',...args]), applyResearch: key => calls.push(['research',key]),
    requestTown: () => calls.push(['town']), requestWavePreview: force => calls.push(['preview',force]),
    getLastSyntheticTap: () => null, ensureState: () => {}, now: () => 5000,
    getActionButtons: () => [], isTownOpenSuppressed: () => false,
    beginWaveFromBriefing: () => calls.push(['begin']), dismissRaidSummary: () => calls.push(['summary']),
    resetGame: () => calls.push(['restart']), minimapLayout: () => ({x:900,y:0,w:100,h:100,toggle:rect(900,0)})};
  return {h,calls,d,controller:h.input.createTownInteractionController(d),rect};
}

test('town routing keeps job/hiring actions and archery-range prerequisite', () => {
  const {h,calls,controller} = townSetup(); h.state.townOpen = true;
  controller.handleTownClick(21,21); assert.deepEqual(calls.at(-1), ['job','wood',1]);
  controller.handleTownClick(1,41); assert.deepEqual(calls.at(-1), ['hire','guard']);
  controller.handleTownClick(1,61);
  assert.ok(calls.some(call => call[0] === 'notice' && call[1] === 'requires archery range'));
  assert.ok(!calls.some(call => call[0] === 'upgrade'));
  controller.handleTownClick(201,201); assert.equal(h.state.townOpen, false);
});

test('research and idle prompt route close, purchase and forced preview separately', () => {
  const {h,calls,controller,rect} = townSetup();
  h.state.v33ResearchOpen = true; h.state.v33.ui.researchButtons = [{key:'cartography',...rect(0,0)}];
  assert.equal(controller.handleResearchClick(1,1), true);
  assert.ok(!calls.some(call => call[0] === 'research'),'trailing click must not repeat the canonical pointer purchase');
  h.state.v33ResearchOpen = false; assert.equal(controller.handleResearchClick(1,1), false);
  h.state.v33IdlePrompt = true; h.state.nextWave = 7;
  h.state.v33.ui.idleButtons = {back:rect(0,0),cont:rect(20,0)};
  controller.handleIdlePromptClick(21,1);
  assert.equal(h.state.v33IdleConfirmedWave,7); assert.equal(h.state.v33IdlePrompt,false);
  assert.deepEqual(calls.at(-1),['preview',true]);
});

test('town keyboard handles idle/research Escape before build-space preview', () => {
  const {h,calls,controller} = townSetup();
  h.state.v33IdlePrompt = true; const escape = event('keydown',{key:'Escape'});
  controller.keydown(escape); assert.equal(escape.defaultPrevented,true);
  assert.deepEqual(calls.at(-1),['town']);
  h.state.v33ResearchOpen = true; controller.keydown(event('keydown',{key:'t'}));
  assert.equal(h.state.v33ResearchOpen,false);
  controller.keydown(event('keydown',{key:' '})); assert.deepEqual(calls.at(-1),['preview',false]);
});

test('synthetic duplicate suppression applies only to nearby trusted action/town taps', () => {
  const {h,calls,d,controller,rect} = townSetup();
  d.getLastSyntheticTap = () => ({x:290,y:200,t:4900});
  d.getActionButtons = () => [{key:'preview',rect:{x:550,y:350,w:20,h:20}}];
  h.state.v33.ui.actionButtons=d.getActionButtons();
  const duplicate = event('click',{target:h.canvas,clientX:290,clientY:200,isTrusted:true});
  controller.click(duplicate); assert.equal(duplicate.defaultPrevented,true);
  assert.ok(!calls.some(call=>call[0]==='preview'));
  const synthetic = event('click',{target:h.canvas,clientX:290,clientY:200,isTrusted:false,__mvSyntheticTapV62:true});
  controller.click(synthetic); assert.deepEqual(calls.at(-1),['preview',false]);
});

test('synthetic tap suppression preserves the original 32px and 900ms boundaries and cached buttons', () => {
  for(const [distance,elapsed,blocked] of [[31,899,true],[32,899,false],[31,900,false]]){
    const {h,calls,d,controller}=townSetup();
    d.getLastSyntheticTap=()=>({x:290-distance,y:200,t:5000-elapsed});
    h.state.v33.ui.actionButtons=[{key:'preview',rect:{x:550,y:350,w:20,h:20}}];
    d.getActionButtons=()=>h.state.v33.ui.actionButtons;
    const click=event('click',{target:h.canvas,clientX:290,clientY:200,isTrusted:true});
    controller.click(click);
    assert.equal(calls.some(call=>call[0]==='preview'),!blocked,`distance=${distance}, elapsed=${elapsed}`);
  }
  const {h,d,controller}=townSetup();
  d.getLastSyntheticTap=()=>({x:290,y:200,t:4900});
  h.state.v33.ui.actionButtons=[{key:'preview',rect:{x:550,y:350,w:20,h:20}}];
  d.getActionButtons=()=>{throw Error('Duplicate suppression must use already registered buttons');};
  const click=event('click',{target:h.canvas,clientX:290,clientY:200,isTrusted:true});
  controller.click(click);assert.equal(click.defaultPrevented,true);
});

test('game menu captures its actions and blocks world clicks until dismissed', () => {
  const h = setup(), calls = [], rect = {x:0,y:0,w:30,h:30};
  const controller = h.input.createGameMenuController({isGameScreen:()=>true,ensureState:()=>{},
    pointInRect:(x,y,r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h,menuButton:rect,
    toggleMenu:()=>{h.state.v88.menuOpen=!h.state.v88.menuOpen;},
    getLayout:()=>({x:0,y:30,w:100,h:200,buttons:[{key:'save',rect:{x:0,y:40,w:30,h:30}}]}),
    handleAction:key=>calls.push(key),setMenuOpen:open=>{h.state.v88.menuOpen=open;},consumeEvent:()=>{}});
  assert.equal(controller.handleClick(1,1),true); assert.equal(h.state.v88.menuOpen,true);
  controller.handleClick(1,41); assert.deepEqual(calls,['save']);
  assert.equal(controller.handleClick(99,99),true); assert.equal(h.state.v88.menuOpen,true);
  controller.handleClick(500,500); assert.equal(h.state.v88.menuOpen,false);
  let world = 0; controller.wrapPrimary(()=>world++)({clientX:290,clientY:200});
  assert.equal(world,1);
});

test('clicks resolve later viewport pointer adapters while native mousemove keeps its installed handler', () => {
  const h=setup();let adapted=0;
  h.input.installCore();
  h.actions.updatePointerFromEvent=event=>{adapted++;h.input.updatePointerFromEvent(event);h.pointer.x+=40;};
  h.canvas.dispatchEvent(event('mousemove',{clientX:290,clientY:200}));assert.equal(adapted,0);
  h.input.handlePrimaryCanvasClick({clientX:290,clientY:200});
  assert.equal(adapted,1);assert.equal(h.calls.at(-1)[0],'openMenuForContext');
  assert.equal(h.calls.at(-1)[1],h.pointer.x);
});
