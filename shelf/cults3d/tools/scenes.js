// Picture list for render.js. Positions are millimetres: x right, y up, z towards the viewer.
const C = { teal: '#1d6b72', navy: '#20364f', clay: '#b0492f', ochre: '#d39a33', ivory: '#efe5cf', sage: '#7f9a7c', sand: '#d9ccb4', stone: '#cfcac0', plum: '#6b3f56' };
const KIND = { decagon: ['01', C.navy], pentagon: ['02', C.ochre], hexagon: ['03', C.teal], bowtie: ['04', C.clay], rhombus: ['05', C.sage] };

module.exports = (files, layouts) => {
  const F = Object.fromEntries(files.map(f => [f.slice(0, 2), f]));
  const it = (n, color, pos = [0, 0, 0], more = {}) => ({ f: F[n], color, pos, ...more });
  const tile = (k, x, y, spin = 0, up = 0) => ({ f: F[KIND[k][0]], color: KIND[k][1], two: [3.21, C.ivory], pos: [x, up, -y], spin });
  const field = (l, dx = 0, dy = 0) => l.tiles.map(t => tile(t.kind, t.x + dx, t.y + dy, t.rot));
  const four = { w: 1600, h: 1200, bg: C.sand, n: 64 };
  // a flat piece seen from the front and slightly above, lit from the upper left
  const flat = (n, color, second, more = {}) => ({ ...four, cam: [0, 560, 190], look: [0, 0, 2], fov: 18.5, span: 150, items: [it(n, color, [0, 0, 0], second ? { two: second } : {})], ...more });
  const close = (n, color, second, more = {}) => ({ ...four, cam: [70, 150, 175], look: [4, 0, 6], fov: 24, span: 110, items: [it(n, color, [0, 0, 0], second ? { two: second } : {})], ...more });
  const star = layouts.find(l => l.name === 'five-tile star'), rows = layouts.find(l => l.name === 'decagons and bow ties'), ring = layouts.find(l => l.name === 'decagon rosette');

  const S = {};
  S['tiles-star'] = { ...four, cam: [0, 900, 420], look: [0, 0, 8], fov: 21, span: 230, items: field(star) };
  S['tiles-field'] = { ...four, cam: [60, 380, 330], look: [0, 0, 10], fov: 26, span: 260, items: field(rows) };
  S['tiles-rosette'] = { ...four, cam: [0, 560, 250], look: [0, 0, 4], fov: 20, span: 140, items: field(ring) };
  // the tile in front; behind it the star pattern with only that kind in colour
  const pale = { color: C.stone, two: [3.21, '#e4dcc9'] };
  const near = { decagon: 1.55, pentagon: 1, hexagon: 1.14, bowtie: 1.08, rhombus: 0.9 };
  for (const [k, [n]] of Object.entries(KIND)) {
    const q = near[k], back = k === 'decagon' ? 256 : 226;
    S[n + '-' + k] = { ...four, cam: [0, 126 * q, 136 * q], look: [0, 0, -25 * q], fov: 30, span: 300,
      items: [tile(k, 0, k === 'decagon' ? -8 : -13, { hexagon: -54, rhombus: 9, bowtie: 90 }[k] || 0), ...star.tiles.map(p => ({ ...tile(p.kind, p.x, p.y + back, p.rot), ...(p.kind === k ? {} : pale) }))] };
  }
  S['06-panel'] = flat('06', C.teal, [2.41, C.ivory]);
  S['06-close'] = close('06', C.teal, [2.41, C.ivory]);
  S['07-panel'] = flat('07', C.navy, [2.41, C.ochre]);
  S['07-close'] = close('07', C.navy, [2.41, C.ochre]);
  S['07-wall'] = { ...four, cam: [0, 900, 330], look: [0, 0, 0], fov: 22, span: 260, items: [-1, 0, 1].flatMap(x => [-0.5, 0.5].map(y => it('07', C.ivory, [x * 150, 0, y * 150]))) };
  S['08-panel'] = flat('08', C.clay, [2.41, C.ivory]);
  S['08-cluster'] = { ...four, cam: [0, 1000, 420], look: [0, 0, 0], fov: 24, span: 280,
    items: [[0, 0], ...[30, 90, 150, 210, 270, 330].map(a => [138.56 * Math.cos(a * Math.PI / 180), 138.56 * Math.sin(a * Math.PI / 180)])].map(([x, z], i) => it('08', [C.clay, C.ivory, C.ochre, C.ivory, C.ochre, C.ivory, C.ochre][i], [x, 0, z])) };
  S['09-medallion'] = flat('09', C.ochre, null, { bg: C.navy, items: [it('09', C.ochre, [0, 7, 0])], exposure: 1.15 });
  S['09-close'] = close('09', C.ochre, null, { bg: C.navy, exposure: 1.15 });
  S['10-medallion'] = flat('10', C.ivory, null, { bg: C.teal, items: [it('10', C.ivory, [0, 7, 0])] });
  S['10-close'] = close('10', C.ivory, null, { bg: C.teal });
  S['11-coaster'] = { ...four, cam: [0, 250, 300], look: [0, 0, -8], fov: 27, span: 170,
    items: [it('11', C.navy, [-53, 0, 24], { two: [3.01, C.ochre], spin: 9 }), it('11', C.clay, [53, 0, 34], { two: [3.01, C.ivory], spin: 0 }), ...[0, 1, 2, 3].map(i => it('11', [C.teal, C.ivory, C.teal, C.ivory][i], [8, i * 4.25, -76], { two: [3.01, i % 2 ? C.teal : C.ivory], spin: 7 * i }))] };
  S['12-ornament'] = { ...four, cam: [0, 330, 170], look: [0, 0, -4], fov: 29, span: 170,
    items: [it('12', C.clay, [-70, 0, 32], { spin: 14 }), it('12', C.ivory, [18, 0, 46], { spin: -9 }), it('12', C.ochre, [74, 0, -34], { spin: 21 }), it('12', C.teal, [-24, 0, -50], { spin: -20 })] };
  S['13-lantern-night'] = { ...four, bg: '#6f665c', back: '#1b1a1d', cam: [150, 190, 400], look: [0, 36, 0], fov: 26, span: 260, sunI: 0.06, skyI: 0.3, exposure: 1.3, items: [it('13', C.ivory, [0, 0, 0], { spin: 13 })], glow: [[0, 24, 0, 8200]] };
  S['13-lantern-day'] = { ...four, cam: [120, 210, 380], look: [6, 40, 0], fov: 21, span: 190, items: [it('13', C.teal, [0, 0, 0], { spin: 13 })] };

  const all = [
    ...field(star, -92, -2),
    it('09', C.ochre, [-352, 0, -128]), it('08', C.clay, [-346, 0, 34], { two: [2.41, C.ivory] }), it('11', C.navy, [-330, 0, 166], { two: [3.01, C.ochre] }),
    it('06', C.teal, [188, 0, -124], { two: [2.41, C.ivory] }), it('10', C.ivory, [190, 0, 62]),
    it('07', C.navy, [358, 0, -130], { two: [2.41, C.ochre] }), it('13', C.ivory, [340, 0, 66], { spin: 13 }), it('12', C.plum, [346, 0, 184], { spin: -8 }),
  ];
  S['bundle-cover'] = { w: 2400, h: 1200, bg: C.sand, cam: [0, 1040, 545], look: [0, 0, 24], fov: 21.4, span: 470, items: all, n: 80 };
  // one square picture per model for the contents sheet
  const looks = { '01': ['decagon', 100], '02': ['pentagon', 60], '03': ['hexagon', 72], '04': ['bowtie', 66], '05': ['rhombus', 52], '06': [C.teal, 176, [2.41, C.ivory]], '07': [C.navy, 168, [2.41, C.ochre]], '08': [C.clay, 176, [2.41, C.ivory]],
    '09': [C.ochre, 176], '10': [C.ivory, 180], '11': [C.navy, 108, [3.01, C.ochre]], '12': [C.plum, 98], '13': [C.ivory, 150] };
  for (const [n, [c, size, two]] of Object.entries(looks)) {
    const d = size * 3.1, tall = n === '13';
    S['cell-' + n] = { w: 560, h: 560, bg: '#e8dfcd', cam: tall ? [90, d * 0.62, d * 0.86] : [0, d * 0.95, d * 0.3], look: [0, tall ? 38 : 0, tall ? 0 : 1], fov: 24, span: size, n: 48,
      items: [KIND[c] ? tile(c, 0, 0) : it(n, c, [0, 0, 0], { ...(two ? { two } : {}), spin: tall ? 13 : 0 })] };
  }
  return S;
};
