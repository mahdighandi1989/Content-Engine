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
  const night = { ...four, bg: '#5d5661', back: '#262430', sun: [150, 190, 210], sunI: 0.3, skyI: 0.8, exposure: 1.2 };
  const light = (x, y, z, lit = true) => [it('p4', C.white, [x, y, z]), it('p5', lit ? C.fire : '#f1dcae', [x, y, z], lit ? { lit: 1.6 } : {})];
  // camera around a point: turn left or right, height angle, distance
  const from = (look, turn, high, d) => ({ look, cam: [look[0] + d * Math.sin(rad(turn)) * Math.cos(rad(high)), look[1] + d * Math.sin(rad(high)), look[2] + d * Math.cos(rad(turn)) * Math.cos(rad(high))] });

  // points inside a crescent (big circle at 0, small circle moved up by shift), as [x, z] on the table
  const inside = (big, small, shift, wall, cy) => (a, k) => {
    const q = rad(270 + a), i = shift * Math.sin(q) + Math.sqrt((small + wall) ** 2 - (shift * Math.cos(q)) ** 2), r = i + (big - wall - i) * k;
    return [r * Math.cos(q), -(r * Math.sin(q) - cy)];
  };
  const lay = (n, at, spots, up, colours) => spots.map(([a, k, turn = 0, lift = 0], i) => {
    const [x, z] = at(a, k);
    return it(n === 'date' ? 'p' + (1 + i % 3) : n, colours[i % colours.length], [x, up + lift, z], { spin: a + turn + 24 * (rnd(i) - 0.5), rot: [6 * (rnd(i + 40) - 0.5), 0, 7 * (rnd(i + 80) - 0.5)], rough: n === 'date' ? 0.42 : 0.5 });
  }).flatMap(d => (d.f === F.p1 || d.f === F.p2 || d.f === F.p3 ? [d, { ...d, f: F.pb, color: '#c89b5e', rough: 0.7 }] : [d]));
  const brown = ['#5b2c18', '#4c2415', '#6b3820', '#54291a'], sugar = [C.clay, C.ochre, C.teal, C.ivory, C.plum];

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
  const a5 = inside(87, 60, 38, 3.2, -87 + size('05')[1] / 2);
  const two = [[-58, 0.5, 90], [-43, 0.27], [-41, 0.74, 8], [-25, 0.2, 80], [-24, 0.7, 12], [-7, 0.3, 14], [-9, 0.78, -6], [10, 0.22, 96], [9, 0.72, 10], [25, 0.3, 4], [27, 0.76, -10], [42, 0.25, 70], [44, 0.72, 0], [59, 0.5, 96]];
  S['05-a'] = tray([0, 6, 2], 50, 400, { bg: C.teal, items: [it('05', C.ochre, [0, 0, 0], { two: [2.05, C.ivory] }), ...lay('date', a5, two, 2.7, brown), ...lay('date', a5, [[-33, 0.5, 40, 15], [-14, 0.52, 100, 16], [2, 0.5, 20, 16], [18, 0.5, 130, 15], [34, 0.5, 60, 15]], 2.7, brown.slice(1))] });
  S['05-b'] = tray([0, 0, 2], 64, 395, { items: [it('05', C.navy, [0, 0, 0], { two: [2.05, C.ivory] })], sun: [-190, 130, -40] });
  const a6 = inside(87, 55, 28.5, 2.8, 0), star = [0, 0, -28.5];
  S['06-a'] = tray([0, 4, 4], 52, 455, { bg: C.clay, span: 200, items: [it('06', C.teal, [0, 0, 0], { two: [2.05, C.ivory] }), ...lay('date', a6, [[-66, 0.5, 90], [-50, 0.45, 4], [-34, 0.25, 0], [-33, 0.76, 6], [-16, 0.3, 90], [-15, 0.8, 0], [2, 0.26, 8], [3, 0.76, -6], [20, 0.3, 80], [20, 0.78, 6], [36, 0.28, 0], [36, 0.76, -8], [52, 0.5, 6], [67, 0.5, 90]], 2.7, brown),
    ...[[-9, -4, 20], [9, 5, 75], [2, -17, -40], [-4, 15, 100], [0, 0, 40]].map(([x, z, r], i) => it('pa', sugar[i % 5], [x, i === 4 ? 17 : 2.7, star[2] + z], { spin: r, rough: 0.4 })),
    ...[[-40, -26, 70], [40, -26, -60], [-29, -2, 35], [30, 0, -30]].map(([x, z, r], i) => it('pa', sugar[(i + 2) % 5], [x, 2, z], { spin: r, rough: 0.4 }))] });
  S['06-b'] = tray([0, 0, 3], 66, 450, { items: [it('06', C.ivory, [0, 0, 0], { two: [2.05, C.teal] })], sun: [-190, 130, -40], span: 200 });
  const c7 = size('07')[1] / 2 - 96, dish = (a, k) => { const q = rad(270 + a), i = Math.hypot(Math.cos(q), 1) && (() => { const s = Math.sin(q); return 28 * s + Math.sqrt(46 ** 2 - (28 * Math.cos(q)) ** 2); })(), r = i + (65 - i) * k; return [r * Math.cos(q), -(r * Math.sin(q) - 28 - c7)]; };
  const glass = [0, 3, c7];
  S['07-a'] = tray([0, 24, -4], 34, 470, { bg: C.navy, span: 200, items: [it('07', C.ivory, [0, 0, 0], { two: [2.05, C.ochre] }), it('p9', '#c2551f', glass, { clear: 0.92, rough: 0.25 }), it('p8', '#e8f4f6', glass, { clear: 0.13, rough: 0.1 }), ...lay('date', dish, [[-76, 0.52, 90], [-58, 0.5, 80], [-41, 0.3, 0], [-37, 0.78, 6], [-19, 0.25, 84], [-15, 0.74, 0], [4, 0.27, 6], [6, 0.77, -8], [25, 0.3, 90], [27, 0.78, 4], [44, 0.35, 10], [60, 0.52, 80], [77, 0.52, 92]], 2.7, brown)] });
  S['07-b'] = tray([0, 0, 2], 62, 370, { items: [it('07', C.plum, [0, 0, 0], { two: [2.05, C.ivory] })], sun: [-190, 130, -40] });
  const a8 = inside(85, 57, 36, 2.8, -85 + size('08')[1] / 2);
  S['08-a'] = tray([0, 18, 0], 36, 430, { bg: C.sage, span: 210, items: [it('08', C.ivory), ...[0, 1].flatMap(l => lay('pa', a8, [-52, -40, -28, -16, -4, 8, 20, 32, 44, 54].flatMap((a, i) => [[a + 5 * l, 0.27, 70 * i], [a + 6 + 3 * l, 0.72, 50 * i + 30]]), 2.4 + 15 * l, l ? sugar : [...sugar].reverse()))] });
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
    const item = [it(n, '#b9c0c6', [0, 0, 0], { edges: '#3d4a57', rough: 0.8 })], r = Math.hypot(w, d, h);
    S['g-' + n] = { ...plain, ...from([0, h / 2, 0], up ? 24 : 0, up ? 24 : 48, r * 4.1), w: 1080, h: 1080, fov: 15.5, items: item };
    const vh = up ? h : d, mm = Math.max(w / 620, vh / 700), far = (900 * mm) / 2 / Math.tan(rad(1.5));  // mm per pixel, 760 x 900 picture
    S['h-' + n] = { ...plain, w: 760, h: 900, fov: 3, look: [0, up ? h / 2 : 0, 0], cam: up ? [0, h / 2, far] : [0, far, 1], sun: up ? [-140, 160, 200] : [-140, 200, -120], items: item };
  }

  // ---- the whole set
  const stands = (n, color, x, z, more = {}, lean = 82) => it(n, color, [x, (size(n)[1] / 2) * Math.sin(rad(lean)), z], { rot: [lean, 0, 0], ...more });
  const dates = (n, at, spots, dx, dz) => lay('date', at, spots, 2.7, brown).map(d => ({ ...d, pos: [d.pos[0] + dx, d.pos[1], d.pos[2] + dz] }));
  const lamp = (x, y, z) => light(x, y, z), W = { w: 2400, h: 1800, n: 72 };
  S['bundle-a'] = { ...night, ...W, bg: '#6a5f63', back: '#2b2836', skyI: 1.05, sunI: 0.5, ...from([0, 58, -40], 0, 27, 1390), fov: 31, span: 620, items: [
    stands('15', C.navy, -330, -250, { two: [3.7, C.ochre] }), stands('14', C.teal, -152, -262, { two: [2.41, C.ivory] }), stands('16', C.ochre, 168, -262), stands('13', C.ivory, 338, -250),
    it('01', C.ivory, [8, 0, -205], { spin: 8 }), ...lamp(8, 0, -205),
    it('04', C.clay, [-300, 0, -112]), ...lamp(-300, 2.4, -112), it('12', C.ivory, [-168, 0, -110]), ...lamp(-168, 3, -108),
    it('03', C.ivory, [150, h3, -88], { rot: [90, 172, 0] }), ...lamp(147, 22.2, -109), it('02', C.sage, [298, 0, -112]), ...lamp(298, 2.4, -112),
    it('11', C.ochre, [-44, 0, -92], { spin: 10 }), ...taper(-44, -92, true).map(t => t),
    it('08', C.ivory, [-352, 0, 62]), ...[-46, -30, -14, 2, 18, 34, 48].flatMap((a, i) => lay('pa', a8, [[a, 0.28, 60 * i], [a + 7, 0.73, 45 * i]], 2.4, sugar.slice(i % 5).concat(sugar))).map(d => ({ ...d, pos: [d.pos[0] - 352, d.pos[1], d.pos[2] + 62] })),
    it('05', C.navy, [-150, 0, 96], { two: [2.05, C.ivory] }), ...dates('05', a5, two, -150, 96),
    it('10', C.teal, [14, 0, 36], { spin: 22.5 }), ...lamp(14, 3, 36),
    it('07', C.plum, [70, 0, 172], { two: [2.05, C.ivory] }),
    it('09', C.ivory, [236, 0, 104]), ...cups.flatMap(p => light(p[0] + 236, p[1], p[2] + 104)),
    it('06', C.clay, [398, 0, 20], { two: [2.05, C.ivory] }),
  ], glow: [[8, 33, -205, 12000], [-300, 36, -112, 9000], [147, 56, -109, 12000], [298, 36, -112, 9000], [14, 34, 36, 7000], [-168, 36, -102, 5200], [236, 60, 124, 5200]] };
  return S;
};
