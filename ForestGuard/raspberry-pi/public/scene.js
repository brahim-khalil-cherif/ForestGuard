// Scène 3D du site (adaptée de ForestGuard_Maquette_3D_1) — branchée sur les vraies mesures
(() => {
'use strict';
const canvas = document.getElementById('scene'), wrap = canvas.parentElement;
const G = 0.6, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const css = document.createElement('style');
css.textContent = '.lbl{position:absolute;left:0;top:0;pointer-events:none;font-size:11px;font-weight:600;color:#fff;background:rgba(12,36,27,.88);border:1px solid #F2B705;border-radius:8px;padding:3px 8px;white-space:nowrap;display:none}#scene{touch-action:none;cursor:grab}';
document.head.appendChild(css);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1a14); scene.fog = new THREE.Fog(0x0a1a14, 14, 34);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
scene.add(new THREE.HemisphereLight(0xcfe8d8, 0x0b2a1c, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6 }); scene.add(sun);
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: .05 }, o));
const add = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (p || scene).add(o); return o; };

// Socle, terrain, forêt
add(new THREE.BoxGeometry(10.4, .4, 7.4), M(0x3b2a1c), 0, .2, 0);
add(new THREE.BoxGeometry(10, .2, 7), M(0x1e7a4a), 0, .5, 0);
const trees = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const zones = [[-2, 0, 1.7], [2.8, .4, 2.1], [-1.8, 1.1, 1.1]];
for (let i = 0, n = 0; n < 30 && i < 500; i++) {
  const x = (rnd() - .5) * 9.2, z = (rnd() - .5) * 6.2; if (zones.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; n++;
  const t = new THREE.Group(); t.position.set(x, G, z); t.scale.setScalar(.7 + rnd() * .7); t.userData.ph = rnd() * 6;
  add(new THREE.CylinderGeometry(.07, .09, .4, 6), M(0x5a3b22), 0, .2, 0, t);
  [[.55, .9, .45], [.42, .8, .95], [.3, .7, 1.4]].forEach(([r, h, y], j) => add(new THREE.ConeGeometry(r, h, 7), M(j % 2 ? 0x2e9e57 : 0x1b6b40), 0, y + .2, 0, t));
  scene.add(t); trees.push(t);
}
// Nœud ForestGuard
const nodeG = new THREE.Group(); nodeG.position.set(-2, G, 0); scene.add(nodeG);
add(new THREE.CylinderGeometry(.06, .07, 2.1, 10), M(0x9aa8a0), 0, 1.05, 0, nodeG);
add(new THREE.BoxGeometry(.95, .7, .5), M(0xeef3ef), 0, 2.3, 0, nodeG);
add(new THREE.BoxGeometry(.2, .28, .1), M(0x2d7fd0), -.28, 2.38, .3, nodeG); add(new THREE.BoxGeometry(.14, .18, .02), M(0x123a66), -.28, 2.38, .36, nodeG);
add(new THREE.BoxGeometry(.3, .3, .04), M(0x7a1f1f), .18, 2.4, .27, nodeG); add(new THREE.SphereGeometry(.07, 12, 10), M(0x111111, { emissive: 0x551111 }), .18, 2.4, .31, nodeG);
add(new THREE.CylinderGeometry(.1, .1, .1, 16), M(0x151515), -.28, 2.1, .27, nodeG).rotation.x = Math.PI / 2;
const led = add(new THREE.SphereGeometry(.06, 16, 12), M(0x2e9e57, { emissive: 0x2e9e57, emissiveIntensity: 1.2 }), .3, 2.12, .26, nodeG);
add(new THREE.SphereGeometry(.16, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff, { transparent: true, opacity: .85 }), 0, 2.65, 0, nodeG);
add(new THREE.CylinderGeometry(.02, .02, .8, 8), M(0x222222), .4, 2.95, -.1, nodeG);
add(new THREE.SphereGeometry(.05, 10, 8), M(0xF2B705, { emissive: 0xF2B705 }), .4, 3.37, -.1, nodeG);
// Raspberry Pi + écran du dashboard
const gwG = new THREE.Group(); gwG.position.set(2.8, G, .6); scene.add(gwG);
add(new THREE.BoxGeometry(2.8, .08, 2.4), M(0x2a3b33), .2, .04, -.2, gwG);
add(new THREE.BoxGeometry(.8, .3, .5), M(0xeef3ef), -.6, .23, .5, gwG);
add(new THREE.CylinderGeometry(.02, .02, .9, 8), M(0x222222), -.35, .7, .4, gwG);
add(new THREE.CylinderGeometry(.05, .07, .5, 10), M(0x9aa8a0), .6, .33, -.5, gwG);
const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
const scr = new THREE.Mesh(new THREE.BoxGeometry(1.5, .95, .06), [M(0x111111), M(0x111111), M(0x111111), M(0x111111), new THREE.MeshBasicMaterial({ map: tex }), M(0x111111)]);
scr.position.set(.6, .95, -.5); scr.rotation.y = -.4; gwG.add(scr);
// Ondes Wi-Fi, buzzer, paquet
const wave = col => { const m = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: THREE.DoubleSide })); scene.add(m); return m; };
const wifi = [0, 1, 2].map(() => { const m = wave(0xF2B705); m.rotation.x = -Math.PI / 2; m.position.set(-2, G + 2.3, 0); return m; });
const bz = nodeG.localToWorld(V3(-.28, 2.1, .34)); const buz = [0, 1].map(() => { const m = wave(0xE5383B); m.position.copy(bz); return m; });
const A = nodeG.localToWorld(V3(.4, 3.4, -.1)), B = gwG.localToWorld(V3(-.35, 1.15, .4)), curve = new THREE.QuadraticBezierCurve3(A, V3(.4, G + 4.6, .3), B);
const pkt = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshBasicMaterial({ color: 0xF2B705 })); scene.add(pkt);
// Feu
const fireG = new THREE.Group(); fireG.position.set(-1.8, G, 1.1); scene.add(fireG);
add(new THREE.CylinderGeometry(.06, .06, .7, 6), M(0x3b2a1c), 0, .06, 0, fireG).rotation.z = 1.2; add(new THREE.CylinderGeometry(.06, .06, .7, 6), M(0x3b2a1c), 0, .06, 0, fireG).rotation.z = -1.2;
const flames = [[0, .55, .3, 0xFF7A1A], [.18, .4, .2, 0xF2B705], [-.18, .45, .22, 0xFF4a1a], [.05, .7, .18, 0xF2B705], [-.05, .35, .2, 0xFF7A1A]].map(([x, h, r, c]) => { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h * 1.6, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); f.position.set(x, h * .8, 0); fireG.add(f); return f; });
const fireL = new THREE.PointLight(0xff7a1a, 0, 7); fireL.position.set(-1.8, G + .9, 1.1); scene.add(fireL);
const EN = 50, ep = new Float32Array(EN * 3), ev = []; for (let i = 0; i < EN; i++) { ep.set([(rnd() - .5) * .5, rnd() * 1.6, (rnd() - .5) * .5], i * 3); ev.push(.3 + rnd() * .6); }
const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
fireG.add(new THREE.Points(eg, new THREE.PointsMaterial({ color: 0xF2B705, size: .07 })));

