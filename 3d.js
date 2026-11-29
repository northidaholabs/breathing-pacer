// 3D frog test: the same breath timing as the pacer, with a frog that fills its belly
// and throat on the in-breath. The camera never moves. Everything is built from simple
// shapes in code, so there are no model files to load.
import * as THREE from './vendor/three.module.min.js';

const $ = id => document.getElementById(id);
const body = document.body, dots = $('dots'), go = $('go'), stopBtn = $('stop'), status = $('status'), soundBtn = $('sound');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Settings: borrow pace, length and rhythm from the pacer on this device ----------
const cfg = { pace: 10, breaths: 5, rhythm: 'even', soundOn: true, volume: 'normal', calm: false };
try {
  const o = JSON.parse(localStorage.getItem('breathing-pacer-settings-v1') || '{}');
  if (Number.isFinite(o.pace) && o.pace >= 7 && o.pace <= 14) cfg.pace = o.pace;
  if (Number.isInteger(o.breaths) && o.breaths >= 1 && o.breaths <= 20) cfg.breaths = o.breaths;
  if (o.rhythm === 'longout') cfg.rhythm = 'longout';
  if (o.soundOn === false) cfg.soundOn = false;
  if (o.volume === 'quiet') cfg.volume = 'quiet';
  if (o.soundType === 'tone') cfg.calm = true;   // the calm tone setting keeps the frog calm too
} catch {}

// ---------- Timing (same as app.js) ----------
const period = 60 / cfg.pace;
const settle = Math.min(0.5, period * 0.06);
const inTime = (period - settle) * (cfg.rhythm === 'longout' ? 0.45 : 0.5);
const outTime = period - settle - inTime;
const ease = x => (1 - Math.cos(Math.PI * x)) / 2;

// ---------- Sound (same sounds and volume ceiling as app.js) ----------
// Fun: a slide whistle with the breath, a bloop as each breath lands, a ribbit and a short tune at the end.
// Calm: one soft low sine that rises and falls with the breath, and nothing else.
const VOLUME = { quiet: 0.035, normal: 0.08 };
const peak = () => VOLUME[cfg.volume];
let ctx = null, osc = null, gain = null, soundOn = cfg.soundOn;
const fun = () => soundOn && !cfg.calm;
function audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = ctx || new AC();
  ctx.resume();
  return ctx;
}
function audioStart() {
  if (!soundOn || osc || !audioCtx()) return;
  osc = ctx.createOscillator(); gain = ctx.createGain();
  osc.type = cfg.calm ? 'sine' : 'triangle'; osc.frequency.value = cfg.calm ? 165 : 330; gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
}
// level and pitch both run 0 to 1. The tone fades in and out every half breath.
function audioSet(level, pitch) {
  if (!osc) return;
  const now = ctx.currentTime;
  gain.gain.setTargetAtTime(peak() * level * (cfg.calm ? 1 : 0.7), now, 0.06);
  osc.frequency.setTargetAtTime(cfg.calm ? 165 + 55 * pitch : 330 + 330 * pitch, now, 0.06);
}
function audioStop() {
  if (!osc) return;
  const o = osc, now = ctx.currentTime;
  gain.gain.setTargetAtTime(0, now, 0.08);
  o.stop(now + 0.6);
  osc = null; gain = null;
}
function blip(from, to, wait, len, type) {
  if (!audioCtx()) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait;
  o.type = type || 'sine';
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak(), t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05);
}
const pop = () => { if (fun()) blip(520, 1040, 0, 0.12); };
const tune = wait => { if (fun()) [523, 659, 784, 1047].forEach((f, i) => blip(f, f, wait + i * 0.14, 0.24, 'triangle')); };
// Rib-bit: two buzzy notes with a quick flutter, softened at the top.
const RIBBIT = [{ f: [170, 230], len: 0.13, at: 0 }, { f: [240, 330], len: 0.2, at: 0.17 }];
function ribbit(wait = 0) {
  if (!fun() || !audioCtx()) return 0;
  for (const n of RIBBIT) {
    const t = ctx.currentTime + wait + n.at, end = t + n.len, top = peak() * 0.85;
    const src = ctx.createOscillator(), lp = ctx.createBiquadFilter(), trem = ctx.createGain(), g = ctx.createGain();
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(n.f[0], t); src.frequency.exponentialRampToValueAtTime(n.f[1], end);
    lp.type = 'lowpass'; lp.frequency.value = 1500;
    lfo.frequency.value = 38; depth.gain.value = 0.5; trem.gain.value = 0.5;
    lfo.connect(depth).connect(trem.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(top, t + 0.03);
    g.gain.setValueAtTime(top, t + n.len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(lp).connect(trem).connect(g).connect(ctx.destination);
    for (const x of [src, lfo]) { x.start(t); x.stop(end + 0.05); }
  }
  return 0.4;
}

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

// A croak: the ribbit, with the throat puffing out on each of its two notes.
let croaking = false;
function croak(wait = 0) {
  ribbit(wait);
  if (reduced || croaking) return;
  croaking = true;
  const t0 = performance.now() + wait * 1000;
  (function step(now) {
    const t = (now - t0) / 1000;
    let extra = 0;
    for (const n of RIBBIT) { const x = (t - n.at) / (n.len + 0.06); if (x > 0 && x < 1) extra = Math.sin(Math.PI * x); }
    const ps = 0.42 + 0.5 * extra;
    pouch.scale.set(ps * 1.05, ps * 0.82, ps * 0.85);
    draw();
    if (t < 0.5) requestAnimationFrame(step); else croaking = false;
  })(performance.now());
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
  audioStart();
  raf = requestAnimationFrame(frame);
  stopBtn.focus();
}
function frame(now) {
  const t = (now - t0) / 1000;
  if (t < 0) { raf = requestAnimationFrame(frame); return; }
  const i = Math.floor(t / period);
  if (i >= cfg.breaths) return finish(now);
  if (i !== last) { if (last >= 0) { setDots(i); pop(); } last = i; }
  const u = t - i * period;
  const x = u < inTime ? u / inTime : u < inTime + outTime ? (u - inTime) / outTime : 1;
  const p = u < inTime ? ease(x) : u < inTime + outTime ? 1 - ease(x) : 0;
  pose(p);
  audioSet(Math.sin(Math.PI * x), p);
  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}
function finish(now) {
  audioStop();
  tune(0.15 + ribbit(0.15));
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
  audioStop();
  body.dataset.state = 'idle';
  face(false); pose(0); setDots(0); draw();
  status.textContent = 'Stopped.';
  go.textContent = 'Start';
  go.focus();
}

// The speaker button. It changes sound for this page only and leaves the pacer's settings alone.
function showSound() {
  soundBtn.setAttribute('aria-pressed', String(soundOn));
  soundBtn.dataset.on = soundOn ? 'yes' : 'no';
}
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn; showSound();
  if (body.dataset.state === 'run') { if (soundOn) audioStart(); else audioStop(); }
});
// Tapping the frog while it waits makes it croak. During a session a tap does nothing.
renderer.domElement.addEventListener('click', () => { if (body.dataset.state !== 'run') croak(); });

go.addEventListener('click', start);
stopBtn.addEventListener('click', stop);
addEventListener('keydown', e => { if (e.key === 'Escape' && body.dataset.state === 'run') stop(); });
addEventListener('resize', fit);

setDots(0); pose(0); face(false); showSound(); fit(); blinkSoon();
