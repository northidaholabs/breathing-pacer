// 3D test page: any of the six animals, with the same breath timing and sounds as the pacer.
// For checking a pose by hand: 3d.html?a=puffer&p=1 (how full the breath is) or &happy=1.
import { createStage, supported, ANIMALS } from './animals3d.js?v=13';

const $ = id => document.getElementById(id);
const body = document.body, dots = $('dots'), go = $('go'), stopBtn = $('stop'), status = $('status'), soundBtn = $('sound');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = new URLSearchParams(location.search);

// ---------- Settings: borrow pace, length and sound from the pacer on this device ----------
const cfg = { pace: 10, breaths: 5, rhythm: 'even', soundOn: true, volume: 'normal', calm: false, shape: 'frog' };
try {
  const o = JSON.parse(localStorage.getItem('breathing-pacer-settings-v1') || '{}');
  if (Number.isFinite(o.pace) && o.pace >= 7 && o.pace <= 14) cfg.pace = o.pace;
  if (Number.isInteger(o.breaths) && o.breaths >= 1 && o.breaths <= 30) cfg.breaths = o.breaths;
  if (o.rhythm === 'longout') cfg.rhythm = 'longout';
  if (o.soundOn === false) cfg.soundOn = false;
  if (o.volume === 'quiet') cfg.volume = 'quiet';
  if (o.soundType === 'tone') cfg.calm = true;
  if (ANIMALS[o.shape]) cfg.shape = o.shape;
} catch {}
if (ANIMALS[q.get('a')]) cfg.shape = q.get('a');

// ---------- Timing (same as app.js) ----------
const period = 60 / cfg.pace;
const settle = Math.min(0.5, period * 0.06);
const inTime = (period - settle) * (cfg.rhythm === 'longout' ? 0.45 : 0.5);
const outTime = period - settle - inTime;
const ease = x => (1 - Math.cos(Math.PI * x)) / 2;

// ---------- Sound (same sounds and volume ceiling as app.js) ----------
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
function audioSet(level, pitch) {
  if (!osc) return;
  const now = ctx.currentTime;
  gain.gain.setTargetAtTime(peak() * level * (cfg.calm ? 1 : 0.7), now, 0.06);
  osc.frequency.setTargetAtTime(cfg.calm ? 165 + 55 * pitch : 330 + 330 * pitch, now, 0.06);
}
function audioStop() {
  if (!osc) return;
  const now = ctx.currentTime;
  gain.gain.setTargetAtTime(0, now, 0.08);
  osc.stop(now + 0.6);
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
// Animal noises: copied from app.js (same notes, same ceiling).
const NOISES = {
  frog:    { len: 0.4, notes: [{ type: 'sawtooth', f: [170, 230], len: 0.13, am: 38, lp: 1400, vol: 0.85 }, { type: 'sawtooth', f: [240, 330], len: 0.2, at: 0.17, am: 38, lp: 1600, vol: 0.85 }] },
  cat:     { len: 0.65, notes: [{ type: 'sawtooth', f: [520, 820, 780, 480], len: 0.6, lp: 1800, vol: 0.7 }] },
  puffer:  { len: 0.4, notes: [0, 0.09, 0.2, 0.27].map((at, i) => ({ f: [350 + i * 90, 900 + i * 150], len: 0.08, at })) },
  penguin: { len: 0.5, notes: [{ type: 'square', f: [420, 360], len: 0.16, am: 30, lp: 1500, vol: 0.6 }, { type: 'square', f: [440, 340], len: 0.22, at: 0.22, am: 30, lp: 1500, vol: 0.6 }] },
  bunny:   { len: 0.55, notes: [{ f: [260, 620, 300], len: 0.22, vib: [14, 40] }, { f: [300, 700, 340], len: 0.24, at: 0.26, vib: [14, 40] }] },
  monster: { len: 0.75, notes: [{ type: 'sawtooth', f: [120, 90, 180], len: 0.55, am: 20, lp: 700, vol: 0.85 }, { f: [500, 900], len: 0.1, at: 0.6 }] },
};
function note(o, wait) {
  const c = audioCtx(); if (!c) return;
  const t = c.currentTime + wait + (o.at || 0), end = t + o.len, top = peak() * (o.vol || 1);
  const src = c.createOscillator(), g = c.createGain(), extra = [];
  src.type = o.type || 'sine';
  src.frequency.setValueAtTime(o.f[0], t);
  o.f.slice(1).forEach((f, i, rest) => src.frequency.exponentialRampToValueAtTime(f, t + o.len * (i + 1) / rest.length));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(top, t + Math.min(0.03, o.len / 4));
  g.gain.setValueAtTime(top, t + o.len * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  let out = src;
  if (o.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; out.connect(lp); out = lp; }
  if (o.am) {
    const lfo = c.createOscillator(), depth = c.createGain(), trem = c.createGain();
    lfo.frequency.value = o.am; depth.gain.value = 0.5; trem.gain.value = 0.5;
    lfo.connect(depth).connect(trem.gain); out.connect(trem); out = trem; extra.push(lfo);
  }
  if (o.vib) {
    const lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = o.vib[0]; depth.gain.value = o.vib[1];
    lfo.connect(depth).connect(src.frequency); extra.push(lfo);
  }
  out.connect(g).connect(c.destination);
  for (const n of [src, ...extra]) { n.start(t); n.stop(end + 0.05); }
}
function animalSound(key, wait = 0) {
  const n = NOISES[key];
  if (!n || !fun()) return 0;
  n.notes.forEach(o => note(o, wait));
  return n.len;
}

// ---------- Stage ----------
if (!supported()) { body.dataset.state = 'nogl'; throw new Error('WebGL unavailable'); }
const stage = createStage($('view'), { ground: true, reduced });
stage.set(cfg.shape);
const picks = $('picks');
function showPicks() { for (const b of picks.children) b.setAttribute('aria-pressed', String(b.dataset.a === stage.key)); }
picks.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || body.dataset.state === 'run') return;
  if (body.dataset.state === 'done') stop();
  stage.set(b.dataset.a); showPicks();
  stage.react(NOISES[b.dataset.a].len); animalSound(b.dataset.a);
});
showPicks();
// Tapping the animal while it waits makes its noise. During a session a tap does nothing.
$('view').addEventListener('click', () => {
  if (body.dataset.state === 'run') return;
  stage.react(NOISES[stage.key].len); animalSound(stage.key);
});

