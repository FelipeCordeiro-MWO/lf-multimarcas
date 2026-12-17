// Generates the topographic contour texture (marching squares over 3-octave value noise).
// Usage: node gen-contours.mjs > contours.svg
const W = 1440, H = 900, STEP = 12;
const NX = W / STEP, NY = H / STEP;

function h2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vn(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy, seed), b = h2(ix + 1, iy, seed), c = h2(ix, iy + 1, seed), d = h2(ix + 1, iy + 1, seed);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}
const field = (x, y) => .65 * vn(x / 260, y / 260, 1) + .25 * vn(x / 120, y / 120, 2) + .10 * vn(x / 55, y / 55, 3);

const clamp01 = v => Math.max(0, Math.min(1, v));
function edgeW(x, y) {
  const dx = Math.abs(x - W / 2) / (W / 2), dy = Math.abs(y - H / 2) / (H / 2);
  return clamp01((Math.max(dx * 1.05, dy * 0.6) - .35) / .5);
}
const groupOf = w => (w < .30 ? 0 : w < .55 ? 1 : w < .80 ? 2 : 3);

// sample grid
const F = [];
for (let j = 0; j <= NY; j++) { F[j] = []; for (let i = 0; i <= NX; i++) F[j][i] = field(i * STEP, j * STEP); }

const fmt = v => { const s = v.toFixed(1); return s.endsWith('.0') ? s.slice(0, -2) : s; };
const paths = [[], [], [], []];

for (let lv = .30; lv <= .8001; lv += .03) {
  // segments per group: list of [idA, idB]; coords by id
  const pt = new Map();
  const segs = [[], [], [], []];
  // edge point on cell edge. edge ids: h(i,j) between (i,j)-(i+1,j); v(i,j) between (i,j)-(i,j+1)
  const hId = (i, j) => (j * (NX + 1) + i) * 2, vId = (i, j) => (j * (NX + 1) + i) * 2 + 1;
  const interp = (a, b) => (lv - a) / (b - a);
  const hPt = (i, j) => { const t = interp(F[j][i], F[j][i + 1]); return [(i + t) * STEP, j * STEP]; };
  const vPt = (i, j) => { const t = interp(F[j][i], F[j + 1][i]); return [i * STEP, (j + t) * STEP]; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const tl = F[j][i], tr = F[j][i + 1], br = F[j + 1][i + 1], bl = F[j + 1][i];
    const c = (tl > lv ? 8 : 0) | (tr > lv ? 4 : 0) | (br > lv ? 2 : 0) | (bl > lv ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const T = hId(i, j), B = hId(i, j + 1), L = vId(i, j), R = vId(i + 1, j);
    const need = id => { if (!pt.has(id)) pt.set(id, null); };
    const getP = id => {
      if (pt.get(id)) return pt.get(id);
      const e = id & 1, n = id >> 1, jj = Math.floor(n / (NX + 1)), ii = n % (NX + 1);
      const p = e === 0 ? hPt(ii, jj) : vPt(ii, jj); pt.set(id, p); return p;
    };
    let pairs;
    switch (c) {
      case 1: case 14: pairs = [[L, B]]; break;
      case 2: case 13: pairs = [[B, R]]; break;
      case 3: case 12: pairs = [[L, R]]; break;
      case 4: case 11: pairs = [[T, R]]; break;
      case 6: case 9: pairs = [[T, B]]; break;
      case 7: case 8: pairs = [[L, T]]; break;
      case 5: case 10: {
        const centre = (tl + tr + br + bl) / 4 > lv;
        if (c === 5) pairs = centre ? [[L, T], [B, R]] : [[L, B], [T, R]];
        else pairs = centre ? [[L, B], [T, R]] : [[L, T], [B, R]];
        break;
      }
    }
    for (const [a, b] of pairs) {
      const pa = getP(a), pb = getP(b);
      const w = edgeW((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2);
      if (w <= .05) continue;
      segs[groupOf(w)].push([a, b]);
    }
  }
  for (let g = 0; g < 4; g++) {
    const adj = new Map();
    segs[g].forEach(([a, b], idx) => {
      (adj.get(a) || adj.set(a, []).get(a)).push([b, idx]);
      (adj.get(b) || adj.set(b, []).get(b)).push([a, idx]);
    });
    const used = new Set();
    const walk = start => {
      const chain = [start]; let cur = start;
      for (;;) {
        const nx = (adj.get(cur) || []).find(([, idx]) => !used.has(idx));
        if (!nx) break;
        used.add(nx[1]); cur = nx[0]; chain.push(cur);
      }
      return chain;
    };
    const emit = chain => paths[g].push('M' + chain.map(id => { const p = pt.get(id); return fmt(p[0]) + ' ' + fmt(p[1]); }).join(' '));
    // open chains first (degree 1), then loops
    for (const [id, list] of adj) if (list.length === 1) { if (!list.every(([, idx]) => used.has(idx))) emit(walk(id)); }
    for (const [id] of adj) { if ((adj.get(id) || []).some(([, idx]) => !used.has(idx))) emit(walk(id)); }
  }
}
const ops = ['.18', '.36', '.55', '.75'];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g fill="none" stroke="#9AA0A6" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">`;
paths.forEach((p, g) => { svg += `<path vector-effect="non-scaling-stroke" stroke-opacity="${ops[g]}" d="${p.join('')}"/>`; });
svg += '</g></svg>';
process.stdout.write(svg);
