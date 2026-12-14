'use strict';
OF.builder = (() => {
  const U = UI,
    F = OF.flight,
    P = OF.parts;
  function commit(parts) {
    U.state.a.design.stages = OF.stack.split(parts);
    U.state.stage = Math.max(0, Math.min(U.state.stage, U.state.a.design.stages.length - 1));
    U.persist();
    const scroll = window.scrollY;
    U.render();
    window.scrollTo(0, scroll);
  }
  const remember = U.rememberBuild;
  function move(from, to) {
    const parts = U.state.a.design.stages.flat();
    if (from === to || to === from + 1) return;
    remember();
    const [p] = parts.splice(from, 1);
    parts.splice(to > from ? to - 1 : to, 0, p);
    commit(parts);
  }
  function mount(root) {
    const a = U.state.a,
      parts = a.design.stages.flat();
    let stage = 0;
    root.innerHTML =
      '<div class="panelTitle">Vehicle stack · nose to tail</div><p class="smallnote">Drag the grip to move any part or decoupler. A decoupler separates the hardware below it. The bottom stage ignites first.</p><div class="btnrow">' +
      U.btn('Rename vehicle', 'stack') +
      U.btn('Undo edit', 'undoBuild', '', '', !U.state.undo?.length) +
      (OF.agency.unlocked(a, 'liquid') ? U.btn('+ Decoupler layer', 'addStage') : '') +
      '</div><p class="smallnote">' +
      F.stats(F.create(a.design))
        .stages.map((st, i) => 'S' + (i + 1) + ' · ' + Math.round(st.dv) + ' m/s')
        .join(' → ') +
      '<br>Space ignites S1. Each later press detaches the spent bottom stage at its decoupler and ignites the next.</p>' +
      '<div class="stackRows">' +
      parts
        .map((id, i) => {
          if (P[id].separator && i) stage++;
          const number = a.design.stages.length - stage;
          return (
            '<div class="stackRow ' +
            (P[id].separator ? 'separatorRow ' : '') +
            (stage === U.state.stage ? 'selected' : '') +
            '" data-index="' +
            i +
            '" data-stage="' +
            stage +
            '"><button class="dragGrip" aria-label="Drag ' +
            P[id].name +
            '" title="Drag to reorder">⠿</button>' +
            U.btn(
              U.esc(P[id].separator ? 'Decoupler · detaches S' + number : P[id].name),
              'inspectInstalled',
              i,
              'partName',
            ) +
            '<span class="stackNumber">S' +
            number +
            '</span>' +
            U.btn('↑', 'stackMove', i + '/-1', '', i === 0) +
            U.btn('↓', 'stackMove', i + '/1', '', i === parts.length - 1) +
            U.btn('×', 'stackRemove', i) +
            '</div>'
          );
        })
        .join('') +
      '</div>' +
      (!parts.length
        ? '<p class="band">Start with a capsule, a parachute, one solid motor and a thermometer. Read each part before adding it.</p>'
        : '') +
      '<p class="smallnote">Selected attachment group · Stage ' +
      (a.design.stages.length - U.state.stage) +
      '. Click a row to select its group.</p>';
    let drag = null;
    root.querySelectorAll('.stackRow').forEach((row) => {
      row
        .querySelector('[data-act="stackRemove"]')
        .setAttribute('aria-label', 'Remove ' + P[parts[Number(row.dataset.index)]].name);
      row.onclick = (e) => {
        if (e.target.closest('button')) return;
        U.state.stage = Number(row.dataset.stage);
        U.render();
      };
      const grip = row.querySelector('.dragGrip');
      grip.onpointerdown = (e) => {
        e.preventDefault();
        grip.setPointerCapture(e.pointerId);
        drag = {
          from: Number(row.dataset.index),
          to: Number(row.dataset.index),
          x: e.clientX,
          y: e.clientY,
          moved: false,
        };
        row.classList.add('dragging');
      };
      grip.onpointermove = (e) => {
        if (!drag) return;
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
        const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.stackRow');
        root
          .querySelectorAll('.dropBefore,.dropAfter')
          .forEach((r) => r.classList.remove('dropBefore', 'dropAfter'));
        if (target && root.contains(target)) {
          const box = target.getBoundingClientRect(),
            after = e.clientY > box.y + box.height / 2;
          drag.to = Number(target.dataset.index) + (after ? 1 : 0);
          target.classList.add(after ? 'dropAfter' : 'dropBefore');
        }
        if (e.clientY > innerHeight - 55) window.scrollBy(0, 14);
        if (e.clientY < 65) window.scrollBy(0, -14);
      };
      grip.onpointerup = () => {
        if (!drag) return;
        const done = drag;
        drag = null;
        root
          .querySelectorAll('.dragging,.dropBefore,.dropAfter')
          .forEach((r) => r.classList.remove('dragging', 'dropBefore', 'dropAfter'));
        if (done.moved) move(done.from, done.to);
      };
      grip.onpointercancel = () => {
        drag = null;
        row.classList.remove('dragging');
      };
    });
  }
  Object.assign(U.state.actions, {
    inspectInstalled: (i) => {
      let group = 0;
      const parts = U.state.a.design.stages.flat();
      for (let n = 1; n <= Number(i); n++) if (P[parts[n]].separator) group++;
      U.state.stage = group;
      U.state.actions.partInfo(parts[i]);
    },
    stackMove: (arg) => {
      const [i, delta] = arg.split('/').map(Number);
      move(i, delta < 0 ? i - 1 : i + 2);
    },
    stackRemove: (i) => {
      const parts = U.state.a.design.stages.flat();
      remember();
      parts.splice(Number(i), 1);
      commit(parts);
    },
    addStage: () => {
      if (!OF.agency.unlocked(U.state.a, 'liquid')) return;
      if (U.state.a.design.stages.length >= 24) return U.toast('Stage limit reached.');
      remember();
      const parts = U.state.a.design.stages.flat();
      parts.push('ring');
      U.state.stage = OF.stack.split(parts).length - 1;
      commit(parts);
    },
  });
  return { mount, commit, move };
})();
