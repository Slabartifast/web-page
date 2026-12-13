'use strict';
OF.art = (() => {
  const P = OF.parts,
    B = OF.bodies,
    O = OF.orbits;
  const colors = { orange: '#f68049', mint: '#7acfaa', cyan: '#7ed2dc', dim: '#8999a5' };
  const TAU = Math.PI * 2;
  function surface(canvas) {
    const r = canvas.getBoundingClientRect(),
      d = Math.min(2, window.devicePixelRatio || 1),
      w = Math.round(r.width),
      h = Math.round(r.height);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    const c = canvas.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c, w, h };
  }
  function path(c, pts, fill, line) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (line) {
      c.strokeStyle = line;
      c.stroke();
    }
  }
  function line(c, x, y, xx, yy, color, width = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(xx, yy);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
    c.lineWidth = 1;
  }
  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function ellipse(c, x, y, rx, ry, fill, stroke) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function metal(c, w, dark = false) {
    const g = c.createLinearGradient(-w, 0, w, 0);
    (dark
      ? ['#232c35', '#707e85', '#46515b', '#242f3b', '#11171d']
      : ['#859299', '#e5e7de', '#d4d7ca', '#a3ada9', '#62737a']
    ).forEach((v, i) => g.addColorStop([0, 0.2, 0.49, 0.78, 1][i], v));
    return g;
  }
  function rib(c, y, w, h = 4) {
    rect(c, -w, y, 2 * w, h, metal(c, w, true));
    line(c, -w, y, w, y, '#aeb8b4', 0.65);
    line(c, -w, y + h, w, y + h, '#222931', 0.8);
  }
  function rivets(c, y, w) {
    for (let x = -w + 2; x < w; x += 5) {
      rect(c, x, y, 0.8, 0.85, '#39454b');
    }
  }
  function part(c, id, y, mini = false) {
    const p = P[id],
      h = p.height,
      w = 17;
    c.save();
    c.translate(0, y);
    if (id === 'chute') {
      path(
        c,
        [
          [-10, h],
          [-8, 7],
          [-3, 2],
          [2, 0],
          [7, 5],
          [10, h],
        ],
        metal(c, 10),
        '#495963',
      );
      rect(c, -8, 8, 16, 2, '#e98045');
      rib(c, h - 2, 10, 2);
    } else if (id === 'pod') {
      path(
        c,
        [
          [-10, 0],
          [10, 0],
          [18, h - 5],
          [17, h],
          [-17, h],
          [-18, h - 5],
        ],
        metal(c, 18),
        '#51616a',
      );
      path(
        c,
        [
          [-10, 2],
          [10, 2],
          [12, 10],
          [-12, 10],
        ],
        '#b65a35',
      );
      line(c, -10, 10, 11, 10, '#eaa377');
      path(
        c,
        [
          [-6, 15],
          [2, 14],
          [6, 23],
          [-7, 24],
        ],
        '#35434b',
        '#859599',
      );
      path(
        c,
        [
          [-5, 16],
          [1, 15],
          [4, 21],
          [-6, 22],
        ],
        '#253c4b',
      );
      line(c, -5, 17, 1, 16, '#92c5ce', 1.3);
      line(c, 10, 15, 14, h - 6, '#7b8988');
      line(c, -12, 18, -15, 34, '#b4beb8');
      rib(c, h - 5, 18, 5);
      rivets(c, h - 8, 16);
    } else if (id === 'solid' || p.category === 'Fuel') {
      const casing = id === 'solid' ? h - 13 : h;
      path(
        c,
        [
          [-16, 0],
          [16, 0],
          [18, 4],
          [18, casing - 3],
          [16, casing],
          [-16, casing],
          [-18, casing - 3],
          [-18, 4],
        ],
        metal(c, w),
        '#4a5862',
      );
      rib(c, 1, 18, 4);
      rib(c, casing - 5, 18, 4);
      rect(c, -17, 9, 34, 7, '#bc603c');
      rect(c, -10, 9, 7, 7, '#df8252');
      rect(c, 11, 9, 6, 7, '#a14e33');
      for (let x = -15; x <= 16; x += 5) {
        line(c, x, 19, x, casing - 7, 'rgba(54,70,74,.17)', 0.55);
      }
      line(c, -18, casing * 0.54, 18, casing * 0.54, '#6f7d80', 0.8);
      rivets(c, casing * 0.54 + 1, 17);
      rect(c, 8, 18, 2, casing - 27, '#758684');
      line(c, 10, 18, 10, casing - 9, '#d4d7cb', 0.8);
      if (!mini && casing > 34) {
        c.save();
        c.translate(-2, casing * 0.45 + 1);
        c.rotate(-Math.PI / 2);
        c.font = 'bold 4px monospace';
        c.fillStyle = '#39484e';
        c.fillText('O F A', -5, 0);
        c.restore();
      }
      if (id === 'solid') {
        const fin = [
          [-16, casing - 26],
          [-20, casing - 23],
          [-30, casing + 5],
          [-30, casing + 9],
          [-16, casing + 2],
        ];
        path(c, fin, '#959f9b', '#394853');
        path(
          c,
          fin.map(([x, y]) => [-x, y]),
          '#677779',
          '#394853',
        );
        path(
          c,
          [
            [-30, casing + 4],
            [-17, casing - 6],
            [-17, casing + 1],
            [-30, casing + 9],
          ],
          '#d47543',
        );
        path(
          c,
          [
            [30, casing + 4],
            [17, casing - 6],
            [17, casing + 1],
            [30, casing + 9],
          ],
          '#a85639',
        );
        path(
          c,
          [
            [-9, casing],
            [9, casing],
            [13, h],
            [-13, h],
          ],
          metal(c, 13, true),
          '#263038',
        );
        ellipse(c, 0, h, 13, 2.3, '#202730', '#63717a');
      }
    } else if (p.thrust) {
      rib(c, 0, 17, 4);
      for (const x of [-9, 1, 9]) {
        line(c, x, 4, x - 3, h * 0.5, '#b4a591', 2.7);
      }
      path(
        c,
        [
          [-6, 7],
          [6, 7],
          [9, h * 0.7],
          [14, h - 1],
          [-14, h - 1],
          [-9, h * 0.7],
        ],
        metal(c, 14, true),
        '#57656b',
      );
      for (let i = 12; i < h - 2; i += 3) line(c, -4 - i / 4, i, 4 + i / 4, i, '#827d71');
      ellipse(c, 0, h, 14, 2, '#22272c', '#7e807b');
    } else {
      const width = id === 'port' ? 12 : 17;
      rect(
        c,
        -width,
        0,
        width * 2,
        h,
        metal(c, width, id === 'shield' || id === 'ring' || id === 'battery'),
      );
      rib(c, 0, width, 2);
      rib(c, h - 3, width, 3);
      if (id === 'adapter' || id === 'ring') {
        rect(c, -17, 3, 34, 4, '#b67447');
        for (let x = -16; x < 15; x += 8)
          path(
            c,
            [
              [x, 3],
              [x + 3, 3],
              [x + 1, 7],
              [x - 2, 7],
            ],
            '#4f4f49',
          );
      }
      if (id === 'probe') rect(c, -7, 5, 14, 4, '#435769');
    }
    c.restore();
  }
  function side(c, id, y) {
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.translate(16, y);
      if (id === 'legs') {
        line(c, 0, -8, 12, 16, '#a4b0b1', 2);
        line(c, 2, 3, 12, 16, '#727f81', 1.4);
        rect(c, 8, 15, 9, 2, '#d17c4e');
      } else if (id === 'solar') {
        rect(c, 0, -1, 8, 2, '#89969d');
        rect(c, 7, -7, 23, 14, '#436382');
        for (let i = 9; i < 30; i += 4) line(c, i, -7, i, 7, '#92a5a4', 0.6);
        line(c, 7, 0, 30, 0, '#a7b1af', 0.5);
      } else if (id === 'radio') {
        line(c, 1, 0, 10, -18, '#a6ada9', 1);
        ellipse(c, 10, -18, 1.5, 1.5, '#ec8c59');
      } else if (id === 'radial') {
        c.translate(6, -25);
        c.scale(0.48, 0.58);
        part(c, 'solid', 0);
      } else {
        rect(c, -1, -4, 4, 10, metal(c, 4, true));
        rect(c, 0, -2, 3, 3, '#e39b5e');
      }
      c.restore();
    }
  }
  function layout(stages) {
    const sections = [];
    let height = 0;
    for (const [index, group] of stages.entries()) {
      const ids = group.map((p) => (typeof p === 'string' ? p : p.id)),
        start = height;
      for (const id of ids)
        if (!P[id].side) {
          sections.push({ id, y: height, index });
          height += P[id].height;
        }
      for (const [i, id] of ids.filter((id) => P[id].side).entries())
        sections.push({ id, y: start + (height - start) * (0.54 + 0.12 * (i % 3)), index });
    }
    return { sections, height: Math.max(1, height) };
  }
  function rocket(c, stages, x, y, scale, rotation = 0, fire = 0, chute = false) {
    const a = layout(stages);
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(scale, scale);
    c.translate(0, -a.height / 2);
    if (fire) {
      const h = (18 + 30 * fire) * (1 + 0.14 * Math.sin(performance.now() * 0.04)),
        g = c.createLinearGradient(0, a.height, 0, a.height + h);
      g.addColorStop(0, '#fff9c6');
      g.addColorStop(0.25, '#ffad5e');
      g.addColorStop(1, '#fa632100');
      path(
        c,
        [
          [-10, a.height],
          [10, a.height],
          [5, a.height + h * 0.62],
          [0, a.height + h],
          [-5, a.height + h * 0.6],
        ],
        g,
      );
    }
    a.sections.forEach((p) => (P[p.id].side ? side(c, p.id, p.y) : part(c, p.id, p.y)));
    if (chute) {
      for (const x of [-55, -28, 0, 28, 55]) line(c, x, -61, 0, 3, '#c8d4d2', 0.8);
      c.beginPath();
      c.ellipse(0, -61, 55, 35, 0, Math.PI, TAU);
      c.fillStyle = '#e68650';
      c.fill();
      for (const x of [-32, 0, 32]) {
        c.beginPath();
        c.moveTo(0, -95);
        c.quadraticCurveTo(x, -91, x, -61);
        c.strokeStyle = '#c6b79f';
        c.stroke();
      }
    }
    c.restore();
    return a;
  }
  function label(c, t, x, y, color = '#92a3ab', size = 10) {
    c.font = size + 'px "Consolas",monospace';
    c.fillStyle = color;
    c.fillText(t, x, y);
  }
  function blueprint(canvas, d, zoom, labels = true) {
    const { c, w, h } = surface(canvas);
    if (!w || !h) return;
    const l = layout(d.stages),
      scale = Math.min((h - 125) / l.height, w / 165, 2.65) * zoom;
    const x = w * 0.49,
      y = h * 0.5 + 9;
    // Registration grid and floor projection.
    const g = c.createRadialGradient(x, y, 8, x, y, Math.max(w, h) * 0.72);
    g.addColorStop(0, '#20333d');
    g.addColorStop(0.65, '#14212b');
    g.addColorStop(1, '#101921');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const grid = 22;
    for (let i = x % grid; i < w; i += grid) line(c, i, 0, i, h, '#8caabd0d');
    for (let i = y % grid; i < h; i += grid) line(c, 0, i, w, i, '#8caabd0d');
    for (let i = x % (grid * 4); i < w; i += grid * 4)
      for (let j = y % (grid * 4); j < h; j += grid * 4) {
        line(c, i - 2.5, j, i + 2.5, j, '#7693a13c');
        line(c, i, j - 2.5, i, j + 2.5, '#7693a13c');
      }
    c.setLineDash([4, 6]);
    line(c, x, 30, x, h - 22, '#8398a342');
    c.setLineDash([]);
    for (let i = 45; i < h - 24; i += 10) line(c, 8, i, i % 50 === 45 ? 18 : 13, i, '#9cafb553');
    const base = y + (l.height * scale) / 2;
    const pad = () => {
      c.save();
      c.translate(x, base + 5);
      c.scale(scale, scale * 0.28);
      for (const r of [32, 40, 49]) ellipse(c, 0, 0, r, r, null, '#718d9952');
      c.restore();
    };
    pad();
    rocket(c, d.stages, x, y, scale);
    if (labels && w > 340) {
      const items = l.sections.filter((p) => !P[p.id].side && P[p.id].height >= 22);
      for (const [i, p] of items
        .filter((_, i, a) => a.length < 4 || i === 0 || i === a.length - 1)
        .entries()) {
        const side = i % 2 ? -1 : 1,
          sy = y + (p.y + P[p.id].height * 0.5 - l.height / 2) * scale,
          sx = x + side * 18 * scale;
        const end = x + side * Math.min(w * 0.32, 125),
          jy = sy + (side > 0 ? -15 : 16);
        line(c, sx, sy, sx + side * 13, sy, '#809ca58c');
        line(c, sx + side * 13, sy, sx + side * 23, jy, '#809ca58c');
        line(c, sx + side * 23, jy, end, jy, '#809ca58c');
        ellipse(c, sx, sy, 2, 2, '#eaa273');
        c.textAlign = side > 0 ? 'right' : 'left';
        label(c, P[p.id].name.toUpperCase(), end, jy - 5, '#b5c1c4', 9);
        c.textAlign = 'left';
      }
    }
    label(c, 'X', w - 23, h - 16, '#778b94', 9);
    line(c, w - 47, h - 20, w - 28, h - 20, '#8195a2');
    line(c, w - 47, h - 20, w - 47, h - 37, '#8195a2');
    label(c, 'Y', w - 50, h - 40, '#778b94', 9);
  }
  function thumbnail(canvas, id) {
    const { c, w, h } = surface(canvas);
    if (!w || !h) return;
    const p = P[id],
      scale = Math.min((h - 8) / (p.height || 27), (w - 9) / 42, 1.3);
    c.translate(w / 2, h / 2);
    c.scale(scale, scale);
    if (p.side) {
      if (id === 'thermo') {
        rect(c, -3, -14, 6, 26, '#bac3bf');
        rect(c, -1, -10, 2, 20, '#cf794e');
        ellipse(c, 0, 12, 4, 4, '#e38b56');
      } else side(c, id, 0);
    } else part(c, id, -p.height / 2, true);
  }
  function stars(c, w, h, alpha = 1) {
    for (let i = 0; i < 165; i++) {
      const r = (n) => Math.abs(Math.sin(n * 83.135) * 32873.37) % 1;
      const x = r(i + 1) * w,
        y = r(i + 472) * h,
        bright = r(i + 341);
      rect(
        c,
        x,
        y,
        bright > 0.94 ? 1.8 : 1,
        bright > 0.94 ? 1.8 : 1,
        'rgba(213,228,235,' + (0.2 + bright * 0.63) * alpha + ')',
      );
    }
  }
  function landscape(canvas, s, zoom, flightFX) {
    const { c, w, h } = surface(canvas),
      v = O.telemetry(s),
      b = B[s.body];
    const air = Math.max(0, 1 - v.alt / (b.atmosphere || 12000));
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a101b');
    g.addColorStop(0.62, air > 0.15 ? '#254052' : '#101c2c');
    g.addColorStop(1, air > 0.15 ? '#9c8073' : '#203342');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    stars(c, w, h, 1 - air * 0.65);
    const ground = h * 0.82 + Math.log1p(Math.max(0, v.alt) / 450) * h * 0.14;
    if (v.alt > 13000 && v.alt < b.radius * 5) {
      const horizon = h * (0.75 + Math.min(0.29, Math.log1p(v.alt / b.radius) * 0.3)),
        curve = h * 0.12;
      c.beginPath();
      c.moveTo(-4, horizon + curve);
      c.quadraticCurveTo(w / 2, horizon - curve, w + 4, horizon + curve);
      c.lineTo(w + 4, h);
      c.lineTo(-4, h);
      c.closePath();
      const limb = c.createLinearGradient(0, horizon, 0, h);
      limb.addColorStop(0, b.color);
      limb.addColorStop(0.08, s.body === 'Terra' ? '#3d6c82' : '#535661');
      limb.addColorStop(1, '#23333e');
      c.fillStyle = limb;
      c.fill();
      if (b.atmosphere) {
        c.beginPath();
        c.moveTo(-4, horizon + curve);
        c.quadraticCurveTo(w / 2, horizon - curve, w + 4, horizon + curve);
        c.strokeStyle = '#acd5dcaa';
        c.lineWidth = 2;
        c.stroke();
        c.lineWidth = 1;
      }
    }
    if (ground < h * 1.6) {
      for (let band = 0; band < 3; band++) {
        const points = [[0, h + 1]],
          base = ground - 38 + band * 23,
          offset = v.angle * 2800;
        for (let x = 0; x <= w + 5; x += 5) {
          const k = x + offset;
          points.push([
            x,
            base +
              (Math.sin(k * 0.006 + band * 2) +
                0.53 * Math.sin(k * 0.021 + band) +
                0.21 * Math.sin(k * 0.052)) *
                ((2 - band) * 14 + 3),
          ]);
        }
        points.push([w + 5, h + 1]);
        path(c, points, ['#45545f', '#314450', s.body === 'Terra' ? '#263c42' : '#353d45'][band]);
      }
      if (s.body === 'Terra' && Math.abs(v.angle) < 0.004) {
        const px = w / 2 - v.angle * 170000;
        rect(c, px - 54, ground - 2, 108, 5, '#687071');
        rect(c, px - 55, ground + 4, 110, 3, '#232b33');
        const tx = px - 55;
        for (const side of [0, 12]) line(c, tx + side, ground - 61, tx + side, ground, '#606a6c', 2);
        for (let i = 0; i < 4; i++) {
          const yy = ground - i * 15;
          line(c, tx, yy, tx + 12, yy - 15, '#718082', 1);
          line(c, tx + 12, yy, tx, yy - 15, '#718082', 1);
        }
        line(c, tx, ground - 61, tx + 30, ground - 61, '#8b9590', 2);
        ellipse(c, tx + 1, ground - 63, 1.6, 1.6, '#ebac6c');
        rect(c, px - 122, ground - 10, 37, 12, '#414e55');
        rect(c, px - 119, ground - 13, 31, 3, '#637077');
        for (let i = 0; i < 4; i++) rect(c, px - 118 + i * 7, ground - 7, 4, 3, '#c0a780');
      }
      if (s.body === 'Terra' && v.alt < 15000) {
        const sea = ground + 27;
        rect(c, 0, sea, w, Math.max(0, h - sea), '#293d46');
        for (let i = 0; i < 45; i++) {
          const xx = (i * 97.1) % w,
            yy = sea + 5 + ((i * 37) % 83);
          line(c, xx, yy, xx + 6 + (i % 12), yy, '#799ca320');
        }
      }
    }
    const factor = Math.min(1.8, (h * 0.33) / layout(s.stages).height) * zoom;
    const x = w / 2,
      y = Math.max(
        h * 0.49,
        ground - (layout(s.stages).height * factor) / 2 - 3 - Math.max(0, v.alt) * 2.2,
      );
    if (s.status !== 'lost') {
      rocket(
        c,
        s.stages,
        x,
        y,
        factor,
        s.angle - v.angle,
        OF.flight.powered(s) ? Math.max(0.4, s.throttle) : 0,
        s.chute,
      );
      if (flightFX && performance.now() - flightFX.time < 1600) {
        const t = (performance.now() - flightFX.time) / 1000;
        rocket(c, [flightFX.stage], x - 15 * t, y + 40 + 80 * t * t, factor, 0.5 * t);
      }
      if (s.heat > 850) {
        const a = c.createRadialGradient(x, y, 2, x, y, 75);
        a.addColorStop(0, '#ff753b44');
        a.addColorStop(1, '#ff753b00');
        c.fillStyle = a;
        c.fillRect(x - 75, y - 75, 150, 150);
      }
    } else {
      for (let i = 0; i < 12; i++)
        rect(
          c,
          x + Math.sin(i * 39) * 35,
          Math.min(ground, y + 60) + Math.cos(i * 45) * 4,
          5,
          3,
          '#87634d',
        );
    }
    return { w, h };
  }
  function navball(canvas, s) {
    const { c, w, h } = surface(canvas),
      r = Math.min(w, h) * 0.44,
      x = w / 2,
      y = h / 2;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.clip();
    rect(c, -r, -r, 2 * r, 2 * r, '#477080');
    const local = s.angle - O.telemetry(s).angle;
    c.rotate(-local);
    rect(c, -r, 0, 2 * r, r, '#856044');
    for (let i = -2; i <= 2; i++) {
      const z = i * r * 0.26;
      line(c, -r * 0.35, z, r * 0.35, z, '#c9d3ca', 0.8);
    }
    line(c, -r, 0, r, 0, '#d6dacc');
    c.rotate(local);
    const pro = Math.atan2(s.vy, s.vx) - s.angle;
    if (Math.hypot(s.vx, s.vy) > 1)
      ellipse(c, Math.sin(pro) * r * 0.68, -Math.cos(pro) * r * 0.68, 3, 3, null, '#b3e588');
    if (s.node && Math.hypot(s.node.dx, s.node.dy) > 0) {
      const n = Math.atan2(s.node.dy, s.node.dx) - s.angle,
        x = Math.sin(n) * r * 0.78,
        y = -Math.cos(n) * r * 0.78;
      path(
        c,
        [
          [x, y - 3.5],
          [x + 3.5, y],
          [x, y + 3.5],
          [x - 3.5, y],
        ],
        '#f9b36c',
        '#3d312a',
      );
    }
    line(c, -13, 0, -4, 0, '#ffbc75', 2);
    line(c, 4, 0, 13, 0, '#ffbc75', 2);
    ellipse(c, 0, 0, 2, 2, '#ffbc75');
    c.restore();
    ellipse(c, x, y, r, r, null, '#8c989c');
  }
  return {
    surface,
    blueprint,
    thumbnail,
    landscape,
    navball,
    rocket,
    stars,
    label,
    line,
    ellipse,
    rect,
    colors,
    layout,
  };
})();