// ---------- Session ----------
let t0 = 0, raf = 0, last = -1;
function setDots(done) {
  dots.innerHTML = '';
  for (let i = 0; i < cfg.breaths; i++) { const li = document.createElement('li'); if (i < done) li.className = 'done'; dots.append(li); }
}
function start() {
  if (body.dataset.state === 'run') return;
  body.dataset.state = 'run';
  stage.happy(false); stage.pose(0); setDots(0); last = -1;
  status.textContent = 'Breathing.';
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
  stage.pose(p);
  audioSet(Math.sin(Math.PI * x), p);
  raf = requestAnimationFrame(frame);
}
function finish(now) {
  audioStop();
  tune(0.15 + animalSound(stage.key, 0.15));
  setDots(cfg.breaths);
  stage.pose(0); stage.happy(true);
  status.textContent = 'All done.';
  body.dataset.state = 'done';
  go.textContent = 'Again';
  go.focus();
  const h0 = now;
  (function hop(n) {
    const x = Math.min(1, (n - h0) / 650);
    stage.hop(Math.sin(Math.PI * x) * 0.32);
    if (x < 1) requestAnimationFrame(hop);
  })(now);
}
function stop() {
  cancelAnimationFrame(raf);
  audioStop();
  body.dataset.state = 'idle';
  stage.happy(false); stage.pose(0); stage.hop(0); setDots(0);
  status.textContent = 'Stopped.';
  go.textContent = 'Start';
}

// The speaker button changes sound for this page only and leaves the pacer's settings alone.
function showSound() { soundBtn.setAttribute('aria-pressed', String(soundOn)); soundBtn.dataset.on = soundOn ? 'yes' : 'no'; }
soundBtn.addEventListener('click', () => {
  soundOn = !soundOn; showSound();
  if (body.dataset.state === 'run') { if (soundOn) audioStart(); else audioStop(); }
});
go.addEventListener('click', start);
stopBtn.addEventListener('click', () => { stop(); go.focus(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && body.dataset.state === 'run') { stop(); go.focus(); } });

setDots(0); showSound();
if (q.has('p')) stage.pose(Math.max(0, Math.min(1, Number(q.get('p')) || 0)));
if (q.get('happy') === '1') stage.happy(true);
if (q.has('tint')) stage.tint('#' + q.get('tint'));
