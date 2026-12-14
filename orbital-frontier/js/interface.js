'use strict';
const UI = (() => {
  const A = OF.agency,
    F = OF.flight,
    P = OF.parts;
  const $ = (id) => document.getElementById(id);
  const esc = (x) =>
    String(x ?? '').replace(
      /[&<>"']/g,
      (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
    );
  const num = (n) => Math.round(n).toLocaleString('en-US'),
    km = (m) =>
      Number.isFinite(m)
        ? Math.abs(m) < 1000
          ? Math.round(m) + ' m'
          : (m / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' km'
        : 'Escape';
  const clock = (n) => {
    if (!Number.isFinite(n)) return '—';
    n = Math.floor(Math.max(0, n));
    return (
      (n >= 86400 ? Math.floor(n / 86400) + 'd ' : '') +
      [Math.floor(n / 3600) % 24, Math.floor(n / 60) % 60, n % 60]
        .map((i) => String(i).padStart(2, '0'))
        .join(':')
    );
  };
  const paths = {
    rocket: 'M4 16l4-6 5-1c3-5 6-6 9-7-1 4-2 7-7 10l-1 5-6 3 1-5-1-1z M4 19l-2 3 4-2',
    assembly: 'M3 20h18 M6 16V8l6-5 6 5v8 M9 16v-5h6v5',
    contracts: 'M7 5h10v16H5V5h2 M9 3h6v4H9z M8 11h6 M8 15h6',
    research: 'M9 3h6 M10 3v7l-6 9q0 2 2 2h12q2 0 2-2l-6-9V3 M7 15h10',
    tracking: 'M3 13a9 9 0 0 1 9-9 M3 8a5 5 0 0 1 4-5 M7 13l5 5 7-7L12 4 M13 18l3 3 M9 21h10',
    agency: 'M3 20h18 M4 18V9h16v9 M3 8l9-5 9 5 M8 11v5 M12 11v5 M16 11v5',
    fund: 'M3 6h18v12H3z M7 9H6v2 M17 15h1v-2 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    science: 'M9 3h6 M10 4v6l-6 9q0 2 2 2h12q2 0 2-2l-6-9V4 M8 15h8',
    settings: 'M3 6h8m4 0h6 M3 12h2m4 0h12 M3 18h11m4 0h3 M11 4v4 M6 10v4 M15 16v4',
    folder: 'M3 6h7l2 2h9v12H3z',
    save: 'M4 3h13l3 3v15H4z M8 3v6h8V3 M8 20v-7h8v7',
    parts: 'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
    stats: 'M4 19V5 M4 19h17 M8 15v-4 M13 15V7 M18 15v-6',
    stage: 'M5 7l7-4 7 4-7 4z M5 12l7 4 7-4 M5 17l7 4 7-4',
    edit: 'M4 20l5-1L20 8l-4-4L5 15z',
    map: 'M12 3c12 0 12 18 0 18s-12-18 0-18 M3 16L21 8 M12 3q-8 9 0 18',
    flight: 'M12 2l5 17-5-3-5 3z',
    sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q5 4 0 8',
  };
  function icon(id) {
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      (paths[id] || paths.rocket) +
      '"/></svg>'
    );
  }
  function btn(label, act, arg = '', cls = '', disabled = false) {
    return (
      '<button class="' +
      cls +
      '" data-act="' +
      esc(act) +
      '" data-arg="' +
      esc(arg) +
      '" ' +
      (disabled ? 'disabled' : '') +
      '>' +
      label +
      '</button>'
    );
  }
  const stat = (k, v, cls = '') =>
    '<div class="stat"><span>' + esc(k) + '</span><b class="' + cls + '">' + v + '</b></div>';
  function header(label, title, actions = '') {
    const lesson = OF.tutorials.current(state.a);
    return (
      '<div class="pagehead"><div><div class="eyebrow">Space centre &nbsp;/&nbsp; <em>' +
      esc(label) +
      '</em></div><h1>' +
      esc(title) +
      '</h1></div><div class="buttons">' +
      actions +
      '</div></div>' +
      (lesson
        ? '<div class="band"><span id="lessonPrompt">' +
          esc(lesson.title) +
          ' · ' +
          lesson.step +
          '/' +
          lesson.total +
          ' — ' +
          esc(lesson.text) +
          '</span> ' +
          btn('End guide', 'endGuide') +
          '</div>'
        : '')
    );
  }
  const ph = (name, ic, right = '') =>
    '<div class="panelHead"><div class="panelTitle">' + icon(ic) + name + '</div>' + right + '</div>';
  function toast(msg) {
    if (!msg) return;
    $('toast').textContent = msg;
    $('toast').className = 'on';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => ($('toast').className = ''), 3600);
  }
  function modal(title, body) {
    $('dialogTitle').textContent = title;
    $('dialogBody').innerHTML = body;
    if (!$('dialog').open) $('dialog').showModal();
  }
  function close() {
    $('dialog').close();
  }
  let a,
    saveOK = true;
  function disk(fn) {
    try {
      return fn();
    } catch (e) {
      saveOK = false;
      return null;
    }
  }
  const initial =
    disk(() => localStorage.getItem('orbital-frontier.mode')) === 'sandbox' ? 'sandbox' : 'career';
  a = disk(() => A.load(initial)) || A.fresh(initial);
  const state = {
    a,
    page: 'Start',
    stage: Math.max(0, a.design.stages.length - 1),
    filter: 'All parts',
    zoom: 1,
    labels: true,
    contractTab: 'Available',
    agencyTab: 'Overview',
    actions: {},
  };
  function persist() {
    try {
      A.save(state.a);
      saveOK = true;
      localStorage.setItem('orbital-frontier.mode', state.a.mode);
    } catch (e) {
      saveOK = false;
    }
    $('saveStatus').textContent = saveOK
      ? 'Saved on this device'
      : 'Local save unavailable · export a backup';
  }
  function top() {
    a = state.a;
    $('modeChip').innerHTML = '<i class="statusDot"></i>' + a.mode;
    $('funds').innerHTML = icon('fund') + (a.mode === 'sandbox' ? '∞' : num(a.funds));
    $('funds').title = 'Agency funds';
    $('science').innerHTML = icon('science') + num(a.science);
    $('science').title = 'Science points';
    $('saveMenu').innerHTML = icon('settings');
    const tabs =
      state.page === 'Start'
        ? []
        : a.active
          ? ['Flight', 'Contracts', 'Agency']
          : ['Assembly', 'Contracts', 'Research', 'Tracking', 'Agency', 'Start'];
    $('nav').innerHTML =
      tabs
        .map((t) =>
          btn(
            icon(t.toLowerCase()) +
              ({
                Assembly: 'Assembly bay',
                Agency: 'Space centre',
                Tracking: 'Tracking station',
                Flight: 'Flight deck',
              }[t] || t),
            'page',
            t,
            state.page === t ? 'selected' : '',
          ),
        )
        .join('') + '<span class="navStatus"><i class="statusDot"></i>Terra space agency</span>';
  }
  function assembly() {
    const d = a.design,
      n = (state.stage = Math.min(state.stage, d.stages.length - 1)),
      r = A.checkDesign(a),
      s = r.perf;
    const available = Object.values(P).filter((p) => A.unlocked(a, p.tech));
    const catalog = available
      .filter((p) => state.filter === 'All parts' || p.category === state.filter)
      .sort(
        (p, q) =>
          [
            'Command',
            'Propulsion',
            'Fuel',
            'Recovery',
            'Science',
            'Structure',
            'Electrical',
            'Utility',
          ].indexOf(p.category) -
          [
            'Command',
            'Propulsion',
            'Fuel',
            'Recovery',
            'Science',
            'Structure',
            'Electrical',
            'Utility',
          ].indexOf(q.category),
      );
    const pages = Math.max(1, Math.ceil(catalog.length / 6)),
      page = (state.catalogPage = Math.max(0, Math.min(pages - 1, state.catalogPage || 0)));
    const sorted = catalog.slice(page * 6, page * 6 + 6);
    $('main').innerHTML =
      header(
        'Engineering',
        'Vehicle assembly',
        btn(icon('folder') + ' Designs', 'designs') + btn(icon('save') + ' Save design', 'saveDesign'),
      ) +
      '<div class="assembly"><section class="panel">' +
      ph('Parts catalog', 'parts', '<span class="tag">' + available.length + ' parts</span>') +
      '<div class="filters"><select id="filter" aria-label="Filter part category">' +
      ['All parts', ...new Set(available.map((p) => p.category))]
        .map((x) => '<option ' + (x === state.filter ? 'selected' : '') + '>' + x + '</option>')
        .join('') +
      '</select></div><div class="parts">' +
      sorted
        .map((p) =>
          btn(
            '<canvas data-thumb="' +
              p.id +
              '" aria-hidden="true"></canvas><span><strong>' +
              p.name +
              '</strong><small>' +
              p.mass +
              ' kg · ¤' +
              num(p.cost) +
              '</small></span><span class="plus">ⓘ</span>',
            'partInfo',
            p.id,
            'part',
          ),
        )
        .join('') +
      '</div>' +
      (pages > 1
        ? '<div class="catalogPager">' +
          btn('Previous', 'catalogPage', '-1', '', page === 0) +
          '<small>' +
          (page + 1) +
          ' / ' +
          pages +
          '</small>' +
          btn('Next', 'catalogPage', '1', '', page === pages - 1) +
          '</div>'
        : '') +
      '<div class="hint">Select a part to read its purpose and specifications. Use Add part to install it.</div></section>' +
      '<section class="panel workshop"><div class="workhead"><div><div class="micro">Vehicle blueprint</div><h2>' +
      esc(d.name) +
      '</h2></div>' +
      btn(icon('edit') + ' Edit stack', 'stack') +
      '</div><div class="canvaswrap"><canvas class="drawing" id="blueprint" aria-label="Side elevation of ' +
      esc(d.name) +
      '"></canvas><span class="canvasOverlay">Side elevation</span><div class="canvasZoom">' +
      btn('−', 'zoom', '-1') +
      '<span>' +
      Math.round(state.zoom * 100) +
      '%</span>' +
      btn('+', 'zoom', '1') +
      '</div></div><div class="workfoot"><span><i class="statusDot"></i>' +
      s.parts +
      ' COMPONENTS &nbsp; / &nbsp; ' +
      d.stages.length +
      ' STAGE' +
      (d.stages.length === 1 ? '' : 'S') +
      '</span>' +
      btn(state.labels ? 'Hide labels' : 'Show labels', 'labels') +
      '</div></section>' +
      '<aside class="rail"><section class="panel">' +
      ph('Vehicle analysis', 'stats') +
      '<div class="statBlock">' +
      stat('Wet mass', (s.mass / 1000).toFixed(2) + ' t') +
      stat('Total delta-v', num(s.dv) + ' m/s') +
      stat('Liftoff TWR', s.twr.toFixed(2), 'good') +
      stat('Burn duration', Math.round(s.burn) + ' s') +
      stat('Launch cost', '¤ ' + num(s.cost), 'gold') +
      '</div></section>' +
      '<section class="panel">' +
      ph('Staging sequence', 'stage') +
      '<div class="stages">' +
      s.stages
        .map((st, i) =>
          btn(
            '<span class="stageNum">' +
              String(i + 1).padStart(2, '0') +
              '</span><span>' +
              (i === 0 ? 'Liftoff stage' : 'Upper stage') +
              '<small>' +
              num(st.dv) +
              ' m/s · ' +
              d.stages[st.i].length +
              ' parts</small></span>',
            'selectStage',
            st.i,
            'stage ' + (n === st.i ? 'active' : ''),
          ),
        )
        .join('') +
      '</div><div class="stageTools">' +
      btn('+ Add stage', 'addStage') +
      btn('Edit parts', 'stack') +
      '</div></section>' +
      '<div class="launchArea">' +
      btn(icon('rocket') + ' Launch vehicle', 'launch', '', 'primary launch', !!r.issues.length) +
      '<div class="ready ' +
      (r.issues.length || r.warnings.length ? 'warning' : '') +
      '">' +
      esc(
        [...r.issues, ...r.warnings].join(' ') ||
          'Basic launch checks passed. Flight stability still depends on your design and piloting.',
      ) +
      '</div></div></aside></div>';
    $('filter').onchange = (e) => {
      state.filter = e.target.value;
      state.catalogPage = 0;
      render();
    };
    const installed = document.createElement('div');
    installed.className = 'installed';
    installed.innerHTML =
      '<h3>Installed parts · selected stage</h3>' +
      btn('Undo last edit', 'undoBuild', '', '', !state.undo?.length) +
      (d.stages[n].length
        ? d.stages[n]
            .map(
              (id, i) =>
                '<div class="docrow"><button data-act="partInfo" data-arg="' +
                id +
                '">' +
                esc(P[id].name) +
                '</button>' +
                btn('Remove', 'removeInstalled', i) +
                '</div>',
            )
            .join('')
        : '<p>Begin with a capsule, then a parachute and one solid motor. Add a thermometer to earn science.</p>');
    document.querySelector('.workshop').append(installed);
    drawAssembly();
  }
  function drawAssembly() {
    if (!$('blueprint')) return;
    OF.art.blueprint($('blueprint'), a.design, state.zoom, state.labels);
    document.querySelectorAll('[data-thumb]').forEach((c) => OF.art.thumbnail(c, c.dataset.thumb));
  }
  function designs() {
    const stock = OF.library
      .filter(([tech]) => tech !== 'basic' && A.unlocked(a, tech))
      .map(([, d]) => d);
    state.library = [...stock, ...a.designs];
    modal(
      'Design library',
      state.library
        .map(
          (d, i) =>
            '<div class="docrow"><span><b>' +
            esc(d.name) +
            '</b><br><small class="dim">' +
            d.stages.length +
            ' stages · ' +
            d.stages.flat().length +
            ' parts</small></span>' +
            btn('Load', 'loadDesign', i) +
            '</div>',
        )
        .join(''),
    );
  }
  function stack() {
    const group = a.design.stages[state.stage];
    modal(
      'Edit vehicle stack',
      '<label class="field">Vehicle name<input maxlength="50" id="vehicleName" value="' +
        esc(a.design.name) +
        '"></label><div class="docrow"><strong>Selected stage · nose to tail</strong>' +
        btn('Remove stage', 'dropStage', '', '', a.design.stages.length === 1) +
        '</div>' +
        group
          .map(
            (id, i) =>
              '<div class="docrow"><span>' +
              P[id].name +
              '</span><div class="buttons">' +
              btn('↑', 'move', i + '/-1', '', i === 0) +
              btn('↓', 'move', i + '/1', '', i === group.length - 1) +
              btn('Remove', 'removePart', i) +
              '</div></div>',
          )
          .join('') +
        '<div class="btnrow">' +
        btn('Done', 'doneStack', '', 'primary') +
        '</div>',
    );
    $('vehicleName').oninput = (e) => {
      a.design.name = e.target.value.slice(0, 50) || 'Untitled vehicle';
      persist();
    };
  }
  function contracts() {
    const rows = A.list(a),
      tab = state.contractTab;
    const filtered = rows.filter((c) =>
      tab === 'Completed'
        ? a.done.includes(c[0])
        : tab === 'Accepted'
          ? a.contracts.includes(c[0])
          : !a.done.includes(c[0]) && !a.contracts.includes(c[0]) && (!c[3] || a.milestones[c[3]]),
    );
    $('main').innerHTML =
      header('Mission control', 'Contracts') +
      '<div class="listNav">' +
      ['Available', 'Accepted', 'Completed']
        .map((t) => btn(t, 'ctab', t, t === tab ? 'primary' : ''))
        .join('') +
      '</div><div class="mainCards">' +
      filtered
        .map(
          (c) =>
            '<article class="entry"><span class="micro">Flight contract</span><h2>' +
            esc(c[1]) +
            '</h2><p>' +
            esc(c[2]) +
            '</p>' +
            stat('Completion reward', '¤ ' + num(c[4]) + ' · ' + c[5] + ' science', 'gold') +
            (tab === 'Available'
              ? '<span class="compact">Advance ¤ ' +
                num(c[4] * 0.2) +
                '</span>' +
                btn('Accept contract', 'accept', c[0], 'primary')
              : '<span class="good">' + tab + '</span>') +
            '</article>',
        )
        .join('') +
      '</div>' +
      (!filtered.length
        ? '<div class="blank">' +
          (tab === 'Completed'
            ? 'Completed contracts appear here.'
            : tab === 'Accepted'
              ? 'Choose a contract from the available list.'
              : 'New contracts unlock as your agency reaches milestones.') +
          '</div>'
        : '');
  }
  function research() {
    const nodes = {
      basic: [87, 77],
      liquid: [263, 39],
      guidance: [263, 117],
      orbital: [448, 39],
      survey: [448, 117],
      heavy: [638, 39],
      auto: [638, 117],
      station: [835, 77],
    };
    const links = OF.tech
      .flatMap((t) =>
        t[3].map((id) => {
          const [x, y] = nodes[id],
            [xx, yy] = nodes[t[0]];
          return (
            '<path d="M ' +
            x +
            ' ' +
            y +
            ' C ' +
            (x + 100) +
            ' ' +
            y +
            ', ' +
            (xx - 100) +
            ' ' +
            yy +
            ', ' +
            xx +
            ' ' +
            yy +
            '" fill="none" stroke="' +
            (A.unlocked(a, id) ? '#88ad9a' : '#475963') +
            '" stroke-width="2"/>'
          );
        }),
      )
      .join('');
    const chart =
      '<svg class="techDiagram" role="img" aria-label="Research branches connecting technologies to their prerequisites" viewBox="0 0 930 156">' +
      links +
      OF.tech
        .map((t) => {
          const [x, y] = nodes[t[0]],
            color = A.unlocked(a, t[0])
              ? '#9ed0b1'
              : t[3].every((k) => A.unlocked(a, k))
                ? '#f2a574'
                : '#9cacb6';
          return (
            '<rect x="' +
            (x - 76) +
            '" y="' +
            (y - 18) +
            '" width="152" height="36" rx="5" fill="#1c2831" stroke="' +
            color +
            '"/><text x="' +
            x +
            '" y="' +
            (y + 4) +
            '" fill="' +
            color +
            '" text-anchor="middle" font-size="12">' +
            esc(t[1]) +
            '</text>'
          );
        })
        .join('') +
      '</svg>';
    $('main').innerHTML =
      header('Technology development', 'Research centre') +
      chart +
      '<div class="techTree">' +
      OF.tech
        .map((t) => {
          const owned = A.unlocked(a, t[0]),
            needed = t[3].filter((k) => !A.unlocked(a, k)),
            can = !needed.length && a.science >= t[2];
          return (
            '<section class="entry ' +
            (owned ? 'owned' : can ? 'available' : '') +
            '"><span class="micro">' +
            (owned ? 'Researched' : t[2] + ' science') +
            '</span><h2>' +
            t[1] +
            '</h2><p>' +
            t[4] +
            '</p><span class="compact">' +
            (t[3].length
              ? 'Requires ' + t[3].map((k) => OF.tech.find((x) => x[0] === k)[1]).join(' + ')
              : 'Starting technology') +
            '</span>' +
            (!owned
              ? btn(can ? 'Research' : 'Locked', 'research', t[0], can ? 'primary' : '', !can)
              : '<span class="good">✓ In service</span>') +
            '</section>'
          );
        })
        .join('') +
      '</div>';
  }
  function tracking() {
    $('main').innerHTML =
      header('Flight operations', 'Tracking station') +
      (a.fleet.length
        ? '<div class="mainCards">' +
          a.fleet
            .map(
              (v) =>
                '<article class="entry"><span class="micro">' +
                v.status +
                '</span><h2>' +
                esc(v.name) +
                '</h2><p>' +
                esc(v.body) +
                ' · ' +
                km(OF.orbits.telemetry(v).alt) +
                '</p>' +
                btn('Take control', 'switch', v.id, 'primary') +
                '</article>',
            )
            .join('') +
          '</div>'
        : '<div class="blank">Park a spacecraft from the flight deck to add it to the tracking station.</div>') +
      '<h2 class="sectionHead">Planetary system</h2><div class="mainCards">' +
      Object.values(OF.bodies)
        .map(
          (b) =>
            '<article class="entry"><span class="micro" style="color:' +
            b.color +
            '">' +
            esc(b.description) +
            '</span><h3>' +
            b.id +
            '</h3><p>Radius ' +
            km(b.radius) +
            ' · Surface gravity ' +
            (b.mu / b.radius ** 2).toFixed(2) +
            ' m/s²</p></article>',
        )
        .join('') +
      '</div>';
  }
  function agency() {
    let sub = state.agencyTab,
      content = '';
    if (sub === 'Overview') {
      const ms = Object.keys(OF.milestoneNames).filter((k) => a.milestones[k]);
      content =
        '<div class="mainCards"><section class="entry"><span class="micro">Agency ledger</span>' +
        stat('Funds', '¤ ' + num(a.funds)) +
        stat('Science', num(a.science)) +
        stat('Launches', a.missions) +
        stat('Contracts completed', a.done.length) +
        '</section><section class="entry"><span class="micro">Milestones</span>' +
        (ms.length
          ? ms.map((k) => '<div>✓ ' + OF.milestoneNames[k] + '</div>').join('')
          : '<p>Your first milestone is 1 km above Terra.</p>') +
        '</section></div>';
    } else if (sub === 'Science archive') {
      const entries = Object.entries(a.archive);
      content =
        '<div class="mainCards"><section class="entry"><h2>Filed observations</h2>' +
        (entries.length
          ? entries.map(([k, v]) => stat(k, esc(v) + '×')).join('')
          : '<p>Recover or transmit a reading to file it here.</p>') +
        '</section><section class="entry"><h2>Research opportunities</h2><p>Take instruments to a new environment for full science.</p>' +
        Object.values(OF.bodies)
          .filter((b) => b.id !== 'Helios')
          .map((b) => {
            const envs = [
              'surface',
              ...(b.atmosphere ? ['lower atmosphere', 'upper atmosphere'] : []),
              'low space',
              'high space',
            ];
            return stat(
              b.id,
              envs.filter((e) => !Object.hasOwn(a.archive, [b.id, e, 'Temperature'].join(' / ')))
                .length + ' thermal sites left',
            );
          })
          .join('') +
        '</section></div>';
    } else
      content = a.history.length
        ? '<div class="mainCards">' +
          a.history
            .map(
              (h) =>
                '<article class="entry"><span class="micro">' +
                esc(h.action === 'recover' ? 'Recovered' : h.action === 'park' ? 'Parked' : 'Lost') +
                ' · ' +
                esc(h.body) +
                '</span><h3>' +
                esc(h.name) +
                '</h3><p>Peak altitude ' +
                km(h.alt) +
                ' · Mission time ' +
                clock(h.time) +
                '</p><span class="compact">' +
                (h.reason
                  ? esc(h.reason)
                  : 'Refund ¤ ' + num(h.pay) + ' · ' + esc(h.science) + ' science') +
                '</span><details><summary>Flight results</summary><p>Funds earned ¤ ' +
                num(h.earnedFunds ?? h.pay) +
                ' · Science earned ' +
                num(h.earnedScience ?? h.science) +
                '</p><p>Contracts · ' +
                esc(
                  (h.contracts || [])
                    .map((id) => A.list(a).find((c) => c[0] === id)?.[1] || id)
                    .join(' · ') || 'None recorded',
                ) +
                '</p><p>Milestones · ' +
                esc(
                  (h.achievements || [])
                    .map((id) => OF.milestoneNames[id])
                    .filter(Boolean)
                    .join(' · ') || 'None recorded',
                ) +
                '</p></details></article>',
            )
            .join('') +
          '</div>'
        : '<div class="blank">Finish your first flight to record a mission summary.</div>';
    $('main').innerHTML =
      header('Administration', 'Space centre') +
      '<div class="listNav">' +
      ['Overview', 'Science archive', 'Mission history']
        .map((t) => btn(t, 'atab', t, t === sub ? 'primary' : ''))
        .join('') +
      '</div>' +
      content +
      (a.mode === 'career' && a.funds < 1500
        ? '<div class="btnrow">' + btn('Claim starter recovery grant', 'grant') + '</div>'
        : '');
  }
  function handbook(index = 0) {
    modal(
      'Flight handbook',
      OF.guides
        .map(
          ([title, body], i) =>
            '<details ' +
            (i === index ? 'open' : '') +
            '><summary>' +
            esc(title) +
            '</summary><p>' +
            esc(body) +
            '</p>' +
            btn('Start guided lesson', 'startGuide', i) +
            '</details>',
        )
        .join('') +
        '<details><summary>Flight controls</summary><p>A / D rotate · Shift / Ctrl change throttle · Z full · X cut · Space stage · M map · P pause. Every flight control also has an on-screen equivalent.</p></details><details><summary>Orbital glossary</summary>' +
        Object.entries(OF.glossary)
          .map(([k, v]) => '<p><b>' + esc(k) + '</b> — ' + esc(v) + '</p>')
          .join('') +
        '</details>',
    );
  }
  function settings() {
    modal(
      'Saves & settings',
      '<p>Current agency · ' +
        esc(a.mode) +
        '</p><h3>Manual saves</h3>' +
        [1, 2, 3]
          .map((i) => {
            const saved = disk(() => A.load(a.mode, 'slot' + i));
            return (
              '<div class="docrow"><span>Slot ' +
              i +
              ' · ' +
              (saved ? esc(saved.active?.name || saved.design.name) : 'Empty') +
              '</span><div class="buttons">' +
              btn('Save', 'slotSave', i) +
              btn('Load', 'slotLoad', i, '', !saved) +
              '</div></div>'
            );
          })
          .join('') +
        '<h3>Transfer save</h3><div class="btnrow">' +
        btn('Export JSON', 'export') +
        btn('Import JSON', 'pickImport') +
        '</div><input type="file" hidden id="importFile" accept=".json,application/json"><h3>Flight settings</h3><div class="btnrow">' +
        btn('Sound ' + (a.sound ? 'on' : 'off'), 'sound') +
        btn('Switch to ' + (a.mode === 'career' ? 'sandbox' : 'career'), 'mode') +
        '</div><p class="smallnote">Career and sandbox each keep their own autosave and manual slots.</p>',
    );
    $('importFile').onchange = async (e) => {
      try {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 3e6) throw Error('Save file is too large.');
        const obj = A.validate(JSON.parse(await file.text()), a.mode);
        replaceSave(obj);
        toast('Agency imported.');
      } catch (err) {
        toast(err.message);
      }
    };
  }
  function replaceSave(v) {
    state.a = a = v;
    state.page = v.active ? 'Flight' : 'Assembly';
    state.stage = v.design.stages.length - 1;
    state.filter = 'All parts';
    state.undo = [];
    state.zoom = 1;
    OF.pilot?.reset();
    close();
    persist();
    render();
  }
  function rememberBuild() {
    state.undo = state.undo || [];
    state.undo.push(F.clone(a.design));
    if (state.undo.length > 20) state.undo.shift();
  }
  function startScreen() {
    const saved = disk(() => A.load(a.mode));
    $('main').innerHTML =
      '<section class="welcome"><div class="eyebrow">Build · launch · discover</div><h1>Orbital Frontier</h1><p>Build your own rocket, learn how it flies, and take a small agency from its first launch to the Moon. A simplified 2D spaceflight game with fuel, staging, atmospheric flight and real orbital motion.</p><div class="buttons">' +
      btn('Continue ' + a.mode, 'continueGame', '', 'primary', !saved) +
      btn('New career', 'newGame', 'career') +
      btn('Sandbox', 'newGame', 'sandbox') +
      '</div><p class="smallnote">A new career begins with an empty assembly bay. Read about each part, build a small rocket, accept a contract and learn by flying. Sandbox unlocks every part.</p></section><div class="mainCards"><article class="entry"><h2>1. Build with a purpose</h2><p>A capsule controls the rocket. A motor lifts it. A parachute brings it home. Start small and inspect the launch checks.</p></article><article class="entry"><h2>2. Fly and observe</h2><p>Keep the nose near your direction of travel. Airflow can turn your vehicle and a broadside rocket creates much more drag.</p></article><article class="entry"><h2>3. Bring something back</h2><p>Record experiments, recover your vehicle and review your flight report. Contracts and science pay for the next step.</p></article></div>';
  }
  function newGame(mode, confirmed = false) {
    const existing = disk(() => A.load(mode));
    if (existing && !confirmed) {
      modal(
        'Start a new ' + mode + '?',
        '<p>This replaces the ' +
          esc(mode) +
          ' autosave. Export it from Saves & settings first if you want to keep it.</p><div class="btnrow">' +
          btn('Replace autosave', 'confirmNew', mode, 'primary') +
          btn('Cancel', 'close') +
          '</div>',
      );
      return;
    }
    replaceSave(A.fresh(mode));
    state.undo = [];
    toast('Start by reading about the capsule in the parts catalog.');
  }
  function partInfo(id) {
    const p = P[id];
    if (!p) return;
    const advice = p.solid
      ? 'A self-contained solid motor. Once lit it burns until empty. Install one per stage, at the bottom.'
      : p.chute
        ? 'Slows your descent. Deploy below 5 km and 280 m/s. The canopy pulls the vehicle upright over time.'
        : p.crew
          ? 'Provides crew control and a small electrical reserve. Install at the top of your rocket.'
          : p.probe
            ? 'Lightweight remote control. Requires electrical charge.'
            : p.thrust
              ? 'Burns liquid propellant from tanks in the same stage. Throttle controls thrust. Keep the nozzle at the bottom.'
              : p.fuel
                ? 'Stores propellant for liquid engines in this stage. More fuel also increases liftoff mass.'
                : p.experiment
                  ? 'Records science in each new environment. Recover the readings or transmit with an antenna.'
                  : p.separator
                    ? 'Separates the spent lower stage when you press Space.'
                    : p.shield
                      ? 'Protects the vehicle during re-entry and adds braking drag.'
                      : p.solar
                        ? 'Generates electrical charge in sunlight.'
                        : p.legs
                          ? 'Raises safe landing speed. Cancel horizontal motion before touching down.'
                          : 'Adds ' +
                            p.category.toLowerCase() +
                            ' capability. Its mass and cost affect the whole vehicle.';
    modal(
      p.name,
      '<p>' +
        advice +
        '</p><div class="statBlock">' +
        stat('Dry mass', p.mass + ' kg') +
        stat('Price', '¤ ' + num(p.cost)) +
        (p.fuel ? stat('Propellant', p.fuel + ' kg') : '') +
        (p.thrust ? stat('Thrust', num(p.thrust) + ' N') + stat('Specific impulse', p.isp + ' s') : '') +
        (p.power ? stat('Charge capacity', p.power) : '') +
        stat('Attachment', p.side ? 'Symmetric pair' : 'Axial stack') +
        '</div><div class="btnrow">' +
        btn('Add part to selected stage', 'installPart', id, 'primary') +
        btn('Close', 'close') +
        '</div>',
    );
  }
  function render() {
    top();
    if (state.page === 'Start') {
      startScreen();
      return;
    }
    if (state.page === 'Flight' && a.active) OF.pilot.render();
    else
      (
        ({
          Assembly: assembly,
          Contracts: contracts,
          Research: research,
          Tracking: tracking,
          Agency: agency,
        })[state.page] || assembly
      )();
  }
  function sound(frequency = 420) {
    if (!a.sound) return;
    try {
      const ctx = state.audio || (state.audio = new AudioContext()),
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.value = frequency;
      g.gain.setValueAtTime(0.035, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
      o.start();
      o.stop(ctx.currentTime + 0.14);
    } catch {}
  }
  Object.assign(state.actions, {
    page: (t) => {
      state.page = t;
      if (t === 'Tracking') a.fleet.forEach((v) => A.track(a, v));
      render();
    },
    startGuide: (i) => {
      a.lesson = Number(i);
      a.lessonStep = 0;
      close();
      persist();
      render();
    },
    endGuide: () => {
      a.lesson = null;
      a.lessonStep = 0;
      persist();
      render();
    },
    continueGame: () => {
      const saved = disk(() => A.load(a.mode));
      if (saved) replaceSave(saved);
    },
    newGame: (mode) => newGame(mode),
    confirmNew: (mode) => newGame(mode, true),
    partInfo,
    installPart: (id) => {
      close();
      state.actions.addPart(id);
    },
    undoBuild: () => {
      if (state.undo?.length) {
        a.design = state.undo.pop();
        state.stage = Math.min(state.stage, a.design.stages.length - 1);
        persist();
        render();
      }
    },
    removeInstalled: (i) => {
      rememberBuild();
      a.design.stages[state.stage].splice(Number(i), 1);
      persist();
      render();
    },
    addPart: (id) => {
      rememberBuild();
      const group = a.design.stages[state.stage];
      if (group.length >= 120) return toast('Stage is full.');
      const rank = (p) =>
        p.side
          ? 9
          : p.chute || p.dock
            ? 0
            : p.crew || p.probe
              ? 1
              : p.shield
                ? 2
                : p.separator
                  ? 0
                  : p.category === 'Fuel'
                    ? 5
                    : p.thrust
                      ? 8
                      : 4;
      const i = group.findIndex((k) => rank(P[k]) > rank(P[id]));
      group.splice(i < 0 ? group.length : i, 0, id);
      persist();
      render();
      sound(350);
    },
    catalogPage: (n) => {
      state.catalogPage = (state.catalogPage || 0) + Number(n);
      render();
    },
    selectStage: (n) => {
      state.stage = Number(n);
      render();
    },
    zoom: (n) => {
      state.zoom = Math.min(2, Math.max(0.4, state.zoom + Number(n) * 0.15));
      render();
    },
    labels: () => {
      state.labels = !state.labels;
      render();
    },
    designs,
    stack,
    doneStack: () => {
      close();
      render();
    },
    loadDesign: (i) => {
      a.design = F.clone(state.library[i]);
      state.stage = a.design.stages.length - 1;
      close();
      persist();
      render();
    },
    saveDesign: () => {
      modal(
        'Save vehicle design',
        '<label class="field">Design name<input id="saveName" maxlength="50" value="' +
          esc(a.design.name) +
          '"></label>' +
          btn('Save to library', 'commitDesign', '', 'primary'),
      );
    },
    commitDesign: () => {
      a.design.name = $('saveName').value.trim() || 'Untitled vehicle';
      const i = a.designs.findIndex((d) => d.name === a.design.name);
      if (i < 0) a.designs.push(F.clone(a.design));
      else a.designs[i] = F.clone(a.design);
      close();
      persist();
      render();
      toast('Design saved to the library.');
    },
    addStage: () => {
      rememberBuild();
      if (!A.unlocked(a, 'liquid')) return toast('Research Liquid propulsion to unlock decouplers.');
      if (a.design.stages.length >= 24) return toast('Stage limit reached.');
      a.design.stages.push(['ring']);
      state.stage = a.design.stages.length - 1;
      persist();
      render();
    },
    dropStage: () => {
      rememberBuild();
      if (a.design.stages.length > 1) a.design.stages.splice(state.stage, 1);
      state.stage = Math.min(state.stage, a.design.stages.length - 1);
      persist();
      render();
      stack();
    },
    removePart: (i) => {
      rememberBuild();
      a.design.stages[state.stage].splice(Number(i), 1);
      persist();
      render();
      stack();
    },
    move: (arg) => {
      rememberBuild();
      const [i, delta] = arg.split('/').map(Number),
        g = a.design.stages[state.stage];
      [g[i], g[i + delta]] = [g[i + delta], g[i]];
      persist();
      render();
      stack();
    },
    launch: () => {
      const error = A.launch(a);
      if (error) return toast(error);
      state.page = 'Flight';
      OF.pilot.reset();
      persist();
      render();
      sound(230);
    },
    ctab: (t) => {
      state.contractTab = t;
      render();
    },
    accept: (id) => {
      A.accept(a, id);
      persist();
      render();
      toast('Contract accepted. Advance received.');
    },
    research: (id) => {
      if (A.research(a, id)) toast('Technology researched. New parts are in the catalog.');
      persist();
      render();
    },
    atab: (t) => {
      state.agencyTab = t;
      render();
    },
    grant: () => {
      if (a.funds < 1500) a.funds = 2500;
      persist();
      render();
    },
    switch: (id) => {
      const i = a.fleet.findIndex((v) => v.id === Number(id));
      if (i < 0) return;
      A.track(a, a.fleet[i]);
      a.active = a.fleet.splice(i, 1)[0];
      a.rollback = null;
      state.page = 'Flight';
      OF.pilot.reset();
      persist();
      render();
    },
    slotSave: (i) => {
      try {
        A.save(a, 'slot' + i);
        settings();
        toast('Slot ' + i + ' saved.');
      } catch {
        toast('Storage unavailable. Export a backup.');
      }
    },
    slotLoad: (i) => {
      try {
        const v = A.load(a.mode, 'slot' + i);
        if (v) replaceSave(v);
      } catch {
        toast('Save could not be loaded.');
      }
    },
    export: () => {
      const url = URL.createObjectURL(
          new Blob([JSON.stringify(a, null, 2)], { type: 'application/json' }),
        ),
        link = document.createElement('a');
      link.href = url;
      link.download = 'orbital-frontier-' + a.mode + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    pickImport: () => $('importFile').click(),
    mode: () => {
      persist();
      const mode = a.mode === 'career' ? 'sandbox' : 'career';
      replaceSave(disk(() => A.load(mode)) || A.fresh(mode));
    },
    sound: () => {
      a.sound = !a.sound;
      sound();
      persist();
      settings();
    },
    handbook: () => handbook(),
    close,
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (b && !b.disabled) state.actions[b.dataset.act]?.(b.dataset.arg);
  });
  $('closeDialog').onclick = close;
  $('dialog').addEventListener('close', () => {
    if (state.page === 'Assembly') render();
  });
  $('guideBtn').onclick = () => handbook();
  $('saveMenu').onclick = settings;
  window.addEventListener('resize', drawAssembly);
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) persist();
  });
  return {
    $,
    esc,
    num,
    km,
    clock,
    icon,
    btn,
    stat,
    header,
    ph,
    toast,
    modal,
    close,
    state,
    persist,
    top,
    render,
    sound,
    replaceSave,
  };
})();
