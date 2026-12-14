'use strict';
OF.pilot = (() => {
  const U = UI,
    { $, btn, ph, stat, esc, km, num, clock, icon } = U,
    A = OF.agency,
    F = OF.flight,
    O = OF.orbits,
    B = OF.bodies;
  const game = () => U.state.a,
    ship = () => game().active,
    actions = U.state.actions;
  let map = false,
    paused = false,
    warp = 1,
    view,
    target,
    projection,
    pred,
    plan,
    dirty = true,
    lastPath = 0,
    lastHud = 0,
    carry = 0,
    fx = null;
  let lastTime = 0,
    lastSave = 0,
    notice = '',
    zoom = 1,
    lastStatus = '',
    hiddenByHost = false;
  const held = new Set(),
    rates = [1, 5, 10, 50, 100, 1000, 10000];
  function reset() {
    held.clear();
    map = false;
    paused = false;
    warp = 1;
    carry = 0;
    dirty = true;
    pred = plan = projection = fx = null;
    zoom = 1;
    notice = '';
    const s = ship();
    lastStatus = s?.status || '';
    target = s?.body === 'Luna' ? 'Terra' : 'Luna';
    view = { span: s ? B[s.body].radius * 3 : 1.8e6, panX: 0, panY: 0 };
  }
  function refresh() {
    dirty = true;
    lastHud = 0;
  }
  function note(msg) {
    notice = msg;
    U.toast(msg);
    lastHud = 0;
  }
  function operable() {
    const s = ship();
    return s && s.status !== 'lost' && F.control(s);
  }
  function cap() {
    const s = ship(),
      v = O.telemetry(s),
      body = B[s.body];
    return s.status !== 'flight' || v.alt < 3000
      ? 5
      : F.powered(s) || v.alt < body.atmosphere
        ? 10
        : 10000;
  }
  function setWarp(n) {
    const max = cap();
    warp = Math.min(max, n);
    if (n > max) note('Warp limited to ' + max + '× in these flight conditions.');
    if ($('warp')) $('warp').value = warp;
    lastHud = 0;
  }
  function tip() {
    const s = ship(),
      v = O.telemetry(s),
      o = O.elements(s);
    if (s.status === 'lost') return s.failure || 'Contact lost.';
    if (s.status === 'landed')
      return s.body === 'Terra'
        ? 'Touchdown confirmed. Recover the vehicle to bank science and reclaim parts.'
        : 'Surface contact. Run experiments or ignite for departure.';
    if (s.status === 'pad')
      return 'Run a surface experiment, then press Space or Ignite stage to lift off.';
    if (!F.control(s)) return 'Probe charge depleted. Sunlit panels restore control.';
    if (s.events.chuteDamaged)
      return 'Parachute lost to engine exhaust or excessive air load. Use a powered landing or revert this flight.';
    const pressure = 0.5 * F.rho(s.body, v.alt) * v.speed ** 2;
    if (pressure > 80000)
      return (
        'High aerodynamic load · ' +
        Math.round(pressure / 1000) +
        ' kPa. Throttle back while climbing through dense air.'
      );
    if (s.heat > 850) return 'Heat rising. Reduce speed or raise your entry periapsis.';
    if (
      s.body === 'Terra' &&
      v.vr < 0 &&
      v.alt < 100000 &&
      s.stages.length > 1 &&
      F.has(s, 'crew') &&
      F.has(s, 'chute')
    )
      return 'Prepare for re-entry. Separate spent propulsion at the decoupler before deploying the capsule parachute. Check that the capsule keeps its shield and chute.';
    if (s.body === 'Terra' && v.vr < 0 && v.alt < 5000 && v.speed < 280 && !s.chute && F.has(s, 'chute'))
      return 'Recovery window open. Deploy your parachute now.';
    if (s.body === 'Luna' && o.energy >= 0)
      return 'Luna encounter. Burn retrograde near periapsis to capture.';
    if (s.node) return 'Node in ' + clock(s.node.time - s.t) + '. Align with the amber burn vector.';
    if (s.body === 'Terra' && v.alt > B.Terra.atmosphere && o.pe < B.Terra.atmosphere)
      return 'Space reached. Burn horizontally near apoapsis to raise your periapsis.';
    if (o.pe > B[s.body].atmosphere && o.energy < 0)
      return 'Orbit established. Switch to the map and click the cyan path to plan a burn.';
    if (s.chute) return 'Canopy open. Keep monitoring your descent.';
    return 'Record science in new environments. Use A / D to pitch and M to view your trajectory.';
  }
  function nodePanel() {
    const n = ship().node;
    if (!n)
      return '<div class="missionHint">Click a point on the cyan trajectory to create a manoeuvre node.</div>';
    const s = ship();
    return (
      '<div class="flightPanel"><h3>Manoeuvre node</h3><div class="planfields">' +
      [
        ['pro', 'Prograde (m/s)', n.pro],
        ['rad', 'Radial out (m/s)', n.rad],
        ['delay', 'Burn in (s)', Math.round(n.time - s.t)],
      ]
        .map(
          ([key, label, v]) =>
            '<label class="field">' +
            label +
            '<input type="number" id="n-' +
            key +
            '" step="' +
            (key === 'delay' ? 10 : 1) +
            '" value="' +
            v +
            '"></label>',
        )
        .join('') +
      '</div><div id="nodeRead" class="smallnote"></div><div class="btnrow">' +
      btn('Warp to burn', 'warpNode') +
      btn('Align to node', 'aimNode', '', '', !A.unlocked(game(), 'orbital')) +
      btn(s.auto ? 'Disarm burn' : 'Arm auto burn', 'auto', '', '', !A.unlocked(game(), 'auto')) +
      btn('Delete', 'deleteNode') +
      '</div></div>'
    );
  }
  function render() {
    const s = ship(),
      a = game();
    if (!s) return;
    const help = A.unlocked(a, 'guidance'),
      adv = A.unlocked(a, 'orbital');
    s.guidance = help;
    if (!help) s.assist = 'Manual';
    const assists = [
      'Manual',
      ...(help ? ['Hold', 'Prograde', 'Retrograde', 'Radial out', 'Radial in'] : []),
      ...(help && adv ? ['Node'] : []),
    ];
    $('main').innerHTML =
      U.header(
        'Flight operations',
        s.name,
        btn(icon(map ? 'flight' : 'map') + (map ? 'Spacecraft view' : 'Orbital map'), 'map') +
          btn('Mission menu', 'missionMenu'),
      ) +
      '<div class="flightGrid"><section class="panel"><div class="workhead"><div class="panelTitle">' +
      icon(map ? 'map' : 'flight') +
      (map ? 'Orbital map' : 'Spacecraft view') +
      '</div><span class="tag" id="flightState"></span></div>' +
      '<div class="canvaswrap"><canvas id="flightCanvas" class="flightCanvas" aria-label="' +
      (map ? 'Interactive orbital map. Click a trajectory to plan a burn.' : 'Spacecraft in flight') +
      '"></canvas><span class="canvasOverlay" id="camLabel"></span><div class="canvasZoom">' +
      btn('−', 'fzoom', '-1') +
      btn('+', 'fzoom', '1') +
      btn('Fit', 'fit') +
      '</div></div>' +
      '<div class="telemetry" id="telemetry"></div><div class="controlshelf">' +
      btn(paused ? 'Resume' : 'Pause', 'pause') +
      '<label class="compact">Warp <select id="warp" aria-label="Time acceleration">' +
      rates
        .map(
          (n) =>
            '<option value="' + n + '" ' + (n === warp ? 'selected' : '') + '>' + num(n) + '×</option>',
        )
        .join('') +
      '</select></label>' +
      (map
        ? '<label class="compact">Target <select id="target">' +
          Object.keys(B)
            .filter((k) => k !== s.body)
            .map((k) => '<option ' + (k === target ? 'selected' : '') + '>' + k + '</option>')
            .join('') +
          '</select></label>' +
          btn('Fit target', 'fitTarget') +
          btn('Add node', 'newNode', '', '', s.status !== 'flight')
        : '') +
      '</div>' +
      (map ? nodePanel() : '') +
      '<div class="missionHint" id="flightTip"></div></section>' +
      '<aside class="rail"><section class="panel">' +
      ph('Flight controls', 'settings') +
      '<div class="flightPanel"><div class="orient"><canvas id="navball" aria-label="Attitude indicator"></canvas><div><label class="sideLabel" for="assist">Attitude hold</label><select id="assist">' +
      assists
        .map((k) => '<option ' + (k === s.assist ? 'selected' : '') + '>' + k + '</option>')
        .join('') +
      '</select><div class="compact" id="pitch"></div></div></div>' +
      '<div class="btnrow">' +
      btn('↶ Pitch left', 'pitch', '-1') +
      btn('Pitch right ↷', 'pitch', '1') +
      '</div><div class="stat"><label for="throttle">Throttle</label><b id="throttlePct"></b></div><input type="range" id="throttle" min="0" max="100" value="' +
      Math.round(s.throttle * 100) +
      '"><div class="btnrow">' +
      btn('Cut · X', 'throttle', '0') +
      btn('Full · Z', 'throttle', '1') +
      '</div><div class="btnrow">' +
      btn(s.lit ? 'Next stage' : 'Ignite stage', 'stage', '', 'primary') +
      btn(s.lock ? 'Unlock staging' : 'Lock staging', 'lock') +
      '</div><div class="btnrow">' +
      btn('Deploy chute', 'chute') +
      btn('Experiments', 'experiments') +
      '</div></div></section>' +
      '<section class="panel">' +
      ph('Flight telemetry', 'stats') +
      '<div class="statBlock" id="resources"></div></section><section class="panel">' +
      ph('Mission journal', 'contracts') +
      '<div class="flightPanel" id="missionJournal"></div></section></aside></div>';
    $('warp').onchange = (e) => setWarp(Number(e.target.value));
    $('throttle').oninput = (e) => throttle(Number(e.target.value) / 100);
    $('assist').onchange = (e) => {
      if (!operable() || !help) return;
      s.assist = e.target.value;
      s.hold = s.angle;
    };
    $('assist').disabled = !help;
    $('assist').title = help
      ? 'Researched attitude assistance'
      : 'Research Flight systems to unlock attitude hold. A / D steer manually.';
    if (map) {
      $('target').onchange = (e) => {
        target = e.target.value;
        refresh();
      };
      for (const key of ['pro', 'rad', 'delay'])
        if ($('n-' + key))
          $('n-' + key).oninput = (e) => {
            if (e.target.value === '' || !Number.isFinite(e.target.valueAsNumber)) return;
            const v = e.target.valueAsNumber;
            if (key === 'delay')
              s.node.time = s.t + Math.max(1, Math.min(OF.planner.interval(s, target) * 2, v));
            else s.node[key] = Math.min(50000, Math.max(-50000, v));
            s.auto = false;
            refresh();
          };
      bindMap();
    }
    hud();
    paint();
  }
  function hud() {
    const s = ship();
    if (!$('flightState') || !s) return;
    const v = O.telemetry(s),
      o = O.elements(s),
      perf = F.stats(s);
    $('flightState').textContent =
      (paused ? 'Paused' : s.status === 'pad' ? 'On launch pad' : s.status) + ' · ' + s.body;
    $('camLabel').textContent =
      'MET ' + clock(s.t - s.start) + '  /  ' + (map ? 'Orbit plot' : 'Tracking camera');
    const values = [
      ['Altitude', km(v.alt)],
      ['Vertical speed', num(v.vr) + ' m/s'],
      ['Horizontal', num(v.vh) + ' m/s'],
      ['Orbital speed', num(v.speed) + ' m/s'],
    ];
    $('telemetry').innerHTML = values
      .map(([k, val]) => '<div><label>' + k + '</label><b>' + val + '</b></div>')
      .join('');
    $('resources').innerHTML =
      stat('Apoapsis', km(o.ap)) +
      stat('Periapsis', km(o.pe)) +
      stat('Delta-v', num(perf.dv) + ' m/s') +
      stat('Propellant', num(perf.fuel) + ' kg') +
      stat('Charge', num(s.ec) + ' / ' + F.capacity(s)) +
      stat('Hull temperature', num(s.heat) + ' K', s.heat > 850 ? 'gold' : '') +
      stat('Active stage', s.stages.length + ' remaining');
    $('throttlePct').textContent = Math.round(s.throttle * 100) + '%';
    $('throttle').value = Math.round(s.throttle * 100);
    $('assist').value = s.assist;
    $('pitch').textContent =
      Math.round(
        (Math.atan2(Math.sin(s.angle - v.angle), Math.cos(s.angle - v.angle)) * 180) / Math.PI,
      ) + '° from vertical';
    $('flightTip').innerHTML =
      esc(tip()) +
      (s.body === 'Terra' && s.status === 'landed'
        ? ' ' + btn('Recover & view report', 'finish', 'recover', 'primary')
        : s.status === 'lost'
          ? ' ' + btn('View flight report', 'finish', 'lost', 'primary')
          : '');
    const completed = game().done.filter((id) => !(s.ledger?.done || []).includes(id));
    const objectives = [...game().contracts, ...completed];
    $('missionJournal').innerHTML =
      objectives
        .map(
          (id) =>
            '<p class="smallnote">' +
            (completed.includes(id) ? '✓ Completed · ' : '○ Active · ') +
            esc(A.list(game()).find((c) => c[0] === id)?.[1] || id) +
            '</p>',
        )
        .join('') +
      '<p class="smallnote">' +
      s.samples.length +
      ' observations aboard · ' +
      A.env(s) +
      '</p>' +
      (F.has(s, 'probe')
        ? '<details><summary>Satellite readiness</summary>' +
          A.satelliteStatus(s)
            .map((item) => '<p class="smallnote">' + (item.ok ? '✓ ' : '○ ') + esc(item.label) + '</p>')
            .join('') +
          '<p class="smallnote">When all checks pass, select Deploy satellite from Mission menu. Your probe remains in the tracking station.</p></details>'
        : '') +
      '<details><summary>Flight events</summary>' +
      ((s.journal || [])
        .slice(-8)
        .map((e) => '<p class="smallnote">' + clock(e.time - s.start) + ' · ' + esc(e.text) + '</p>')
        .join('') || '<p class="smallnote">Milestones and contract results appear here.</p>') +
      '</details>';
    const lesson = OF.tutorials.current(game());
    if (lesson && $('lessonPrompt'))
      $('lessonPrompt').textContent =
        lesson.title + ' · ' + lesson.step + '/' + lesson.total + ' — ' + lesson.text;
    if ($('nodeRead') && s.node && plan) {
      const n = s.node;
      const projected = plan.orbit,
        near = plan.result.closest;
      const heading = Math.atan2(n.dy, n.dx) - v.angle;
      $('nodeRead').textContent =
        'Δv ' +
        num(n.execution?.left ?? plan.dv) +
        ' / ' +
        num(perf.dv) +
        ' m/s · Heading ' +
        Math.round((Math.atan2(Math.sin(heading), Math.cos(heading)) * 180) / Math.PI) +
        '° from vertical · Burn ' +
        (Number.isFinite(plan.burn) ? plan.burn.toFixed(1) + ' s' : 'unavailable') +
        ' · T−' +
        clock(n.time - s.t) +
        ' · Ap ' +
        km(projected.ap) +
        ' · Pe ' +
        km(projected.pe) +
        ' · ' +
        (plan.result.encounter ? 'Encounter: ' + plan.result.encounter + ' · ' : '') +
        'Closest approach to ' +
        target +
        ' ' +
        km(near.distance - B[target].radius) +
        ' above surface.';
    }
    if ($('warp')) $('warp').value = warp;
    if ($('n-delay') && document.activeElement !== $('n-delay'))
      $('n-delay').value = Math.round(s.node.time - s.t);
  }
  function paint() {
    const s = ship(),
      c = $('flightCanvas');
    if (!s || !c) return;
    if (map) {
      const time = performance.now();
      if (dirty || time - lastPath > (F.powered(s) ? 1500 : 3400)) {
        pred = OF.planner.path(s, target);
        plan = s.node ? OF.planner.calculate(s, s.node, target) : null;
        const fixed = s.auto || s.node?.execution;
        if (fixed && s.node) {
          s.node.dx = fixed.dx;
          s.node.dy = fixed.dy;
        }
        dirty = false;
        lastPath = time;
        game().fleet.forEach((v) => {
          if (s.t - v.t > 1) A.track({ ...game(), time: s.t }, v);
        });
      }
      projection = OF.map.draw(c, s, view, pred, plan, target, game().fleet);
    } else OF.art.landscape(c, s, zoom, fx);
    OF.art.navball($('navball'), s);
    flightSound(s);
  }
  let flightNoise = null;
  function flightSound(s) {
    const ctx = U.state.audio;
    if (!game().sound || paused || $('dialog').open) {
      if (flightNoise) flightNoise.gain.gain.value = 0;
      return;
    }
    if (!ctx) return;
    if (!flightNoise) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
        data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      filter.type = 'lowpass';
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0;
      source.start();
      flightNoise = { filter, gain };
    }
    const v = O.telemetry(s),
      wind = Math.min(1, (Math.sqrt(F.rho(s.body, v.alt)) * v.speed) / 550);
    flightNoise.filter.frequency.value = F.powered(s) ? 220 : 700 + wind * 1800;
    flightNoise.gain.gain.setTargetAtTime(
      Math.min(0.08, (F.powered(s) ? 0.045 : 0) + wind * 0.035),
      ctx.currentTime,
      0.1,
    );
  }
  function makeNode(time) {
    const s = ship();
    if (s.status !== 'flight') return note('Launch into flight before placing a node.');
    s.node = { time: Math.max(s.t + 1, time), pro: 0, rad: 0, dx: 0, dy: 0 };
    s.auto = false;
    refresh();
    render();
  }
  function bindMap() {
    const c = $('flightCanvas');
    let drag = null;
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, px: view.panX, py: view.panY, moved: false };
    };
    c.onpointermove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (drag.moved) {
        view.panX = drag.px + dx;
        view.panY = drag.py + dy;
      }
    };
    c.onpointercancel = () => {
      drag = null;
    };
    c.onpointerup = (e) => {
      if (!drag) return;
      const click = !drag.moved;
      drag = null;
      if (!click || !projection || !pred) return;
      const r = c.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      let best = 19,
        point = null;
      for (let i = 1; i < pred.data.length; i++) {
        const p = pred.data[i - 1],
          q = pred.data[i],
          [ax, ay] = projection.screen(p.x, p.y),
          [bx, by] = projection.screen(q.x, q.y),
          dx = bx - ax,
          dy = by - ay,
          t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
          dist = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (dist < best) {
          best = dist;
          point = p.t + t * (q.t - p.t);
        }
      }
      if (point !== null) makeNode(point);
      else note('Click the cyan trajectory, or choose Add node.');
    };
    c.onwheel = (e) => {
      e.preventDefault();
      const r = c.getBoundingClientRect(),
        px = e.clientX - r.left - r.width / 2,
        py = e.clientY - r.top - r.height / 2,
        old = view.span;
      view.span = Math.max(1000, Math.min(6e10, view.span * Math.exp(Math.sign(e.deltaY) * 0.2)));
      const f = old / view.span;
      view.panX = px + (view.panX - px) * f;
      view.panY = py + (view.panY - py) * f;
    };
    c.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  }
  function throttle(value) {
    if (!operable()) return;
    safecut();
    ship().throttle = Math.max(0, Math.min(1, value));
    if (F.powered(ship())) warp = Math.min(warp, 10);
    lastHud = 0;
  }
  function safecut() {
    if (ship().auto) {
      ship().auto = false;
      ship().throttle = 0;
    }
  }
  function pitch(sign, amount = 0.12) {
    if (!operable()) return;
    const s = ship();
    safecut();
    s.assist = 'Manual';
    s.angle += Number(sign) * amount;
    lastHud = 0;
  }
  function stage() {
    if (!operable()) return note('No active command control.');
    const s = ship(),
      n = s.stages.length,
      old = s.stages.at(-1),
      text = F.stage(s);
    if (s.stages.length < n) fx = { time: performance.now(), stage: old };
    warp = 1;
    note(text);
    U.sound(180);
    refresh();
    render();
    U.persist();
  }
  function scienceMenu() {
    const s = ship(),
      types = [
        ...new Set(
          F.all(s)
            .map((p) => OF.parts[p.id].experiment)
            .filter(Boolean),
        ),
      ];
    U.modal(
      'Science operations',
      '<p>' +
        esc(s.body) +
        ' · ' +
        A.env(s) +
        ' · ' +
        num(s.ec) +
        ' charge</p><h3>Instruments</h3><div class="btnrow">' +
        (types.map((t) => btn('Record ' + esc(t.toLowerCase()), 'sample', t)).join('') ||
          'No instruments aboard.') +
        '</div><h3>Stored observations</h3>' +
        (s.samples.length
          ? s.samples
              .map(
                (e) =>
                  '<div class="docrow">' +
                  esc(e.key) +
                  ' <span class="compact">' +
                  e.value +
                  ' science</span></div>',
              )
              .join('')
          : '<p>No data stored aboard.</p>') +
        '<div class="btnrow">' +
        btn('Transmit data', 'transmit') +
        '</div><p class="smallnote">Recover on Terra for the full science value. Transmission uses 5 charge and returns about 65%.</p>',
    );
  }
  function missionMenu() {
    const s = ship(),
      home = s.body === 'Terra' && ['pad', 'landed'].includes(s.status);
    U.modal(
      'Mission operations',
      '<p>' +
        esc(s.name) +
        ' · ' +
        esc(s.body) +
        ' · ' +
        clock(s.t - s.start) +
        '</p><div class="btnrow">' +
        (home ? btn('Recover vehicle', 'finish', 'recover', 'primary') : '') +
        (F.has(s, 'probe')
          ? btn(
              'Deploy satellite',
              'deploySatellite',
              '',
              'primary',
              !A.satelliteStatus(s).every((item) => item.ok),
            )
          : '') +
        (s.status === 'lost'
          ? btn('Close flight report', 'finish', 'lost', 'primary')
          : btn('Park & return to centre', 'finish', 'park')) +
        (game().rollback
          ? btn('Revert to launch', 'revert', 'launch') + btn('Revert to assembly', 'revert', 'assembly')
          : '') +
        '</div><div class="btnrow">' +
        btn('Rendezvous & docking', 'dockMenu') +
        btn('Extract propellant', 'mine') +
        btn('Flight handbook', 'handbook') +
        '</div>',
    );
  }
  function finish(what) {
    const a = game(),
      s = ship();
    if (!A.finish(a, what)) return;
    const rec = a.history[0];
    U.close();
    U.state.page = 'Agency';
    U.state.agencyTab = 'Mission history';
    U.persist();
    U.render();
    if (what === 'recover' || what === 'lost') {
      const contractNames = (rec.contracts || []).map(
        (id) => A.list(a).find((c) => c[0] === id)?.[1] || id,
      );
      const achievements = (rec.achievements || []).map((id) => OF.milestoneNames[id]).filter(Boolean);
      U.modal(
        what === 'recover' ? 'Vehicle recovered · flight report' : 'Mission ended · flight report',
        '<h3>' +
          esc(rec.name) +
          '</h3><p>' +
          esc(rec.reason || 'Your vehicle is safely back on Terra.') +
          '</p>' +
          stat('Maximum altitude', km(rec.alt)) +
          stat('Flight duration', clock(rec.time)) +
          stat('Launch cost', '¤ ' + num(rec.launchCost || 0)) +
          stat('Funds earned this flight', '¤ ' + num(rec.earnedFunds || 0)) +
          stat('Science earned this flight', num(rec.earnedScience || 0)) +
          '<h3>Completed contracts</h3><p>' +
          esc(
            contractNames.join(' · ') ||
              'No accepted contract completed. Choose a contract before your next launch.',
          ) +
          '</p>' +
          '<h3>New milestones</h3><p>' +
          esc(achievements.join(' · ') || 'Try a new altitude or environment on your next flight.') +
          '</p>' +
          '<p class="smallnote">Your flight is stored in Space centre → Mission history. ' +
          (a.science >= 7
            ? 'You have enough science to check the research centre.'
            : 'Take a thermometer into a new environment to earn more science.') +
          '</p>' +
          '<div class="btnrow">' +
          btn('Build next rocket', 'afterReport', 'Assembly', 'primary') +
          btn('Choose contracts', 'afterReport', 'Contracts') +
          btn('Research', 'afterReport', 'Research') +
          '</div>',
      );
    }
    note(
      what === 'recover'
        ? 'Vehicle recovered · ¤ ' + num(rec.pay) + ' refund · ' + rec.science + ' science.'
        : what === 'park'
          ? s.name + ' added to tracking.'
          : 'Mission recorded.',
    );
  }
  function revert(where) {
    const a = game();
    if (!a.rollback) return;
    const back = F.clone(a.rollback);
    if (where === 'launch') A.launch(back);
    U.replaceSave(back);
    note('Flight reverted.');
  }
  function dockMenu() {
    const s = ship(),
      a = game();
    let lines = '';
    for (const v of a.fleet) {
      A.track(a, v);
      if (v.body !== s.body) continue;
      const dist = Math.hypot(v.x - s.x, v.y - s.y),
        speed = Math.hypot(v.vx - s.vx, v.vy - s.vy);
      lines +=
        '<div class="docrow"><span>' +
        esc(v.name) +
        ' · ' +
        km(dist) +
        ' · ' +
        num(speed) +
        ' m/s</span>' +
        btn(
          'Dock',
          'dock',
          v.id,
          '',
          dist > 150 ||
            speed > 4 ||
            !F.has(v, 'dock') ||
            !F.has(s, 'dock') ||
            s.status !== 'flight' ||
            v.status !== 'flight',
        ) +
        '</div>';
    }
    U.modal(
      'Rendezvous & docking',
      '<p>Match orbits, approach within 150 m and reduce relative speed below 4 m/s. Both vehicles need a docking port.</p>' +
        (lines || '<div class="smallnote">No other vehicle in this sphere of influence.</div>'),
    );
  }
  Object.assign(actions, {
    deploySatellite: () => {
      if (!A.satelliteStatus(ship()).every((item) => item.ok)) return;
      finish('park');
      note('Satellite deployed. Radio and solar power checked. Open Tracking station to take control.');
    },
    afterReport: (page) => {
      U.close();
      U.state.page = page;
      U.render();
    },
    touchdown: () => {
      const s = ship();
      if (!s) return;
      s.reviewed = true;
      U.modal(
        s.status === 'lost'
          ? 'Contact lost'
          : s.body === 'Terra'
            ? 'Touchdown on Terra'
            : 'Surface contact',
        '<p>' +
          esc(
            s.failure ||
              'Your vehicle has landed. Recover it to file science, collect recovery rewards and see the flight report.',
          ) +
          '</p>' +
          stat('Peak altitude', km(s.maxAlt)) +
          stat('Readings aboard', s.samples.length) +
          '<div class="btnrow">' +
          (s.status === 'lost'
            ? btn('View flight report', 'finish', 'lost', 'primary')
            : s.body === 'Terra'
              ? btn('Recover & view report', 'finish', 'recover', 'primary')
              : btn('Surface experiments', 'experiments')) +
          btn('Stay with vehicle', 'close') +
          '</div>',
      );
    },
    map: () => {
      map = !map;
      refresh();
      render();
    },
    pause: () => {
      paused = !paused;
      render();
    },
    stage,
    pitch,
    throttle: (n) => throttle(Number(n)),
    lock: () => {
      ship().lock = !ship().lock;
      render();
    },
    chute: () => {
      if (!operable()) return;
      note(F.deploy(ship()));
      refresh();
    },
    fzoom: (n) => {
      if (map) view.span = Math.max(1000, Math.min(6e10, view.span * Math.pow(1.5, -Number(n))));
      else zoom = Math.max(0.35, Math.min(3, zoom * Math.pow(1.2, Number(n))));
      paint();
    },
    fit: () => {
      view = {
        span: Math.max(B[ship().body].radius, Math.hypot(ship().x, ship().y)) * 3,
        panX: 0,
        panY: 0,
      };
      zoom = 1;
      paint();
    },
    fitTarget: () => {
      const s = ship(),
        p = O.inFrame(target, s.body, s.t);
      view = { span: Math.max(B[s.body].radius, Math.hypot(p.x, p.y)) * 2.5, panX: 0, panY: 0 };
      paint();
    },
    newNode: () => makeNode(ship().t + Math.min(120, OF.planner.interval(ship(), target) / 8)),
    deleteNode: () => {
      safecut();
      ship().node = null;
      refresh();
      render();
    },
    aimNode: () => {
      if (!operable() || !A.unlocked(game(), 'guidance')) return;
      ship().assist = 'Node';
      hud();
    },
    warpNode: () => {
      const s = ship();
      if (!plan || !s.node) return;
      const lead = Math.max(10, Math.min(120, plan.burn / 2 + 6));
      setWarp(rates.filter((n) => n <= (s.node.time - s.t - lead) * 3).at(-1) || 1);
      paused = false;
      render();
    },
    auto: () => {
      const s = ship();
      if (!s.node || !operable()) return;
      if (s.auto) {
        s.auto = false;
        s.throttle = 0;
      } else {
        if (!plan || plan.dv <= 0 || plan.dv > F.stats(s).stages[0].dv)
          return note('Choose a nonzero burn within this stage’s capacity.');
        if (F.motors(s.stages.at(-1), 1).some((e) => OF.parts[e.p.id].solid))
          return note('Automatic burns require a throttleable stage.');
        s.auto = { left: plan.dv, dx: s.node.dx, dy: s.node.dy, start: s.node.time - plan.burn / 2 };
        s.node.dx = s.auto.dx;
        s.node.dy = s.auto.dy;
        s.assist = 'Node';
        s.throttle = 0;
      }
      refresh();
      render();
    },
    experiments: scienceMenu,
    sample: (t) => {
      if (!operable()) return;
      note(A.experiment(game(), ship(), t));
      credit();
      scienceMenu();
      U.persist();
    },
    transmit: () => {
      if (!operable()) return;
      note(A.transmit(game(), ship()));
      credit();
      scienceMenu();
      U.persist();
    },
    missionMenu,
    finish,
    revert,
    dockMenu,
    dock: (id) => {
      const a = game(),
        s = ship(),
        i = a.fleet.findIndex((v) => v.id === Number(id)),
        v = a.fleet[i];
      if (
        !v ||
        s.status !== 'flight' ||
        v.status !== 'flight' ||
        v.body !== s.body ||
        !F.has(s, 'dock') ||
        !F.has(v, 'dock') ||
        Math.hypot(v.x - s.x, v.y - s.y) > 150 ||
        Math.hypot(v.vx - s.vx, v.vy - s.vy) > 4
      )
        return;
      const m = F.mass(s),
        n = F.mass(v);
      s.vx = (s.vx * m + v.vx * n) / (m + n);
      s.vy = (s.vy * m + v.vy * n) / (m + n);
      s.stages.unshift(...v.stages);
      s.ec += v.ec;
      s.samples.push(...v.samples);
      s.events.docked = true;
      a.fleet.splice(i, 1);
      credit();
      U.close();
      refresh();
      U.persist();
      render();
      note('Docking complete. Modules joined.');
    },
    mine: () => {
      const s = ship();
      if (s.status !== 'landed' || !F.has(s, 'drill') || s.ec < 15)
        return note('Land with a resource extractor and 15 charge to refuel.');
      let added = 0;
      for (const p of F.all(s))
        if (OF.parts[p.id].fuel && !OF.parts[p.id].solid) {
          added += OF.parts[p.id].fuel - p.fuel;
          p.fuel = OF.parts[p.id].fuel;
        }
      if (!added) return note('No empty liquid tanks.');
      s.ec -= 15;
      U.persist();
      note(num(added) + ' kg of propellant extracted.');
    },
  });
  function credit() {
    const msgs = A.credit(game(), ship());
    if (msgs.length) {
      sJournal(ship(), msgs);
      note(msgs.join(' · '));
      U.sound(620);
      U.top();
      U.persist();
    }
  }
  function sJournal(s, messages) {
    s.journal = s.journal || [];
    for (const text of messages) s.journal.push({ time: s.t, text });
  }
  function tick(real) {
    const s = ship();
    if (!s) return;
    if (held.has('KeyA')) pitch(-1, real * 0.8);
    if (held.has('KeyD')) pitch(1, real * 0.8);
    if (held.has('ShiftLeft') || held.has('ShiftRight')) throttle(s.throttle + real * 0.55);
    if (held.has('ControlLeft') || held.has('ControlRight')) throttle(s.throttle - real * 0.55);
    warp = Math.min(warp, cap());
    const lead = s.auto
      ? s.auto.start
      : s.node
        ? s.node.time - Math.max(8, Math.min(120, (plan?.burn || 0) / 2 + 5))
        : Infinity;
    let remaining = real * warp;
    while (remaining > 1e-7) {
      if (s.node && warp > 1 && s.t + remaining >= lead - 1) {
        remaining = Math.max(real, Math.min(remaining, Math.max(0, lead - 1 - s.t)));
        warp = 1;
      }
      if (s.auto && s.t >= s.auto.start && operable()) {
        const err = Math.atan2(
          Math.sin(Math.atan2(s.auto.dy, s.auto.dx) - s.angle),
          Math.cos(Math.atan2(s.auto.dy, s.auto.dx) - s.angle),
        );
        if (Math.abs(err) < 0.035) {
          s.lit = true;
          s.throttle = 1;
          warp = 1;
        }
      }
      const dt = Math.min(remaining, F.stepLimit(s), s.auto && s.lit ? 0.05 : Infinity),
        prev = s.body,
        v = O.telemetry(s),
        burning = s.auto && s.throttle > 0 && s.lit;
      if (burning) {
        const force = F.motors(s.stages.at(-1), 1).reduce((n, e) => n + e.thrust, 0);
        if (!force) {
          s.auto = false;
          s.throttle = 0;
          note('Burn stopped. Propellant depleted.');
        } else s.throttle = Math.min(1, s.auto.left / ((force / F.mass(s)) * dt));
      }
      const beforeMass = F.mass(s),
        n = s.node;
      let manualImpulse = 0;
      if (n && !s.auto && F.powered(s) && Math.abs(s.t - n.time) < Math.max(90, plan?.burn || 0)) {
        const required = Math.hypot(n.dx, n.dy),
          aligned = (Math.cos(s.angle) * n.dx + Math.sin(s.angle) * n.dy) / (required || 1);
        if (required > 0 && aligned > 0.9) {
          if (!n.execution) n.execution = { left: required, dx: n.dx, dy: n.dy };
          manualImpulse =
            F.motors(s.stages.at(-1), s.throttle).reduce((sum, e) => sum + e.thrust, 0) * dt * aligned;
        }
      }
      F.step(s, dt);
      remaining -= dt;
      if (n?.execution && manualImpulse) {
        n.execution.left -= manualImpulse / ((beforeMass + F.mass(s)) / 2);
        if (n.execution.left <= 0.1) {
          s.node = null;
          s.events.nodeBurn = true;
          note('Planned delta-v reached. Cut throttle with X.');
          refresh();
          if (map) render();
        }
      }
      if (burning && s.auto) {
        const engines = F.motors(s.stages.at(-1), s.throttle),
          impulse = (engines.reduce((n, e) => n + e.thrust, 0) * dt) / ((beforeMass + F.mass(s)) / 2);
        s.auto.left -= impulse;
        s.node.dx = s.auto.dx;
        s.node.dy = s.auto.dy;
        if (s.auto.left < 0.08) {
          s.auto = false;
          s.throttle = 0;
          s.node = null;
          s.events.nodeBurn = true;
          note('Planned burn complete.');
          refresh();
          if (map) render();
        }
      }
      if (prev !== s.body) {
        warp = 1;
        remaining = 0;
        note('Entered ' + s.body + ' sphere of influence.');
        if (target === s.body) target = B[s.body].parent || 'Terra';
        view = { span: B[s.body].radius * 5, panX: 0, panY: 0 };
        refresh();
        if (map) render();
      }
      const alt = O.telemetry(s).alt,
        b = B[s.body];
      if (
        warp > 10 &&
        ((alt <= b.atmosphere + 2500 && v.vr < 0) ||
          (b.parent && Math.hypot(s.x, s.y) > b.soi * 0.995) ||
          Object.values(B).some((child) => {
            if (child.parent !== s.body) return false;
            const p = O.relative(child.id, s.t);
            return Math.hypot(p.x - s.x, p.y - s.y) < child.soi * 1.015;
          }))
      ) {
        warp = 1;
        remaining = 0;
        note('Approach detected. Time warp reduced.');
      }
      if (s.status !== lastStatus) {
        lastStatus = s.status;
        refresh();
        if (['lost', 'landed'].includes(s.status)) {
          warp = 1;
          remaining = 0;
          U.persist();
          note(tip());
        }
      }
    }
    game().time = s.t;
    credit();
  }
  function frame(now) {
    if (flightNoise && (!ship() || document.hidden || hiddenByHost || U.state.page !== 'Flight'))
      flightNoise.gain.gain.value = 0;
    const delta = lastTime ? Math.min(0.3, (now - lastTime) / 1000) : 0;
    lastTime = now;
    if (ship() && !document.hidden && !hiddenByHost && U.state.page === 'Flight') {
      if (!paused && !$('dialog').open && ship().status !== 'lost') {
        carry += delta;
        while (carry >= 1 / 30) {
          tick(1 / 30);
          carry -= 1 / 30;
        }
      } else carry = 0;
      if (now - lastHud > 180) {
        hud();
        lastHud = now;
      }
      paint();
      if (now - lastSave > 5000) {
        U.persist();
        lastSave = now;
      }
      if (['landed', 'lost'].includes(ship().status) && !ship().reviewed && !$('dialog').open)
        actions.touchdown();
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('keydown', (e) => {
    if (
      !ship() ||
      U.state.page !== 'Flight' ||
      $('dialog').open ||
      ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)
    )
      return;
    const act = { Space: 'stage', KeyM: 'map', KeyP: 'pause', KeyZ: 'full', KeyX: 'cut' }[e.code];
    if (
      act ||
      ['KeyA', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight'].includes(e.code)
    ) {
      if (e.code === 'Space' && e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      held.add(e.code);
      if (act && !e.repeat) {
        if (act === 'full' || act === 'cut') throttle(act === 'full' ? 1 : 0);
        else actions[act]();
      }
    }
  });
  document.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  window.addEventListener('message', (e) => {
    if (e.origin === location.origin && e.source === parent && e.data?.type === 'orbital-active') {
      hiddenByHost = !e.data.active;
      if (hiddenByHost) {
        held.clear();
        U.persist();
      }
    }
  });
  reset();
  requestAnimationFrame(frame);
  return { render, reset };
})();
UI.render();
if (parent !== window && location.protocol !== 'file:') {
  const sizeHost = () => {
    const footer = document.querySelector('footer');
    const height = footer.getBoundingClientRect().bottom + window.scrollY;
    if (height > 200) parent.postMessage({ type: 'orbital-height', height }, location.origin);
  };
  new ResizeObserver(sizeHost).observe(document.getElementById('main'));
  window.addEventListener('resize', sizeHost);
  sizeHost();
}
