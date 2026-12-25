// Studio pictures of the STL files: the real geometry lit by three.js, no AI images.
// Each picture averages many frames; every frame moves the sun, one sky light and the camera a little,
// which gives soft shadows and smooth edges.
// Run: node render.js <stl folder> <layouts.json> <three package folder> <out folder> [--only=06,07] [--draft] [--scenes=other/scenes.js]
const fs = require('fs'), http = require('http'), path = require('path'), { chromium } = require('playwright');
const [stl, lay, three, out] = process.argv.slice(2, 6).map(p => path.resolve(p));
const SCENES = path.resolve((process.argv.find(x => x.startsWith('--scenes=')) || '').slice(9) || path.join(__dirname, 'scenes.js')), DRAFT = process.argv.includes('--draft'), ONLY = ((process.argv.find(a => a.startsWith('--only=')) || '').slice(7) || '').split(',').filter(Boolean);

const PAGE = `<!doctype html><meta charset="utf-8"><style>body{margin:0}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/":"/three/"}}</script><script type="module">
import * as T from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
const R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
document.body.append(R.domElement); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(1);
const cache = {}, load = async f => cache[f] ||= await new STLLoader().loadAsync('/stl/' + f).then(g => (g.computeVertexNormals(), g));
const quad = (frag, blend) => { const s = new T.Scene(), m = new T.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, transparent: blend, blending: blend ? T.CustomBlending : T.NoBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main(){ ' + frag + ' }' });
  s.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); return { s, u: m.uniforms }; };
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const add = quad('gl_FragColor = vec4(texture2D(t, u).rgb * k, 1.);', true);
const show = quad('vec3 c = texture2D(t, u).rgb * k; c = min(c, 0.7) + max(c - 0.7, 0.) / (1. + max(c - 0.7, 0.) * 2.2); c = mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1./2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, 1.);', false);
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
// scene: { w,h,bg,back, cam,look,fov, span, sun:[x,y,z], sunI, skyI, exposure, n, items:[{ f,color,pos,rot,spin,two:[z,color],clear,lit,rough,edges }], nofloor, fog:[near,far], glow:[[x,y,z,power]] }
window.shot = async s => {
  R.setSize(s.w, s.h);
  const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, one = new T.WebGLRenderTarget(s.w, s.h, o), sum = new T.WebGLRenderTarget(s.w, s.h, o);
  const S = new T.Scene(); S.background = new T.Color(s.back || s.bg); if (s.fog) S.fog = new T.Fog(s.back, ...s.fog);
  const e = s.span || 260, light = (c, i) => { const l = new T.DirectionalLight(c, i); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.18;
    Object.assign(l.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 10, far: 2600 }); l.target.position.set(...(s.look || [0, 0, 0])); S.add(l, l.target); return l; };
  const sun = light('#fff0da', s.sunI ?? 2.3), sky = light('#e8f0ff', s.skyI ?? 2.6), c0 = new T.Vector3(...(s.look || [0, 0, 0]));
  const floor = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.MeshStandardMaterial({ color: s.bg, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; if (!s.nofloor) S.add(floor);
  for (const it of s.items) {
    const m = new T.MeshStandardMaterial({ color: it.color, roughness: it.rough ?? 0.55, metalness: 0, ...(it.clear ? { transparent: true, opacity: it.clear, depthWrite: false } : {}), ...(it.lit ? { emissive: it.color, emissiveIntensity: it.lit } : {}) });
    if (it.two) m.onBeforeCompile = h => {   // second filament colour above a layer height
      h.uniforms.zc = { value: it.two[0] }; h.uniforms.c2 = { value: new T.Color(it.two[1]) };
      h.vertexShader = 'varying float vZ;\\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\\nvZ = position.z;');
      h.fragmentShader = 'uniform float zc; uniform vec3 c2; varying float vZ;\\n' + h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\\nif (vZ > zc) diffuseColor.rgb = c2;');
    };
    const b = new T.Mesh(await load(it.f), m), g = new T.Group(); b.castShadow = !(it.clear || it.lit); b.receiveShadow = !it.lit;
    b.rotation.x = -Math.PI / 2; b.rotation.z = (it.spin || 0) * Math.PI / 180; g.add(b);
    if (it.edges) b.add(new T.LineSegments(new T.EdgesGeometry(b.geometry, 28), new T.LineBasicMaterial({ color: it.edges })));
    g.position.set(...(it.pos || [0, 0, 0])); g.rotation.set(...(it.rot || [0, 0, 0]).map(d => d * Math.PI / 180), 'YXZ'); S.add(g);
  }
  const lamps = (s.glow || []).map(q => { const l = new T.PointLight('#ffae55', q[3], 0, 2); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.25; l.shadow.camera.near = 4; l.shadow.camera.far = 900; S.add(l); return [l, q]; });
  const C = new T.PerspectiveCamera(s.fov || 24, s.w / s.h, 20, 9000); C.position.set(...s.cam); C.lookAt(c0);
  const N = s.n || 72, dir = new T.Vector3(...(s.sun || [-170, 210, 60])).normalize(), t1 = new T.Vector3(0, 1, 0).cross(dir).normalize(), t2 = dir.clone().cross(t1);
  R.setRenderTarget(sum); R.setClearColor(0, 1); R.clear(); add.u.t.value = one.texture; add.u.k.value = 1 / N;
  for (let i = 0; i < N; i++) {
    const a = 2 * Math.PI * halton(i + 1, 2), r = 0.085 * Math.sqrt(halton(i + 1, 3)), d = dir.clone().addScaledVector(t1, r * Math.cos(a)).addScaledVector(t2, r * Math.sin(a)).normalize();
    sun.position.copy(c0).addScaledVector(d, 1200);
    const y = 0.06 + 0.94 * halton(i + 1, 5), q = Math.sqrt(1 - y * y), f = 2 * Math.PI * halton(i + 1, 7); sky.position.copy(c0).add(new T.Vector3(q * Math.cos(f), y, q * Math.sin(f)).multiplyScalar(1200));
    for (const [l, p] of lamps) l.position.set(p[0] + 5 * (halton(i + 1, 3) - 0.5), p[1] + 5 * (halton(i + 1, 5) - 0.5), p[2] + 5 * (halton(i + 1, 2) - 0.5));
    C.setViewOffset(s.w, s.h, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, s.w, s.h);
    R.autoClear = true; R.setRenderTarget(one); R.render(S, C);
    R.autoClear = false; R.setRenderTarget(sum); R.render(add.s, flat);
  }
  R.autoClear = true; R.setRenderTarget(null); show.u.t.value = sum.texture; show.u.k.value = s.exposure || 1; R.render(show.s, flat);
  one.dispose(); sum.dispose(); return R.domElement.toDataURL('image/jpeg', 0.92);
};
window.ready = true;
</script>`;

