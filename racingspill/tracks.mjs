export const WORLD = { width: 1200, height: 800 };
export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const angleDelta = a => Math.atan2(Math.sin(a), Math.cos(a));

function catmull(points, samples = 24) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const p0 = points[(i + points.length - 1) % points.length];
    const p1 = points[i], p2 = points[(i + 1) % points.length], p3 = points[(i + 2) % points.length];
    for (let j = 0; j < samples; j++) {
      const t = j / samples, t2 = t * t, t3 = t2 * t;
      result.push({ x: .5 * (2*p1[0] + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
        y: .5 * (2*p1[1] + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3) });
    }
  }
  return result;
}

function makeTrack(id, name, description, width, points) {
  let length = 0;
  const segments = points.map((p, i) => {
    const q = points[(i + 1) % points.length], dx = q.x-p.x, dy = q.y-p.y, len = Math.hypot(dx, dy);
    const segment = { a:p, b:q, dx, dy, len, s:length, tx:dx/len, ty:dy/len };
    length += len;
    return segment;
  });
  return { id, name, description, width, points, segments, length };
}

const circle = Array.from({length:240}, (_, i) => {
  const a = i / 240 * TAU;
  return { x:600 + 420*Math.cos(a), y:400 + 265*Math.sin(a) };
});
const eight = Array.from({length:320}, (_, i) => {
  const a = i / 320 * TAU;
  return { x:600 + 435*Math.sin(a), y:400 + 250*Math.sin(2*a) };
});

export const TRACKS = [
  makeTrack('circle', 'Sirkelen', 'Brede svinger. Albuer ut.', 132, circle),
  makeTrack('eight', 'Åttetallet', 'Full kontakt i krysset.', 118, eight),
  makeTrack('twist', 'Krøllbanen', 'Langside, S-sving og hårnål.', 106, catmull([
    [200,150],[540,125],[950,145],[1030,295],[835,355],[1020,490],
    [945,650],[650,665],[410,630],[440,475],[235,490],[150,340]
  ]))
];
export function getTrack(id) { return TRACKS.find(t => t.id === id) || TRACKS[0]; }
export function wrapDistance(s, length) { return ((s % length) + length) % length; }

export function pointAt(track, distance) {
  const s = wrapDistance(distance, track.length);
  let lo=0, hi=track.segments.length-1;
  while (lo<hi) {
    const mid=(lo+hi+1)>>1;
    if(track.segments[mid].s<=s) lo=mid; else hi=mid-1;
  }
  const seg=track.segments[lo], t=(s-seg.s)/seg.len;
  return { x:seg.a.x+seg.dx*t, y:seg.a.y+seg.dy*t, tx:seg.tx, ty:seg.ty, angle:Math.atan2(seg.ty,seg.tx), s };
}

// Local searches keep the two crossing branches independent for race progress.
// Physical road membership uses a global search: the centre of the eight is open asphalt.
export function nearestPoint(track, x, y, hint = null, window = 180) {
  let best=null, bestD=Infinity;
  for(const seg of track.segments) {
    if(hint!==null) {
      const delta=wrapDistance(seg.s-hint+track.length/2, track.length)-track.length/2;
      if(Math.abs(delta)>window+seg.len) continue;
    }
    const t=clamp(((x-seg.a.x)*seg.dx+(y-seg.a.y)*seg.dy)/(seg.len*seg.len),0,1);
    const px=seg.a.x+seg.dx*t, py=seg.a.y+seg.dy*t, d=(x-px)**2+(y-py)**2;
    if(d<bestD) { bestD=d; best={x:px,y:py,tx:seg.tx,ty:seg.ty,s:seg.s+seg.len*t,distance:Math.sqrt(d)}; }
  }
  return best;
}

// A point is a wall only when the other branch does not cover it.
export function wallEdges(track) {
  const edges=[];
  for(const seg of track.segments) {
    for(const side of [-1,1]) {
      const nx=-seg.ty*side, ny=seg.tx*side, half=track.width/2;
      const ax=seg.a.x+nx*half, ay=seg.a.y+ny*half, bx=seg.b.x+nx*half, by=seg.b.y+ny*half;
      const outside=nearestPoint(track,(ax+bx)/2+nx*5,(ay+by)/2+ny*5);
      if(outside.distance>=half+2) edges.push({ax,ay,bx,by});
    }
  }
  return edges;
}
