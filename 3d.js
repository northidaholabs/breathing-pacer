// 3D frog test: the same breath timing as the pacer, with a frog that fills its belly
// and throat on the in-breath. The camera never moves. Everything is built from simple
// shapes in code, so there are no model files to load.
import * as THREE from './vendor/three.module.min.js';

const $ = id => document.getElementById(id);
const body = document.body, dots = $('dots'), go = $('go'), stopBtn = $('stop'), status = $('status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Settings: borrow pace, length and rhythm from the pacer on this device ----------
const cfg = { pace: 10, breaths: 5, rhythm: 'even' };
try {
  const o = JSON.parse(localStorage.getItem('breathing-pacer-settings-v1') || '{}');
  if (Number.isFinite(o.pace) && o.pace >= 7 && o.pace <= 14) cfg.pace = o.pace;
  if (Number.isInteger(o.breaths) && o.breaths >= 1 && o.breaths <= 20) cfg.breaths = o.breaths;
  if (o.rhythm === 'longout') cfg.rhythm = 'longout';
} catch {}

// ---------- Timing (same as app.js) ----------
const period = 60 / cfg.pace;
const settle = Math.min(0.5, period * 0.06);
const inTime = (period - settle) * (cfg.rhythm === 'longout' ? 0.45 : 0.5);
const outTime = period - settle - inTime;
const ease = x => (1 - Math.cos(Math.PI * x)) / 2;

// ---------- Scene ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  body.dataset.state = 'nogl';
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
const target = new THREE.Vector3(0, 0.75, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0x7fa88a, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(2.5, 5, 4);
scene.add(sun);

const mat = hex => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, metalness: 0 });
const ball = (r, hex, seg = 40) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat(hex));
const GREEN = 0x5BBF4A, LIGHT = 0xD9F2A6, PALE = 0xF1F8D6, DARK = 0x1F2A33;

// Pond and lily pad. The notch in the pad faces away from the camera.
const pond = new THREE.Mesh(new THREE.CircleGeometry(30, 64), mat(0xB4DFF5));
pond.rotation.x = -Math.PI / 2; pond.position.y = -0.07;
scene.add(pond);
const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.12, 64, 1, false, Math.PI + 0.32, Math.PI * 2 - 0.64), mat(0x3E9B4F));
scene.add(pad);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.065; shadow.scale.set(1.05, 0.85, 1);
scene.add(shadow);

// The frog. Body is an ellipsoid; face parts sit on its surface.
const frog = new THREE.Group(), puff = new THREE.Group();
const BASE_Y = 0.82, RX = 1.15, RY = 0.85, RZ = 1.0;
frog.position.y = BASE_Y;
frog.add(puff);
scene.add(frog);

const torso = ball(1, GREEN, 56); torso.scale.set(RX, RY, RZ); puff.add(torso);
const belly = ball(0.8, LIGHT); belly.scale.set(0.95, 0.42, 0.62); belly.position.set(0, -0.5, 0.4); puff.add(belly);

// A point on the body surface in front, for a given x and y.
const front = (x, y, lift = 0.012) => new THREE.Vector3(x, y, RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2)) + lift);

// Throat pouch: small at rest, round and full at the top of the breath.
const pouch = ball(0.42, PALE); pouch.position.set(0, -0.3, 0.7); puff.add(pouch);

// Mouth: a tube that follows the body surface. Two shapes, a small smile and a big happy one.
function smile(dip, width) {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; pts.push(front(width * t, 0.02 - dip * (1 - t * t))); }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.032, 8), mat(DARK));
}
const mouth = smile(0.1, 0.5), grin = smile(0.22, 0.56);
grin.visible = false;
puff.add(mouth, grin);

// Cheeks.
for (const sx of [-1, 1]) {
  const c = ball(0.13, 0xF7A8BC, 24); c.position.copy(front(0.66 * sx, 0.02, 0.02)); c.scale.set(1, 0.65, 0.25);
  c.lookAt(c.position.clone().multiplyScalar(2)); puff.add(c);
}

// Eyes on top: a green bump, then the white, pupil and a highlight (these blink), or a happy closed arc.
const lids = [], happy = [];
for (const sx of [-1, 1]) {
  const bump = ball(0.34, GREEN); bump.position.set(0.47 * sx, 0.7, 0.3); puff.add(bump);
  const open = new THREE.Group(); open.position.set(0, 0.04, 0.14); bump.add(open);
  const white = ball(0.27, 0xFFFFFF); open.add(white);
  const pupil = ball(0.135, DARK, 28); pupil.position.set(0.02 * -sx, 0.02, 0.2); open.add(pupil);
  const shine = ball(0.045, 0xFFFFFF, 16); shine.position.set(0.05, 0.08, 0.3); open.add(shine);
  lids.push(open);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 28, Math.PI), mat(DARK));
  arc.position.set(0, 0.02, 0.33); arc.visible = false; bump.add(arc);
  happy.push(arc);
}

