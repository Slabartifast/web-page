'use strict';
OF.map = (() => {
  const A = OF.art,
    B = OF.bodies,
    O = OF.orbits;
  function draw(canvas, s, view, pred, plan, target, fleet) {
    const { c, w, h } = A.surface(canvas),
      b = B[s.body],
      scale = Math.min(w, h) / view.span;
    const ox = w / 2 + view.panX,
      oy = h / 2 + view.panY;
    // Positive orbital longitude is drawn counterclockwise.
    const screen = (x, y) => [ox + x * scale, oy - y * scale];
    const circle = (x, y, r, stroke, dash = []) => {
      const [px, py] = screen(x, y);
      if (r * scale > 2e6) return;
      c.setLineDash(dash);
      A.ellipse(c, px, py, r * scale, r * scale, null, stroke);
      c.setLineDash([]);
    };
    A.rect(c, 0, 0, w, h, '#0c151f');
    A.stars(c, w, h, 0.77);
    for (let x = ox % 60; x < w; x += 60) A.line(c, x, 0, x, h, '#849ba00c');
    for (let y = oy % 60; y < h; y += 60) A.line(c, 0, y, w, y, '#849ba00c');
    function globe(id, x, y) {
      const planet = B[id],
        [px, py] = screen(x, y),
        r = Math.max(2.6, planet.radius * scale);
      if (px + r < 0 || py + r < 0 || px - r > w || py - r > h || r > 1e6) return;
      const g = c.createRadialGradient(px - r * 0.35, py - r * 0.35, 0, px, py, r);
      g.addColorStop(0, planet.color);
      g.addColorStop(0.55, planet.color + 'bd');
      g.addColorStop(1, '#172634');
      A.ellipse(c, px, py, r, r, g, planet.color + '99');
      if (r > 20) {
        c.save();
        c.beginPath();
        c.arc(px, py, r, 0, 2 * Math.PI);
        c.clip();
        if (id === 'Terra') {
          for (const [dx, dy, size, seed] of [
            [-0.47, -0.32, 0.48, 2],
            [0.04, 0.25, 0.4, 5],
            [0.73, -0.15, 0.48, 8],
            [-0.65, 0.78, 0.28, 13],
          ]) {
            c.beginPath();
            for (let j = 0; j < 64; j++) {
              const t = (j * Math.PI) / 32,
                k =
                  size *
                  (1 +
                    0.23 * Math.sin(3 * t + seed) +
                    0.15 * Math.cos(6 * t - seed) +
                    0.07 * Math.sin(12 * t + seed));
              const xx = px + r * (dx + Math.cos(t) * k),
                yy = py + r * (dy + Math.sin(t) * k * 0.73);
              if (j) c.lineTo(xx, yy);
              else c.moveTo(xx, yy);
            }
            c.closePath();
            c.fillStyle = '#82998796';
            c.fill();
            c.strokeStyle = '#c5d3bd40';
            c.stroke();
          }
          for (let i = 0; i < 11; i++) {
            const dy = Math.sin(i * 36) * r * 0.86,
              dx = Math.cos(i * 24) * r * 0.8;
            c.beginPath();
            c.moveTo(px + dx - r * 0.24, py + dy);
            c.quadraticCurveTo(px + dx, py + dy - r * 0.12, px + dx + r * 0.36, py + dy - r * 0.04);
            c.strokeStyle = '#dfede331';
            c.lineWidth = r * 0.018;
            c.stroke();
          }
          c.lineWidth = 1;
        } else
          for (let i = 0; i < 14; i++) {
            const k = Math.sin(i * 122.2),
              xx = px + Math.cos(i * 27) * r * 0.85,
              yy = py + k * r * 0.8;
            A.ellipse(c, xx, yy, r * (0.05 + 0.08 * Math.abs(k)), r * 0.04, '#36394233', '#c1d5bf26');
          }
        c.restore();
      }
      if (planet.atmosphere) circle(x, y, planet.radius + planet.atmosphere, '#84c8d15a');
      A.label(
        c,
        id.toUpperCase(),
        px + (r > 34 ? -r * 0.2 : r + 5),
        py + (r > 34 ? r * 0.4 : 3),
        planet.color,
        10,
      );
    }
    for (const p of Object.values(B)) {
      const pos = O.inFrame(p.id, s.body, s.t);
      if (p.parent) {
        const parent = O.inFrame(p.parent, s.body, s.t);
        circle(parent.x, parent.y, p.distance, '#6b85913c');
      }
      if (p.id === target || p.parent === s.body)
        if (Number.isFinite(p.soi)) circle(pos.x, pos.y, p.soi, '#8bbe9d66', [3, 5]);
      globe(p.id, pos.x, pos.y);
    }
    function trace(data, color, dash = []) {
      if (!data?.length) return;
      c.beginPath();
      c.setLineDash(dash);
      c.strokeStyle = color;
      c.lineWidth = 1.7;
      data.forEach((pt, i) => {
        const [x, y] = screen(pt.x, pt.y);
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.stroke();
      c.setLineDash([]);
      c.lineWidth = 1;
    }
    trace(pred?.data, '#83d8df');
    const conic = O.elements(s);
    function marker(x, y, txt, color) {
      const [px, py] = screen(x, y);
      A.ellipse(c, px, py, 3.1, 3.1, '#101921', color);
      A.label(c, txt, px + 6, py - 5, color);
    }
    if (s.status === 'flight')
      for (const [label, alt, theta] of [
        ['Pe', conic.pe, conic.omega],
        ['Ap', conic.ap, conic.omega + Math.PI],
      ]) {
        if (Number.isFinite(alt) && alt >= 0)
          marker(
            (b.radius + alt) * Math.cos(theta),
            (b.radius + alt) * Math.sin(theta),
            label,
            '#8dd3dc',
          );
      }
    if (plan) {
      trace(plan.result.data, '#f8ab70', [5, 3]);
      const point = plan.result.data[0];
      marker(point.x, point.y, 'NODE', '#ffb273');
      const near = plan.result.closest,
        pt = O.inFrame(target, s.body, near.t);
      circle(pt.x, pt.y, B[target].soi, '#b6d6838c', [5, 3]);
      marker(pt.x, pt.y, target + ' at approach', '#b6d683');
    }
    for (const craft of fleet) {
      const p = O.inFrame(craft.body, s.body, s.t);
      marker(p.x + craft.x, p.y + craft.y, craft.name, '#a0b8cf');
    }
    const [cx, cy] = screen(s.x, s.y);
    A.ellipse(c, cx, cy, 5, 5, '#f3f6e9', '#0a151d');
    A.label(c, s.name, cx + 9, cy + 15, '#e5ece3');
    let bar = 10 ** Math.floor(Math.log10(80 / scale));
    A.line(c, 18, h - 18, 18 + bar * scale, h - 18, '#8ca4af', 2);
    A.label(c, bar >= 1000 ? bar / 1000 + ' km' : bar + ' m', 18, h - 25, '#9baeb6', 10);
    return { screen, scale };
  }
  return { draw };
})();
