(function attachNavigationGeometry(global) {
  // Building collision uses occupied tiles, not the decorative sprite radius.
  function obstacleRect(item, gridSize) {
    if (Number.isFinite(item.gridCol) && Number.isFinite(item.gridRow)) {
      return { x: item.gridCol * gridSize, y: item.gridRow * gridSize,
        w: (item.footprintCols || 1) * gridSize, h: (item.footprintRows || 1) * gridSize };
    }
    if (item.w && item.h) return { x: item.x - item.w / 2, y: item.y - item.h / 2, w: item.w, h: item.h };
    return null;
  }

  function targetDistance(x, y, target, gridSize) {
    const rect = target.ref && obstacleRect(target.ref, gridSize);
    if (rect) return Math.hypot(x - Math.max(rect.x, Math.min(rect.x + rect.w, x)),
      y - Math.max(rect.y, Math.min(rect.y + rect.h, y)));
    return Math.max(0, Math.hypot(x - target.x, y - target.y) - (target.radius || 0));
  }

  function pointRectDistance(x, y, rect) {
    return Math.hypot(x - Math.max(rect.x, Math.min(rect.x + rect.w, x)),
      y - Math.max(rect.y, Math.min(rect.y + rect.h, y)));
  }

  function segmentRectDistance(a, b, rect) {
    const dx = b.x - a.x, dy = b.y - a.y;
    let lo = 0, hi = 1;
    for (const [origin, delta, min, max] of [[a.x, dx, rect.x, rect.x + rect.w], [a.y, dy, rect.y, rect.y + rect.h]]) {
      if (delta === 0) { if (origin < min || origin > max) { lo = 2; break; } }
      else {
        const t0 = (min - origin) / delta, t1 = (max - origin) / delta;
        lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      }
    }
    if (lo <= hi) return 0;
    let best = Math.min(pointRectDistance(a.x, a.y, rect), pointRectDistance(b.x, b.y, rect));
    const length2 = dx * dx + dy * dy;
    for (const x of [rect.x, rect.x + rect.w]) for (const y of [rect.y, rect.y + rect.h]) {
      const t = length2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length2)) : 0;
      best = Math.min(best, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    }
    return best;
  }

  function isSegmentOpen(a, b, radius, gridSize, width, height, isCellBlocked) {
    if (Math.min(a.x, b.x) < radius || Math.min(a.y, b.y) < radius ||
        Math.max(a.x, b.x) > width - radius || Math.max(a.y, b.y) > height - radius) return false;
    const c0 = Math.floor((Math.min(a.x, b.x) - radius) / gridSize);
    const c1 = Math.floor((Math.max(a.x, b.x) + radius) / gridSize);
    const r0 = Math.floor((Math.min(a.y, b.y) - radius) / gridSize);
    const r1 = Math.floor((Math.max(a.y, b.y) + radius) / gridSize);
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
      if (isCellBlocked(col, row) && segmentRectDistance(a, b,
        { x: col * gridSize, y: row * gridSize, w: gridSize, h: gridSize }) < radius - 1e-7) return false;
    }
    return true;
  }

  // Cooperative counterpart for planning. Physical movement keeps the synchronous test.
  function* segmentOpenSteps(a, b, radius, gridSize, width, height, isCellBlocked) {
    if (Math.min(a.x, b.x) < radius || Math.min(a.y, b.y) < radius ||
        Math.max(a.x, b.x) > width - radius || Math.max(a.y, b.y) > height - radius) return false;
    const c0 = Math.floor((Math.min(a.x, b.x) - radius) / gridSize);
    const c1 = Math.floor((Math.max(a.x, b.x) + radius) / gridSize);
    const r0 = Math.floor((Math.min(a.y, b.y) - radius) / gridSize);
    const r1 = Math.floor((Math.max(a.y, b.y) + radius) / gridSize);
    let chunk = 0;
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
      if (isCellBlocked(col, row) && segmentRectDistance(a, b,
        { x: col * gridSize, y: row * gridSize, w: gridSize, h: gridSize }) < radius - 1e-7) return false;
      if (++chunk === 8) { chunk = 0; yield; }
    }
    return true;
  }
  global.TowerDefenseNavigationGeometry = { obstacleRect, targetDistance, segmentRectDistance, isSegmentOpen, segmentOpenSteps };
})(typeof window !== 'undefined' ? window : globalThis);