// Legs and feet.
for (const sx of [-1, 1]) {
  const thigh = ball(0.5, GREEN); thigh.scale.set(1.05, 0.62, 1.4); thigh.position.set(0.98 * sx, -0.5, -0.12); frog.add(thigh);
  const back = ball(0.3, LIGHT, 24); back.scale.set(1.2, 0.3, 1.3); back.position.set(1.1 * sx, -0.78, 0.42); frog.add(back);
  const hand = ball(0.22, LIGHT, 24); hand.scale.set(1.3, 0.45, 1.4); hand.position.set(0.48 * sx, -0.78, 0.74); frog.add(hand);
}

// ---------- Layout: keep the whole frog in view on any screen shape ----------
function fit() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  renderer.setSize(w, h, false);
  camera.aspect = aspect;
  const dist = 8.6 / Math.min(1, Math.max(0.52, aspect));
  camera.position.set(0, dist * 0.24, dist);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  draw();
}

// ---------- Pose ----------
// p is how full the breath is, 0 to 1.
function pose(p, hop = 0) {
  const k = reduced ? 0.6 : 1;
  puff.scale.set(1 + 0.07 * p * k, 1 + 0.1 * p * k, 1 + 0.07 * p * k);
  const ps = 0.42 + 0.58 * p;
  pouch.scale.set(ps * 1.05, ps * 0.82, ps * 0.85);
  frog.position.y = BASE_Y + 0.04 * p * k + hop;
  shadow.scale.set((1.05 + 0.06 * p) * (1 - hop * 0.6), (0.85 + 0.05 * p) * (1 - hop * 0.6), 1);
  shadow.material.opacity = 0.16 * (1 - hop);
}
function face(isHappy) {
  lids.forEach(l => { l.visible = !isHappy; });
  happy.forEach(a => { a.visible = isHappy; });
  mouth.visible = !isHappy; grin.visible = isHappy;
}

// ---------- Drawing only when something changes, to save battery ----------
let queued = false;
function draw() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; renderer.render(scene, camera); }); } }

// A slow, rare blink so the frog looks alive while it waits.
let blinkUntil = 0;
function blinkSoon() { setTimeout(() => { blinkUntil = performance.now() + 160; tickBlink(); blinkSoon(); }, 4000 + Math.random() * 4000); }
function tickBlink() {
  const left = blinkUntil - performance.now();
  const y = left > 0 ? Math.max(0.08, Math.abs(left / 80 - 1)) : 1;
  lids.forEach(l => { l.scale.y = y; });
  draw();
  if (left > 0) requestAnimationFrame(tickBlink);
}

// ---------- Session ----------
let t0 = 0, raf = 0, last = -1;
function setDots(done) {
  dots.innerHTML = '';
  for (let i = 0; i < cfg.breaths; i++) { const li = document.createElement('li'); if (i < done) li.className = 'done'; dots.append(li); }
}
function start() {
  if (body.dataset.state === 'run') return;
  body.dataset.state = 'run';
  face(false); setDots(0); last = -1;
  status.textContent = 'Breathing with the frog.';
  t0 = performance.now() + 600;   // a short pause before the first breath
  raf = requestAnimationFrame(frame);
  stopBtn.focus();
}
function frame(now) {
  const t = (now - t0) / 1000;
  if (t < 0) { raf = requestAnimationFrame(frame); return; }
  const i = Math.floor(t / period);
  if (i >= cfg.breaths) return finish(now);
  if (i !== last) { if (last >= 0) setDots(i); last = i; }
  const u = t - i * period;
  const p = u < inTime ? ease(u / inTime) : u < inTime + outTime ? 1 - ease((u - inTime) / outTime) : 0;
  pose(p);
  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}
function finish(now) {
  setDots(cfg.breaths);
  face(true);
  status.textContent = 'All done.';
  body.dataset.state = 'done';
  go.textContent = 'Again';
  go.focus();
  if (reduced) { pose(0); draw(); return; }
  const h0 = now;
  (function hop(n) {
    const x = Math.min(1, (n - h0) / 650);
    pose(0, Math.sin(Math.PI * x) * 0.32);
    renderer.render(scene, camera);
    if (x < 1) requestAnimationFrame(hop);
  })(now);
}
function stop() {
  cancelAnimationFrame(raf);
  body.dataset.state = 'idle';
  face(false); pose(0); setDots(0); draw();
  status.textContent = 'Stopped.';
  go.textContent = 'Start';
  go.focus();
}

go.addEventListener('click', start);
stopBtn.addEventListener('click', stop);
addEventListener('keydown', e => { if (e.key === 'Escape' && body.dataset.state === 'run') stop(); });
addEventListener('resize', fit);

setDots(0); pose(0); face(false); fit(); blinkSoon();