const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end(PAGE); }
  const base = u.startsWith('/three/') ? three : u.startsWith('/stl/') ? stl : null, f = base && path.join(base, u.replace(/^\/(three|stl)\//, ''));
  if (!f || !f.startsWith(base) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); fs.createReadStream(f).pipe(r);
});

(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(k => server.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.setDefaultTimeout(240000); p.on('pageerror', e => console.error('page:', e.message)); p.on('console', m => m.type() === 'error' && console.error('console:', m.text().slice(0, 300)));
  await p.goto(`http://127.0.0.1:${server.address().port}/`); await p.waitForFunction('window.ready');
  const scenes = require(SCENES)(fs.readdirSync(stl).filter(f => f.endsWith('.stl')).sort(), JSON.parse(fs.readFileSync(lay)));
  for (const [name, s] of Object.entries(scenes)) {
    if (ONLY.length && !ONLY.some(o => name.startsWith(o))) continue;
    if (DRAFT) { s.w /= 2; s.h /= 2; s.n = 24; }
    const t = Date.now(), d = await p.evaluate(x => window.shot(x), s);
    fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); console.log('✓', name, ((Date.now() - t) / 1000).toFixed(1) + 's');
  }
  await b.close(); server.close();
})().catch(e => { console.error(e.message.slice(0, 800)); process.exit(1); });
