'use strict';
OF.agency = (() => {
  const F = OF.flight,
    O = OF.orbits,
    B = OF.bodies;
  function fresh(mode) {
    return {
      version: 1,
      mode,
      time: 0,
      funds: 6500,
      science: 0,
      tech: ['basic'],
      design: { name: 'My first rocket', stages: [[]] },
      designs: [],
      contracts: [],
      done: [],
      milestones: {},
      archive: {},
      fleet: [],
      history: [],
      missions: 0,
      active: null,
      rollback: null,
      serial: 0,
      visits: 0,
      guide: 0,
      sound: false,
    };
  }
  const key = (mode, slot = 'auto') => 'orbital-frontier.v1.' + mode + '.' + slot;
  function save(a, slot = 'auto') {
    localStorage.setItem(key(a.mode, slot), JSON.stringify(a));
  }
  function load(mode, slot = 'auto') {
    const raw = localStorage.getItem(key(mode, slot));
    return raw ? validate(JSON.parse(raw), mode) : null;
  }
  function validate(a, mode) {
    function check(ok) {
      if (!ok) throw Error('This file is not a compatible agency save.');
    }
    function design(d, live = false) {
      check(
        d &&
          typeof d.name === 'string' &&
          d.name.length <= 80 &&
          Array.isArray(d.stages) &&
          d.stages.length > 0 &&
          d.stages.length <= 24,
      );
      for (const st of d.stages) {
        check(Array.isArray(st) && st.length <= 120);
        for (const p of st) {
          check(Object.hasOwn(OF.parts, live ? p.id : p));
          if (live) check(Number.isFinite(p.fuel) && p.fuel >= 0 && p.fuel < 1e7);
        }
      }
      if (live) {
        check(Object.hasOwn(B, d.body) && ['flight', 'pad', 'landed', 'lost'].includes(d.status));
        for (const k of [
          'x',
          'y',
          'vx',
          'vy',
          't',
          'angle',
          'ec',
          'heat',
          'throttle',
          'start',
          'maxAlt',
        ])
          check(Number.isFinite(d[k]));
        check(d.events && Array.isArray(d.samples));
        if (d.node)
          for (const k of ['time', 'pro', 'rad', 'dx', 'dy']) check(Number.isFinite(d.node[k]));
      }
    }
    check(a && a.version === 1 && a.mode === mode && ['career', 'sandbox'].includes(mode));
    for (const k of ['time', 'funds', 'science', 'missions', 'serial'])
      check(Number.isFinite(a[k]) && a[k] >= 0);
    for (const k of ['tech', 'designs', 'contracts', 'done', 'fleet', 'history'])
      check(Array.isArray(a[k]));
    check(a.milestones && a.archive);
    design(a.design);
    for (const d of a.designs) design(d);
    if (a.active) design(a.active, true);
    for (const v of a.fleet) design(v, true);
    if (a.rollback) {
      check(!a.rollback.rollback);
      validate(a.rollback, mode);
    }
    OF.stack.normalize(a.design);
    a.designs.forEach((d) => OF.stack.normalize(d));
    for (const v of [a.active, ...a.fleet].filter(Boolean)) {
      OF.stack.normalize(v);
      v.guidance = unlocked(a, 'guidance');
      if (!v.guidance) v.assist = 'Manual';
    }
    return a;
  }
  function unlocked(a, tech) {
    return a.mode === 'sandbox' || a.tech.includes(tech);
  }
  function checkDesign(a) {
    OF.stack.normalize(a.design);
    const s = F.create(a.design),
      perf = F.stats(s),
      issues = [],
      warnings = [];
    if (!F.has(s, 'crew') && !F.has(s, 'probe')) issues.push('Add a command module.');
    if (a.design.stages.some((st) => !st.length)) issues.push('Fill or remove empty stages.');
    if (!Number.isFinite(perf.twr) || perf.twr <= 1)
      issues.push('Liftoff needs a thrust-to-weight ratio above 1.');
    if (!a.design.stages[0].some((id) => OF.parts[id].crew || OF.parts[id].probe))
      issues.push('Fit a command module to the upper stage.');
    if (a.mode === 'career' && perf.cost > a.funds) issues.push('Insufficient launch funds.');
    if (!F.has(s, 'chute')) warnings.push('No parachute fitted.');
    if (!F.has(s, 'experiment')) warnings.push('No science instruments fitted.');
    const ids = a.design.stages.flat(),
      count = (key) => ids.filter((id) => OF.parts[id][key]).length;
    if (count('crew') + count('probe') > 1)
      warnings.push('Multiple command modules add unnecessary mass.');
    if (count('chute') > 1)
      warnings.push('Extra parachutes add mass. One canopy is sufficient for a small rocket.');
    for (const [i, stage] of a.design.stages.entries()) {
      const axial = stage.filter((id) => !OF.parts[id].side),
        engines = axial.filter((id) => OF.parts[id].thrust);
      const safety = OF.stack.safety(stage);
      if (safety) issues.push('Stage ' + (a.design.stages.length - i) + ': ' + safety);
      if (!engines.length && i > 0) issues.push('Each lower stage needs an engine below its decoupler.');
      if (stage.filter((id) => OF.parts[id].side && OF.parts[id].thrust).length > 1)
        issues.push('Only one symmetric booster pair fits on each stage.');
      if (stage.some((id) => !unlocked(a, OF.parts[id].tech)))
        issues.push('Research the technology for every installed part before launch.');
      if (axial.filter((id) => OF.parts[id].solid).length > 1)
        issues.push(
          'Stage ' + (i + 1) + ': solid motors cannot be stacked nozzle-to-nose. Use separate stages.',
        );
      if (engines.length && !OF.parts[axial.at(-1)].thrust)
        issues.push('Stage ' + (i + 1) + ': the engine nozzle must be at the bottom.');
      if (i > 0 && !stage.some((id) => OF.parts[id].separator))
        issues.push('Add a decoupler to each lower stage.');
      if (
        stage.some((id) => OF.parts[id].thrust && !OF.parts[id].solid) &&
        !stage.some((id) => OF.parts[id].fuel && !OF.parts[id].solid)
      )
        issues.push('Liquid engines need a tank in their stage.');
      if (axial.length > 10) warnings.push('Long stage: broadside airflow can cause tumbling.');
    }
    if (perf.twr > 4) warnings.push('High liftoff thrust. Expect strong aerodynamic loads.');
    return { s, perf, issues, warnings };
  }
  function launch(a) {
    const r = checkDesign(a);
    if (r.issues.length) return r.issues[0];
    a.rollback = null;
    a.rollback = F.clone(a);
    if (a.mode === 'career') a.funds -= r.perf.cost;
    a.missions++;
    a.active = F.create(a.design, a.time);
    a.active.id = ++a.serial;
    a.active.guidance = unlocked(a, 'guidance');
    a.active.ledger = {
      funds: a.funds,
      science: a.science,
      done: [...a.done],
      milestones: Object.keys(a.milestones),
      cost: r.perf.cost,
    };
    return '';
  }
  function list(a) {
    const index = a.done.filter((x) => String(x).startsWith('survey-')).length;
    const target = ['Luna', 'Minmus', 'Ares', 'Vesper', 'Rhea'][index % 5],
      alt = 25 + (index % 6) * 10;
    return [
      ...OF.contracts,
      [
        'survey-' + index,
        target + ' orbital survey',
        'Hold a bound orbit with periapsis above ' + alt + ' km at ' + target + '.',
        'lunaOrbit',
        13000 + index * 1200,
        12,
        'survey-' + index,
        target,
        alt,
      ],
    ];
  }
  function accept(a, id) {
    const c = list(a).find((c) => c[0] === id);
    if (!c || a.contracts.includes(id) || a.done.includes(id) || (c[3] && !a.milestones[c[3]])) return;
    a.contracts.push(id);
    a.funds += Math.floor(c[4] * 0.2);
  }
  function credit(a, s) {
    const messages = [];
    for (const [k, v] of Object.entries(s.events))
      if (v && !a.milestones[k]) {
        a.milestones[k] = true;
        if (OF.milestoneNames[k]) messages.push(OF.milestoneNames[k]);
      }
    for (const c of list(a))
      if (a.contracts.includes(c[0])) {
        let ok = s.events[c[6]];
        if (c.length > 7 && s.body === c[7]) {
          const o = O.elements(s);
          ok = o.energy < 0 && o.pe >= c[8] * 1000;
        }
        if (ok) {
          a.funds += c[4];
          a.science += c[5];
          a.done.push(c[0]);
          a.contracts = a.contracts.filter((id) => id !== c[0]);
          messages.push('Contract complete · ' + c[1]);
        }
      }
    return messages;
  }
  function env(s) {
    const b = B[s.body],
      alt = O.telemetry(s).alt;
    if (['pad', 'landed'].includes(s.status)) return 'surface';
    if (alt < b.atmosphere) return alt < b.atmosphere / 2 ? 'lower atmosphere' : 'upper atmosphere';
    return alt < 0.5 * b.radius ? 'low space' : 'high space';
  }
  function experiment(a, s, type) {
    if (!F.has(s, 'experiment') || s.status === 'lost') return 'No working instrument.';
    if (s.ec < 2) return 'Experiment needs 2 units of charge.';
    if (type === 'Surface sample' && !['landed', 'pad'].includes(s.status)) return 'Touch down first.';
    const region = env(s),
      key = [s.body, region, type].join(' / ');
    if (s.samples.some((x) => x.key === key))
      return 'A reading from this environment is already aboard.';
    const count = a.archive[key] || 0;
    s.ec -= 2;
    s.samples.push({ key, value: count ? 1 : s.body === 'Terra' ? 6 : 15, type });
    if (region.includes('atmosphere')) s.events.weather = true;
    return type + ' recorded · ' + region + '.';
  }
  function bank(a, s, factor) {
    let amount = 0;
    for (const entry of s.samples) {
      amount += Math.max(1, Math.round(entry.value * factor));
      a.archive[entry.key] = (a.archive[entry.key] || 0) + 1;
    }
    s.samples = [];
    a.science += amount;
    return amount;
  }
  function transmit(a, s) {
    if (!s.samples.length) return 'Record an experiment first.';
    if (!F.has(s, 'radio') || s.ec < 5) return 'Transmission needs an antenna and 5 charge.';
    s.ec -= 5;
    if (s.body === 'Luna') s.events.lunaData = true;
    return 'Transmitted data · +' + bank(a, s, 0.65) + ' science.';
  }
  function finish(a, action) {
    const s = a.active;
    let pay = 0,
      science = 0;
    if (action === 'recover') {
      if (s.body !== 'Terra' || !['landed', 'pad'].includes(s.status)) return false;
      s.events.recovered = F.has(s, 'crew') && s.maxAlt > 100;
      if (s.events.space) s.events.spaceReturn = true;
      if (s.events.lunaOrbit) s.events.lunarReturn = true;
      if (s.events.crewLanding && F.has(s, 'crew')) s.events.crewReturn = true;
      pay = Math.round(F.stats(s).cost * 0.68);
      science = bank(a, s, 1);
      a.funds += pay;
    }
    if (action === 'park') {
      if (s.status === 'lost') return false;
      if (satelliteStatus(s).every((x) => x.ok)) s.events.satellite = true;
      s.throttle = 0;
      s.auto = false;
      s.node = null;
      a.fleet.push(s);
    }
    credit(a, s);
    const ledger = s.ledger || {
      funds: a.funds - pay,
      science: a.science - science,
      done: [],
      milestones: [],
      cost: 0,
    };
    a.history.unshift({
      name: s.name,
      action,
      body: s.body,
      alt: s.maxAlt,
      time: s.t - s.start,
      pay,
      science,
      lunar: !!s.events.landing,
      reason: s.failure || '',
      contracts: a.done.filter((id) => !ledger.done.includes(id)),
      achievements: Object.keys(a.milestones).filter((id) => !ledger.milestones.includes(id)),
      earnedFunds: a.funds - ledger.funds,
      earnedScience: a.science - ledger.science,
      launchCost: ledger.cost,
    });
    a.time = s.t;
    a.active = null;
    a.rollback = null;
    return true;
  }
  function track(a, v) {
    const elapsed = Math.max(0, a.time - v.t);
    F.advance(v, elapsed);
  }
  function satelliteStatus(s) {
    const o = O.elements(s);
    return [
      {
        label: 'Terra orbit, periapsis and apoapsis 100–150 km',
        ok: s.body === 'Terra' && o.pe >= 100000 && o.ap <= 150000,
      },
      { label: 'Probe core', ok: F.has(s, 'probe') },
      { label: 'Radio link', ok: F.has(s, 'radio') },
      { label: 'Solar generation', ok: F.has(s, 'solar') },
      { label: 'Stored charge for eclipse', ok: s.ec >= 5 && F.capacity(s) >= 75 },
    ];
  }
  function research(a, id) {
    const t = OF.tech.find((k) => k[0] === id);
    if (!t || unlocked(a, id) || !t[3].every((p) => unlocked(a, p)) || a.science < t[2]) return false;
    a.science -= t[2];
    a.tech.push(id);
    return true;
  }
  return {
    fresh,
    save,
    load,
    validate,
    unlocked,
    checkDesign,
    launch,
    list,
    accept,
    credit,
    env,
    experiment,
    transmit,
    bank,
    finish,
    track,
    research,
    satelliteStatus,
  };
})();
