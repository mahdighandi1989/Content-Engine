// Picture list for ../../cults3d/tools/render.js (--scenes=this file). Millimetres: x right, y up, z towards the viewer.
// The dates, sweets, glass and lights come from props.py. They only dress the pictures and are not part of any file.
const path = require('path'), SPECS = require(path.join(__dirname, '..', 'stl', 'specs.json'));
const C = { teal: '#1d6b72', navy: '#20364f', clay: '#b0492f', ochre: '#d39a33', ivory: '#efe5cf', sage: '#7f9a7c', sand: '#d9ccb4', plum: '#6b3f56', white: '#f4f1ea', fire: '#ffb454' };
const rad = a => a * Math.PI / 180, rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

module.exports = files => {
  const F = Object.fromEntries(files.map(f => [f.slice(0, 2), f])), S = {};
  const size = n => SPECS[F[n]].size_mm;
  const it = (n, color, pos = [0, 0, 0], more = {}) => ({ f: F[n], color, pos, ...more });
  const four = { w: 2000, h: 1500, bg: C.sand, n: 64 };
  const night = { ...four, bg: '#544d74', back: '#211f38', fog: [620, 2300], sun: [150, 190, 210], sunI: 0.62, skyI: 1.05, exposure: 1.4 };
  const light = (x, y, z, lit = true) => [it('p4', C.white, [x, y, z]), it('p5', lit ? C.fire : '#f1dcae', [x, y, z], lit ? { lit: 1.6 } : {})];
  // camera around a point: turn left or right, height angle, distance
  const from = (look, turn, high, d) => ({ look, cam: [look[0] + d * Math.sin(rad(turn)) * Math.cos(rad(high)), look[1] + d * Math.sin(rad(high)), look[2] + d * Math.cos(rad(turn)) * Math.cos(rad(high))] });

  // dates and sweets, laid where they touch neither the walls nor each other; the first layout that holds `count` of them wins
  const scatter = (count, [a, r], ok, R = 90) => {
    let best = [];
    for (let seed = 1; seed < 240 && best.length < count; seed++) {
      const out = [];
      for (let i = 0; i < 1400 && out.length < count; i++) {
        const [x, z, q] = [0, 1, 2].map(k => rnd(seed * 911 + i * 3 + k)).map((v, k) => (k < 2 ? 2 * R * v - R : Math.PI * 2 * v));
        const pts = [-1, -0.5, 0, 0.5, 1].map(t => [x + t * a * Math.cos(q), z + t * a * Math.sin(q)]);
        if (pts.every(u => ok(...u, r)) && out.every(o => o.pts.every(u => pts.every(v => Math.hypot(u[0] - v[0], u[1] - v[1]) > 1.93 * r)))) out.push({ x, z, q, pts });
      }
      if (out.length > best.length) best = out;
    }
    if (best.length < count) console.warn('only', best.length, 'of', count, 'fit');
    return best;
  };
  const DATE = [12.8, 9.9], SWEET = [9.2, 9.4], brown = ['#5b2c18', '#4c2415', '#6b3820', '#54291a'], sugar = [C.clay, C.ochre, C.teal, C.ivory, C.plum];
  const place = (kind, spots, up, colours) => spots.flatMap(({ x, z, q }, i) => {
    const d = it(kind === DATE ? 'p' + (1 + i % 3) : 'pa', colours[i % colours.length], [x, up, z], { spin: -q / rad(1), rough: kind === DATE ? 0.42 : 0.4 });
    return kind === DATE ? [d, { ...d, f: F.pb, color: '#c89b5e', rough: 0.7 }] : [d];
  });
  // free floor of a crescent: big circle round (0, zc), small circle `shift` further back, both already without their walls
  const crescent = (big, small, shift, zc) => (x, z, r) => Math.hypot(x, z - zc) < big - r && Math.hypot(x, z - zc + shift) > small + r;

  // ---- lanterns
  S['01-a'] = { ...night, ...from([0, 84, 0], 17, 13, 640), fov: 23, span: 260, items: [it('01', C.ivory, [0, 0, 0], { spin: 8 }), ...light(0, 0, 0)], glow: [[0, 33, 0, 15000]] };
  S['01-b'] = { ...four, ...from([4, 76, 0], 8, 14, 760), fov: 22, span: 260, items: [it('01', C.navy, [-96, 0, 6], { spin: 5, two: [82.4, C.ochre] }), it('01', C.ivory, [6, 0, -34], { spin: 20 }), it('01', C.clay, [104, 0, 22], { spin: 12, two: [82.4, C.ivory] })] };
  S['02-a'] = { ...night, ...from([0, 44, 0], 20, 24, 430), fov: 23, span: 260, items: [it('02', C.ivory, [0, 0, 0]), ...light(0, 2.4, 0)], glow: [[0, 34, 0, 12000]] };
  S['02-b'] = { ...four, ...from([4, 42, 0], 12, 24, 480), fov: 22, span: 200, items: [it('02', C.teal, [-54, 0, 6]), ...light(-54, 2.4, 6, false), it('02', C.ivory, [58, 0, -14], { spin: 9 }), ...light(58, 2.4, -14, false)] };
  const h3 = size('03')[1] / 2;
  S['03-a'] = { ...night, ...from([0, 82, 0], -14, 9, 620), fov: 23, span: 300, items: [it('03', C.ivory, [0, h3, 21], { rot: [90, 180, 0] }), ...light(0, 22.2, 0)], glow: [[0, 56, 0, 19000]] };
  S['03-b'] = { ...four, ...from([0, 80, 0], 24, 14, 640), fov: 22, span: 240, items: [it('03', C.navy, [0, h3, -21], { rot: [90, 0, 0] }), ...light(0, 22.2, 0, false)] };
  S['04-a'] = { ...night, ...from([0, 50, 0], 14, 20, 480), fov: 23, span: 260, items: [it('04', C.ivory, [0, 0, 0]), ...light(0, 2.4, 0)], glow: [[0, 36, 0, 14000]] };
  S['04-b'] = { ...four, ...from([4, 48, 0], 12, 24, 530), fov: 22, span: 220, items: [it('04', C.clay, [-58, 0, 8]), it('04', C.sage, [60, 0, -16], { spin: 17 })] };

  // ---- trays
  const tray = (look, high, d, more) => ({ ...four, ...from(look, 0, high, d), fov: 24, span: 190, sun: [-190, 170, -30], ...more });
  const a5 = crescent(83.8, 63.2, 38, -87 + size('05')[1] / 2);
  S['05-a'] = tray([0, 6, 2], 50, 400, { bg: C.teal, items: [it('05', C.ochre, [0, 0, 0], { two: [2.05, C.ivory] }), ...place(DATE, scatter(7, DATE, a5), 2.7, brown), ...place(DATE, scatter(3, DATE, (x, z, r) => a5(x, z, r) && Math.abs(x) < 46), 19.4, brown.slice(1))] });
  S['05-b'] = tray([0, 0, 2], 64, 395, { items: [it('05', C.navy, [0, 0, 0], { two: [2.05, C.ivory] })], sun: [-190, 130, -40] });
  const zs = -28.5, side = (x, z, w) => Math.abs(x) < w && Math.abs(z - zs) < w, turn = (x, z) => [(x + z - zs) * Math.SQRT1_2, (z - zs - x) * Math.SQRT1_2 + zs], star = (x, z, w) => side(x, z, w) || side(...turn(x, z), w);
  S['06-a'] = tray([0, 4, 4], 52, 455, { bg: C.clay, span: 200, items: [it('06', C.teal, [0, 0, 0], { two: [2.05, C.ivory] }), ...place(DATE, scatter(6, DATE, crescent(84.2, 57.8, 28.5, 0)), 2.7, brown),
    ...place(SWEET, scatter(2, SWEET, (x, z, r) => star(x, z, 23.3 - r)), 2.7, sugar), ...place(SWEET, scatter(2, SWEET, (x, z, r) => Math.hypot(x, z - zs) < 55 - r && !star(x, z, 26.1 + r)), 2, sugar.slice(2).concat(sugar))] });
  S['06-b'] = tray([0, 0, 3], 66, 450, { items: [it('06', C.ivory, [0, 0, 0], { two: [2.05, C.teal] })], sun: [-190, 130, -40], span: 200 });
  const c7 = size('07')[1] / 2 - 96, glass = [0, 3, c7];
  S['07-a'] = tray([0, 24, -4], 34, 470, { bg: C.navy, span: 200, items: [it('07', C.ivory, [0, 0, 0], { two: [2.05, C.ochre] }), it('p9', '#c2551f', glass, { clear: 0.92, rough: 0.25 }), it('p8', '#e8f4f6', glass, { clear: 0.13, rough: 0.1 }), ...place(DATE, scatter(4, DATE, crescent(65, 44, 28, 28 + c7)), 2.7, brown)] });
  S['07-b'] = tray([0, 0, 2], 62, 370, { items: [it('07', C.plum, [0, 0, 0], { two: [2.05, C.ivory] })], sun: [-190, 130, -40] });
  const a8 = crescent(82.2, 59.8, 36, -85 + size('08')[1] / 2);
  S['08-a'] = tray([0, 18, 0], 36, 430, { bg: C.sage, span: 210, items: [it('08', C.ivory), ...place(SWEET, scatter(9, SWEET, a8), 2.4, sugar), ...place(SWEET, scatter(8, [9.2, 9.8], a8), 17.6, sugar.slice(3).concat(sugar))] });
  S['08-b'] = { ...four, ...from([8, 22, 30], 24, 20, 300), fov: 25, span: 190, items: [it('08', C.clay)] };

  // ---- candleholders
  const cy9 = -88 + size('09')[1] / 2, cups = [-2, -1, 0, 1, 2].map(k => { const q = rad(270 + 44.5 * k), i = 36 * Math.sin(q) + Math.sqrt(55 ** 2 - (36 * Math.cos(q)) ** 2), r = (88 + i) / 2; return [r * Math.cos(q), 5.5, -(r * Math.sin(q) - cy9)]; });
  S['09-a'] = { ...night, ...from([0, 14, 4], 0, 34, 430), fov: 24, span: 230, items: [it('09', C.ivory), ...cups.flatMap(p => light(...p))], glow: cups.map(p => [p[0], 40, p[2], 1900]) };
  S['09-b'] = tray([0, 6, 2], 52, 410, { items: [it('09', C.navy, [0, 0, 0], { two: [19.1, C.ochre] })], sun: [-190, 130, -40] });
  S['10-a'] = { ...night, ...from([0, 24, 0], 11, 28, 400), fov: 23, span: 230, items: [it('10', C.ivory, [0, 0, 0], { spin: 22.5 }), ...light(0, 3, 0)], glow: [[0, 32, 0, 9500]] };
  S['10-b'] = { ...four, ...from([4, 22, 4], 10, 26, 480), fov: 22, span: 200, items: [it('10', C.ochre, [-64, 0, 20], { spin: 11 }), ...light(-64, 3, 20, false), it('10', C.teal, [62, 0, 26], { spin: 30 }), ...light(62, 3, 26, false), it('10', C.clay, [2, 0, -62], { spin: 22 }), ...light(2, 3, -62, false)] };
  const taper = (x, z, lit) => [it('p6', C.white, [x, 108, z]), it('p7', lit ? C.fire : '#f1dcae', [x, 108, z], lit ? { lit: 1.6 } : {})];
  S['11-a'] = { ...night, ...from([0, 132, 0], 10, 8, 900), fov: 23, span: 330, items: [it('11', C.ivory, [-62, 0, 24], { spin: 22.5 }), ...taper(-62, 24, true), it('11', C.ivory, [64, 0, -26], { spin: 22.5 }), ...taper(64, -26, true)], glow: [[-62, 278, 40, 21000], [64, 278, -10, 21000]] };
  S['11-b'] = { ...four, ...from([4, 62, 0], 18, 17, 560), fov: 22, span: 210, items: [it('11', C.teal, [-50, 0, 10], { spin: 10 }), it('11', C.ochre, [56, 0, -16], { spin: 0 })] };
  S['12-a'] = { ...night, ...from([0, 62, 0], -16, 13, 520), fov: 23, span: 260, items: [it('12', C.ivory), ...light(0, 3, 2)], glow: [[0, 36, 8, 9500]] };
  S['12-b'] = { ...four, ...from([4, 60, 0], 26, 18, 560), fov: 22, span: 210, items: [it('12', C.navy, [-54, 0, 8]), ...light(-54, 3, 10, false), it('12', C.ivory, [62, 0, -18]), ...light(62, 3, -16, false)] };

  // ---- panels, hanging on a wall (the table is the wall here, so up is away from the viewer)
  const wall = (n, color, bg, second, more = {}) => ({ ...four, bg, cam: [0, 620, 26], look: [0, 0, 0], fov: 22, span: 190, sun: [-150, 210, -120], items: [it(n, color, [0, 5, 0], second ? { two: second } : {})], ...more });
  const close = (n, color, bg, second, more = {}) => ({ ...four, bg, cam: [66, 150, 150], look: [2, 0, 4], fov: 24, span: 130, items: [it(n, color, [0, 0, 0], second ? { two: second } : {})], ...more });
  S['13-a'] = wall('13', C.ivory, C.navy, null, { cam: [0, 545, 24] });
  S['13-b'] = close('13', C.teal, C.sand, [2.41, C.ivory], { look: [4, 0, 34], cam: [66, 140, 170] });
  S['14-a'] = wall('14', C.teal, C.sand, [2.41, C.ivory], { cam: [0, 640, 26] });
  S['14-b'] = close('14', C.navy, C.sand, [2.41, C.ochre], { look: [0, 0, -14], cam: [70, 150, 140] });
  S['15-a'] = wall('15', C.navy, C.sand, [3.7, C.ochre], { cam: [0, 640, 26] });
  S['15-b'] = close('15', C.teal, C.sand, [3.7, C.ivory], { look: [-4, 0, 4], cam: [70, 150, 150] });
  S['16-a'] = { ...night, bg: '#a48d74', cam: [0, 640, 40], look: [0, 0, 0], fov: 22, span: 190, items: [it('16', C.ochre, [0, 34, 0])], glow: [[0, 17, 24, 5200], [0, 17, -34, 3400], [0, 17, 60, 2200]] };
  S['16-b'] = wall('16', C.clay, C.sand, null, { cam: [0, 780, 26], span: 230, items: [it('16', C.clay, [-108, 5, 6]), it('16', C.navy, [0, 5, -4], { two: [2.7, C.ochre] }), it('16', C.teal, [108, 5, 6])] });

  // ---- plain previews of the files: g = view at an angle, h = straight view with a known scale (used by sheets.py for the dimensions)
  const tall = ['01', '02', '04', '10', '11', '12'];
  for (const n of Object.keys(F)) {
    if (!SPECS[F[n]]) continue;
    const [w, d, h] = size(n), up = tall.includes(n), plain = { bg: '#ffffff', back: '#ffffff', nofloor: true, n: 40, span: 150, sunI: 1.5, skyI: 2.2, exposure: 0.96, sun: [-140, 200, 170] };
    const item = [it(n, '#d5dbe0', [0, 0, 0], { edges: '#3d4a57', rough: 0.85 })], r = Math.hypot(w, d, h);
    S['g-' + n] = { ...plain, ...from([0, h / 2, 0], up ? 24 : 0, up ? 24 : 48, r * (up ? 3.7 : 3.5)), w: 1080, h: 1080, fov: 15.5, items: item };
    const vh = up ? h : d, mm = Math.max(w / 620, vh / 700), far = (900 * mm) / 2 / Math.tan(rad(1.5));  // mm per pixel, 760 x 900 picture
    S['h-' + n] = { ...plain, w: 760, h: 900, fov: 3, look: [0, up ? h / 2 : 0, 0], cam: up ? [0, h / 2, far] : [0, far, 1], sun: up ? [-140, 160, 200] : [-140, 200, -120], items: item };
  }

  // ---- the whole set: the pieces with their dressing, moved to their places
  const stands = (n, color, x, z, more = {}, lean = 82) => it(n, color, [x, (size(n)[1] / 2) * Math.sin(rad(lean)), z], { rot: [lean, 0, 0], ...more });
  const moved = (items, x, z, colours) => items.map((d, i) => ({ ...d, ...(i === 0 ? colours : {}), pos: [d.pos[0] + x, d.pos[1], d.pos[2] + z] }));
  S['bundle-a'] = { ...night, w: 2400, h: 1800, n: 72, bg: '#625a80', fog: [1500, 3400], skyI: 1.2, sunI: 0.85, exposure: 1.25, ...from([0, 84, -20], 0, 32, 1310), fov: 32, span: 620, items: [
    stands('15', C.navy, -335, -262, { two: [3.7, C.ochre] }), stands('14', C.teal, -150, -285, { two: [2.41, C.ivory] }), stands('16', C.ochre, 172, -285), stands('13', C.ivory, 345, -262),
    ...moved(S['01-a'].items, 12, -215), ...moved(S['04-a'].items, -300, -116, { color: C.clay }), ...moved(S['12-a'].items, -165, -120),
    it('03', C.ivory, [160, h3, -96], { rot: [90, 172, 0] }), ...light(157, 22.2, -117), ...moved(S['02-a'].items, 304, -116, { color: C.sage }),
    it('11', C.ochre, [-46, 0, -88], { spin: 10 }), ...taper(-46, -88, true),
    ...moved(S['08-a'].items, -345, 70, { color: C.ivory }), ...moved(S['05-a'].items, -146, 128, { color: C.navy }), ...moved(S['10-a'].items, 18, 20, { color: C.teal }),
    ...moved(S['07-a'].items, 44, 190, { color: C.plum, two: [2.05, C.ivory] }), ...moved(S['09-a'].items, 214, 120), ...moved(S['06-a'].items, 372, 66, { color: C.clay }),
  ], glow: [[12, 33, -215, 12000], [-300, 36, -116, 9000], [157, 56, -117, 12000], [304, 36, -116, 9000], [18, 34, 20, 7000], [-165, 36, -112, 5200], [214, 60, 140, 5200]] };
  return S;
};