// Niveaux (ALERTE = SUSPECT dans la maquette)
const L = { NORMAL: { c: 0x2e9e57, bg: 0x0a1a14, fire: 0, buz: 0, msg: 'Conditions normales' }, VIGILANCE: { c: 0xF2B705, bg: 0x1f1a0a, fire: 0, buz: 0, msg: 'Chaleur élevée ou air très sec' },
SUSPECT: { c: 0xFF7A1A, bg: 0x24120a, fire: .55, buz: 1, msg: 'Flamme ou présence détectée' }, DANGER: { c: 0xE5383B, bg: 0x2b0c0e, fire: 1.15, buz: 1, msg: 'Flamme + conditions anormales' },
OFF: { c: 0x8a948d, bg: 0x0a1a14, fire: 0, buz: 0, msg: 'Nœud hors ligne' } };
const ALIAS = { ALERTE: 'SUSPECT' }, PRESET = { NORMAL: ['26,8', '48', 'Non'], VIGILANCE: ['37,2', '24', 'Non'], SUSPECT: ['31,5', '39', 'Oui'], DANGER: ['39,0', '22', 'Oui'], OFF: ['--', '--', '--'] };
const hex = n => '#' + n.toString(16).padStart(6, '0'); let cur = 'NORMAL', data = null, fs = 0, showLbl = true, lastUse = 0;
function screen() {
const l = L[cur]; cx.fillStyle = hex(l.c); cx.fillRect(0, 0, 512, 320); cx.fillStyle = 'rgba(0,0,0,.28)'; cx.fillRect(0, 0, 512, 56);
cx.fillStyle = cur === 'VIGILANCE' ? '#231800' : '#fff'; cx.font = 'bold 26px Georgia'; cx.fillText('ForestGuard', 20, 38);
cx.font = 'bold 54px Georgia'; cx.fillText(cur === 'SUSPECT' ? 'ALERTE' : cur === 'OFF' ? 'HORS LIGNE' : cur, 20, 150);
cx.font = '22px sans-serif'; cx.fillText(l.msg, 20, 190); cx.font = 'bold 26px sans-serif';
const v = data ? [data.t.toFixed(1).replace('.', ','), String(Math.round(data.h)), data.flame ? 'Oui' : 'Non'] : PRESET[cur];
  cx.fillText(v[0] + ' °C', 20, 250); cx.fillText(v[1] + ' %', 190, 250); cx.fillText('Flamme : ' + v[2], 300, 250);
  cx.font = '13px sans-serif'; cx.fillText(data ? 'mesures réelles' : 'simulation', 20, 300); tex.needsUpdate = true;
}
function setLevel(n) { n = ALIAS[n] || n; if (!L[n]) return; cur = n; const l = L[n]; led.material.color.setHex(l.c); led.material.emissive.setHex(l.c); screen(); }
function setData(d) { data = d; screen(); }

// Caméra
const view = { az: .7, el: .55, r: 13, t: V3(0, 1, 0) }, tgt = { az: .7, el: .55, r: 13, t: V3(0, 1, 0) };
const VIEWS = { forêt: { az: .7, el: .55, r: 13, t: V3(0, 1, 0) }, nœud: { az: .45, el: .2, r: 5.2, t: V3(-2, G + 2.2, .3) }, passerelle: { az: -.5, el: .35, r: 6.2, t: V3(3, G + .8, .2) } };
function goto(k) { const v = VIEWS[k]; Object.assign(tgt, { az: v.az, el: v.el, r: v.r }); tgt.t.copy(v.t); lastUse = performance.now(); }
const zoom = d => { tgt.r = Math.max(4, Math.min(20, tgt.r + d)); lastUse = performance.now(); };
const ptr = new Map(); let pd = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.style.cursor = 'grabbing'; });
const up = e => { ptr.delete(e.pointerId); canvas.style.cursor = 'grab'; pd = 0; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('pointermove', e => { if (!ptr.has(e.pointerId)) return; const o = ptr.get(e.pointerId); lastUse = performance.now();
if (ptr.size === 1) { tgt.az -= (e.clientX - o[0]) * .006; tgt.el = Math.max(.05, Math.min(1.4, tgt.el + (e.clientY - o[1]) * .005)); }
ptr.set(e.pointerId, [e.clientX, e.clientY]);
if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) tgt.r = Math.max(4, Math.min(20, tgt.r * pd / d)); pd = d; } });
canvas.addEventListener('wheel', e => { e.preventDefault(); tgt.r = Math.max(4, Math.min(20, tgt.r * (1 + e.deltaY * .001))); lastUse = performance.now(); }, { passive: false });
const $ = id => document.getElementById(id);
$('zoomIn').onclick = () => zoom(-1.4); $('zoomOut').onclick = () => zoom(1.4); $('reset').onclick = () => goto('forêt');
const tools = wrap.querySelector('.map-tools');
[[' ', 'Vue sur le nœud', () => goto('nœud')], ['🖥', 'Vue sur le Raspberry Pi', () => goto('passerelle')], ['Aa', 'Afficher ou masquer les étiquettes', () => { showLbl = !showLbl; }]].forEach(([t, ttl, f]) => {
const b = document.createElement('button'); b.textContent = t; b.title = ttl; b.setAttribute('aria-label', ttl); b.onclick = f; tools.appendChild(b); });
// Étiquettes
const labels = [['DHT11 · température et humidité', nodeG, V3(-.28, 2.55, .3)], ['KY-026 · flamme', nodeG, V3(.18, 2.58, .3)], ['HC-SR505 · mouvement', nodeG, V3(0, 2.85, 0)], ['Buzzer', nodeG, V3(-.28, 1.95, .3)], ['ESP32 + WiFi', nodeG, V3(0, 2.05, .1)], ['Raspberry Pi · ForestGuard', gwG, V3(-.6, .55, .5)], ['Tableau de bord', gwG, V3(.6, 1.5, -.5)]]
.map(([t, g, p]) => { const d = document.createElement('div'); d.className = 'lbl'; d.textContent = t; wrap.appendChild(d); return { d, g, p }; });
// Boucle
const clock = new THREE.Clock(), bgc = new THREE.Color();
function resize() { const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(wrap); resize();
function loop() {
requestAnimationFrame(loop);
const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, l = L[cur];
if (!wrap.offsetParent) return; // page masquée : on ne dessine pas
const W = wrap.clientWidth, H = wrap.clientHeight;
if (performance.now() - lastUse > 5000 && tgt.t.distanceTo(VIEWS.forêt.t) < .01) tgt.az += dt * .08;
const k = 1 - Math.pow(.001, dt); view.az += (tgt.az - view.az) * k; view.el += (tgt.el - view.el) * k; view.r += (tgt.r - view.r) * k; view.t.lerp(tgt.t, k);
camera.position.set(view.t.x + view.r * Math.cos(view.el) * Math.sin(view.az), view.t.y + view.r * Math.sin(view.el), view.t.z + view.r * Math.cos(view.el) * Math.cos(view.az)); camera.lookAt(view.t);
bgc.setHex(l.bg); scene.background.lerp(bgc, .05); scene.fog.color.copy(scene.background);
fs += (l.fire - fs) * .06; fireG.visible = fs > .03; fireG.scale.setScalar(Math.max(fs, .01)); fireL.intensity = fs * 2.4 * (.8 + .2 * Math.sin(t * 17));
flames.forEach((f, i) => f.scale.y = .8 + .35 * Math.sin(t * 9 + i * 1.7));
for (let i = 0; i < EN; i++) { ep[i * 3 + 1] += ev[i] * dt; if (ep[i * 3 + 1] > 2) ep[i * 3 + 1] = 0; } eg.attributes.position.needsUpdate = true;
led.material.emissiveIntensity = cur === 'DANGER' ? 1.2 + Math.sin(t * 10) : 1.2;
wifi.forEach((m, i) => { const u = ((t * .5 + i / 3) % 1); m.scale.setScalar(.3 + u * 4.5); m.material.opacity = cur === 'OFF' ? 0 : (1 - u) * .55; });
buz.forEach((m, i) => { const u = ((t * 1.6 + i / 2) % 1); m.quaternion.copy(camera.quaternion); m.scale.setScalar(.12 + u * .7); m.material.opacity = l.buz ? (1 - u) * .8 : 0; });
const u = (t % 3) / 3; pkt.position.copy(curve.getPoint(u)); pkt.material.color.setHex(l.c); pkt.visible = cur !== 'OFF';
trees.forEach(tr => tr.rotation.z = Math.sin(t * 1.2 + tr.userData.ph) * .025);
labels.forEach(o => { if (!showLbl) { o.d.style.display = 'none'; return; } const v = o.g.localToWorld(o.p.clone()).project(camera);
  if (v.z > 1) { o.d.style.display = 'none'; return; } o.d.style.display = 'block'; o.d.style.transform = `translate(${(v.x * .5 + .5) * W + 8}px,${(-v.y * .5 + .5) * H - 24}px)`; });
  renderer.render(scene, camera);
}
loop(); screen();
window.FGscene = { setLevel, setData, goto };
})();
