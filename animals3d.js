// The 3D animals, built from simple shapes in code (no model files).
// Used by the pacer's 3D view and by the 3d.html test page.
// Each animal shows the breath its own way, and has a happy face for the end.
import * as THREE from './vendor/three.module.min.js';

const INK = 0x1D2530, WHITE = 0xFFFFFF, PINK = 0xF7A8BC, BEAK = 0xF2A21E;
const mat = (hex, rough = 0.8) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0 });
const ball = (r, m, seg = 36) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), m);
function put(o, x, y, z, sx, sy, sz) {
  o.position.set(x, y, z);
  if (sx !== undefined) o.scale.set(sx, sy ?? sx, sz ?? sx);
  return o;
}
// A point on the front of an ellipsoid (centre c, radii r) at a given x and y.
const surface = (c, r) => (x, y, lift = 0.012) => new THREE.Vector3(x, y,
  c[2] + r[2] * Math.sqrt(Math.max(0, 1 - ((x - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2)) + lift);
const tube = (points, radius, m) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, radius, 8), m);
const line = (fn, n = 12) => Array.from({ length: n + 1 }, (_, i) => fn(i / n * 2 - 1));
// Turn a flattened piece (cheek, foot pad) to face away from a centre point. Call before adding it to a parent.
function faceAway(o, cx, cy, cz) { o.lookAt(o.position.x * 2 - cx, o.position.y * 2 - cy, o.position.z * 2 - cz); return o; }
function cone(r, h, m, seg = 20) { return new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); }

// An eye: white, pupil and a highlight (these blink), or a happy closed arc in its place.
function eye(r, A, { pupil = 0.52, arcZ = r * 0.75 } = {}) {
  const g = new THREE.Group(), open = new THREE.Group();
  open.add(ball(r, A.white));
  open.add(put(ball(r * pupil, A.ink, 24), 0, r * 0.04, r * (1 - pupil * 0.7)));
  open.add(put(ball(r * 0.17, A.white, 12), r * 0.2, r * 0.26, r * 1.1));
  const arc = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, Math.max(0.03, r * 0.13), 10, 24, Math.PI), A.ink);
  put(arc, 0, -r * 0.1, arcZ);
  arc.visible = false;
  g.add(open, arc);
  A.lids.push(open); A.happy.push(arc);
  return g;
}
function cheek(parent, x, y, z, r, A, c = [0, 0, 0]) {
  const k = put(ball(r, A.pink, 20), x, y, z, 1, 0.65, 0.25);
  parent.add(faceAway(k, ...c));
}

// Shared pieces for one animal: materials (skin follows the pacer's shape colour) and the face parts.
function kit(natural) {
  const A = {
    skin: mat(natural), skin2: mat(natural), light: mat(0xF4F1E6), white: mat(WHITE, 0.5), ink: mat(INK, 0.6),
    pink: mat(PINK), lids: [], happy: [], open: [], natural,
  };
  A.skin2.color.offsetHSL(0, 0, -0.1);
  return A;
}
// Things shown only with the open face, or only with the happy face (besides the eyes).
const openOnly = (A, o) => { A.open.push(o); return o; };
const happyOnly = (A, o) => { o.visible = false; A.happy.push(o); return o; };

// ---------- Frog: belly swells and the throat pouch fills ----------
function frog() {
  const A = kit(0x5BBF4A), root = new THREE.Group(), puff = new THREE.Group();
  A.light.color.set(0xD9F2A6);
  const BY = 0.82, R = [1.15, 0.85, 1.0];
  root.add(puff); puff.position.y = BY;
  puff.add(put(ball(1, A.skin, 48), 0, 0, 0, ...R));
  puff.add(put(ball(0.8, A.light), 0, -0.5, 0.4, 0.95, 0.42, 0.62));
  const pouch = put(ball(0.42, mat(0xCDEB9E)), 0, -0.22, 0.66);
  puff.add(pouch);
  const front = surface([0, 0, 0], R);
  const smile = (dip, w) => tube(line(t => front(w * t, 0.02 - dip * (1 - t * t))), 0.032, A.ink);
  puff.add(openOnly(A, smile(0.1, 0.5)), happyOnly(A, smile(0.22, 0.56)));
  const bumps = [];
  for (const sx of [-1, 1]) {
    cheek(puff, ...front(0.66 * sx, 0.02, 0.02).toArray(), 0.13, A);
    const bump = put(ball(0.34, A.skin), 0.47 * sx, 0.7, 0.3);
    bumps.push(bump);
    bump.add(put(eye(0.27, A, { arcZ: 0.2 }), 0, 0.04, 0.14));
    puff.add(bump);
    root.add(put(ball(0.5, A.skin), 0.98 * sx, BY - 0.5, -0.12, 1.05, 0.62, 1.4));
    root.add(put(ball(0.3, A.light, 24), 1.1 * sx, BY - 0.78, 0.42, 1.2, 0.3, 1.3));
    root.add(put(ball(0.22, A.light, 24), 0.48 * sx, BY - 0.78, 0.74, 1.3, 0.45, 1.4));
  }
  return {
    A, root, box: { w: 3.0, h: 2.0, cy: 0.95 }, base: { kind: 'pad', r: 2.1 },
    pose(p, e) {
      puff.scale.set(1 + 0.08 * p, 1 + 0.05 * p, 1 + 0.08 * p);
      puff.position.y = BY + 0.03 * p;
      for (const b of bumps) { b.scale.set(1 / puff.scale.x, 1 / puff.scale.y, 1 / puff.scale.z); b.position.y = 0.7 + 0.05 * p; }   // eyes keep their size, sit up
      const ps = 0.4 + 0.55 * Math.max(p, e * 0.85);
      pouch.scale.set(ps * 1.15, ps * 0.8, ps * 0.8);
    },
  };
}

// ---------- Puffer fish: puffs up round and its spikes pop out ----------
function puffer() {
  const A = kit(0xF5C542), root = new THREE.Group(), fish = new THREE.Group(), puff = new THREE.Group();
  A.light.color.set(0xFFF4D2);
  root.add(fish); fish.position.y = 1.15; fish.rotation.y = -0.18; root.scale.setScalar(1.15);
  fish.add(puff);
  puff.add(ball(1, A.skin, 48));
  puff.add(put(ball(1, A.light, 40), 0, -0.55, 0.2, 0.6, 0.4, 0.66));
  // Spikes all round, except over the face.
  const spikes = [], up = new THREE.Vector3(0, 1, 0), n = 40;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996;
    const d = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    if (d.z > 0.3 && Math.abs(d.x) < 0.8 && d.y > -0.8) continue;   // keep the face clear
    const s = cone(0.075, 0.26, A.skin, 12);
    s.quaternion.setFromUnitVectors(up, d);
    s.userData.d = d;
    spikes.push(s); puff.add(s);
  }
  const front = surface([0, 0, 0], [1, 1, 1]);
  for (const sx of [-1, 1]) {
    puff.add(put(eye(0.25, A, { arcZ: 0.1 }), 0.36 * sx, 0.26, 0.82));
    cheek(puff, ...front(0.62 * sx, -0.08, 0.02).toArray(), 0.12, A);
  }
  // A small round "o" mouth, or a smile at the end.
  const o = put(ball(0.09, mat(0xE86A8A), 20), 0, -0.26, 0.955, 1, 1.15, 0.5);
  puff.add(openOnly(A, o));
  puff.add(happyOnly(A, tube(line(t => front(0.26 * t, -0.2 - 0.1 * (1 - t * t))), 0.03, A.ink)));
  // Side fins and a tail.
  const fins = [];
  for (const sx of [-1, 1]) {
    const pivot = put(new THREE.Group(), 0.9 * sx, -0.05, 0.05);
    pivot.add(put(ball(0.3, A.skin2, 24), 0.18 * sx, 0, 0, 1, 0.42, 0.75));
    pivot.userData.sx = sx;
    fins.push(pivot); puff.add(pivot);
  }
  const tail = put(cone(0.42, 0.55, A.skin2, 24), 0, 0, -1.15, 1, 1, 0.3);
  tail.rotation.x = -Math.PI / 2;
  fish.add(tail);
  return {
    A, root, box: { w: 2.7, h: 2.6, cy: 1.2 }, base: { kind: 'water' },
    pose(p, e) {
      const q = Math.max(p, e);
      puff.scale.setScalar(0.8 + 0.28 * q);
      for (const s of spikes) {
        const k = 0.1 + 0.9 * q;
        s.scale.setScalar(k);
        s.position.copy(s.userData.d).multiplyScalar(0.96 + 0.13 * k);   // base stays inside the skin
      }
      for (const f of fins) f.rotation.z = f.userData.sx * (0.25 - 0.35 * p);
      tail.scale.set(1 - 0.15 * p, 1 - 0.15 * p, 0.3);
    },
  };
}

// ---------- Penguin: chest swells and the flippers lift ----------
function penguin() {
  const A = kit(0x4A5F7E), root = new THREE.Group(), puff = new THREE.Group();
  A.light.color.set(0xF8F8F2);
  const C = [0, 1.3, 0], R = [0.85, 1.2, 0.8];
  root.add(puff);
  puff.add(put(ball(1, A.skin, 48), ...C, ...R));
  puff.add(put(ball(1, A.light, 40), 0, 1.02, 0.24, 0.64, 0.88, 0.56));
  const front = surface(C, R);
  for (const sx of [-1, 1]) {
    puff.add(put(eye(0.13, A), 0.25 * sx, 1.92, front(0.25 * sx, 1.92).z - 0.06));
    cheek(puff, ...front(0.44 * sx, 1.68, 0.015).toArray(), 0.1, A, [0, 1.3, 0]);
  }
  const beak = put(cone(0.13, 0.32, mat(BEAK), 20), 0, 1.72, front(0, 1.72).z + 0.1);
  beak.rotation.x = Math.PI / 2;
  puff.add(beak);
  puff.add(happyOnly(A, tube(line(t => front(0.2 * t, 1.55 - 0.08 * (1 - t * t), 0.02)), 0.026, mat(0xFFD7E0))));
  const flips = [];
  for (const sx of [-1, 1]) {
    const pivot = put(new THREE.Group(), 0.7 * sx, 1.7, 0.02);
    pivot.add(put(ball(1, A.skin, 28), 0.02 * sx, -0.5, 0, 0.14, 0.58, 0.3));
    pivot.userData.sx = sx;
    flips.push(pivot); puff.add(pivot);
    const foot = put(ball(0.28, mat(BEAK), 24), 0.3 * sx, 0.07, 0.5, 1, 0.3, 1.25);
    root.add(foot);
  }
  return {
    A, root, box: { w: 2.3, h: 2.6, cy: 1.3 }, base: { kind: 'ice', r: 1.6 },
    pose(p, e) {
      puff.scale.set(1 + 0.05 * p, 1 + 0.03 * p, 1 + 0.1 * p);
      const lift = Math.max(p, e);
      for (const f of flips) f.rotation.z = f.userData.sx * (0.04 + 0.4 * lift);
    },
  };
}

// ---------- Cat: tummy rises and the ears perk up ----------
function cat() {
  const A = kit(0xF0A04B), root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  A.light.color.set(0xFFF1DE);
  const BY = 0.85;
  root.add(body, head);
  body.position.y = BY;
  body.add(put(ball(1, A.skin, 48), 0, 0, 0, 0.95, 0.85, 0.85));
  body.add(put(ball(1, A.light, 40), 0, -0.1, 0.3, 0.62, 0.58, 0.58));
  const HC = [0, 0, 0.15], HR = [0.86, 0.72, 0.74];
  head.position.y = 1.84;
  head.add(put(ball(1, A.skin, 48), ...HC, ...HR));
  const front = surface(HC, HR);
  const ears = [];
  for (const sx of [-1, 1]) {
    const pivot = put(new THREE.Group(), 0.46 * sx, 0.5, 0.12);
    pivot.add(put(cone(0.27, 0.52, A.skin, 20), 0, 0.22, 0));
    pivot.add(put(cone(0.15, 0.32, A.pink, 16), 0, 0.17, 0.12, 1, 1, 0.35));
    pivot.userData.sx = sx;
    ears.push(pivot); head.add(pivot);
    head.add(put(eye(0.17, A), 0.32 * sx, 0.1, front(0.32 * sx, 0.1).z - 0.08));
    cheek(head, ...front(0.55 * sx, -0.14, 0.015).toArray(), 0.1, A, HC);
    for (const dy of [0, 0.09]) {   // whiskers
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), A.ink);
      put(w, 0.62 * sx, -0.15 - dy, front(0.5 * sx, -0.15).z - 0.06);
      w.rotation.z = Math.PI / 2 + sx * (dy ? -0.12 : 0.06);
      head.add(openOnly(A, w));
    }
  }
  head.add(put(ball(0.075, A.pink, 16), 0, -0.1, front(0, -0.1).z + 0.01, 1.3, 0.8, 0.7));
  const w = (dip, wide, open) => tube(line(t => front(wide * t, -0.27 - (open ? dip * (1 - t * t) : dip * Math.abs(Math.sin(Math.PI * t))), 0.03), 16), 0.016, A.ink);
  head.add(openOnly(A, w(0.04, 0.12, false)), happyOnly(A, w(0.09, 0.16, true)));
  for (const sx of [-1, 1]) {
    root.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 16), A.skin), 0.36 * sx, 0.42, 0.52));
    root.add(put(ball(0.2, A.light, 20), 0.36 * sx, 0.1, 0.62, 1, 0.6, 1.2));
  }
  const tail = tube([[0.2, 0.18, -0.8], [0.85, 0.13, -0.5], [1.02, 0.13, 0.1], [0.8, 0.13, 0.62], [0.55, 0.3, 0.86]].map(v => new THREE.Vector3(...v)), 0.11, A.skin);
  root.add(tail);
  return {
    A, root, box: { w: 2.4, h: 3.0, cy: 1.5 }, base: { kind: 'grass', r: 1.6 },
    pose(p, e) {
      body.scale.set(1 + 0.07 * p, 1 + 0.07 * p, 1 + 0.08 * p);
      head.position.y = 1.84 + 0.08 * p;
      const perk = Math.max(p, e);
      for (const ear of ears) { ear.rotation.z = -ear.userData.sx * (0.6 - 0.5 * perk); ear.scale.set(1 - 0.12 * perk, 0.88 + 0.25 * perk, 1); }
    },
  };
}

// ---------- Bunny: cheeks fill and the ears stand up tall ----------
function bunny() {
  const A = kit(0xC9B49F), root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  A.light.color.set(0xFBF6F0);
  const BY = 0.82;
  root.add(body, head);
  body.position.y = BY;
  body.add(put(ball(1, A.skin, 48), 0, 0, 0, 0.95, 0.82, 0.85));
  body.add(put(ball(1, A.light, 40), 0, -0.08, 0.3, 0.55, 0.6, 0.58));
  const HC = [0, 0, 0.18], HR = [0.76, 0.68, 0.68];
  head.position.y = 1.78;
  head.add(put(ball(1, A.skin, 48), ...HC, ...HR));
  const front = surface(HC, HR);
  const ears = [], puffs = [];
  for (const sx of [-1, 1]) {
    const pivot = put(new THREE.Group(), 0.24 * sx, 0.5, 0.05);
    pivot.add(put(ball(1, A.skin, 28), 0, 0.58, 0, 0.17, 0.62, 0.11));
    pivot.add(put(ball(1, A.pink, 24), 0, 0.58, 0.07, 0.09, 0.46, 0.05));
    pivot.userData.sx = sx;
    ears.push(pivot); head.add(pivot);
    head.add(put(eye(0.14, A), 0.29 * sx, 0.1, front(0.29 * sx, 0.1).z - 0.07));
    cheek(head, ...front(0.52 * sx, -0.06, 0.015).toArray(), 0.1, A, HC);
    const c = put(ball(0.19, A.light, 24), 0.15 * sx, -0.2, front(0.15 * sx, -0.2).z - 0.1);
    puffs.push(c); head.add(c);
  }
  head.add(put(ball(0.07, A.pink, 16), 0, -0.07, front(0, -0.07).z + 0.03, 1.3, 0.9, 0.8));
  const teeth = put(new THREE.Group(), 0, -0.33, front(0, -0.3).z - 0.02);
  for (const sx of [-1, 1]) teeth.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.03), A.white), 0.034 * sx, 0, 0));
  head.add(teeth);
  head.add(happyOnly(A, tube(line(t => front(0.18 * t, -0.31 - 0.05 * (1 - t * t), 0.09)), 0.02, A.ink)));
  for (const sx of [-1, 1]) root.add(put(ball(0.27, A.skin, 24), 0.36 * sx, 0.1, 0.52, 0.95, 0.42, 1.5));
  root.add(put(ball(0.2, A.light, 20), 0, 0.5, -0.85));
  return {
    A, root, box: { w: 2.1, h: 3.4, cy: 1.65 }, base: { kind: 'grass', r: 1.5 },
    pose(p, e) {
      body.scale.set(1 + 0.06 * p, 1 + 0.06 * p, 1 + 0.07 * p);
      head.position.y = 1.78 + 0.07 * p;
      for (const c of puffs) c.scale.setScalar(0.82 + 0.5 * Math.max(p, e));
      for (const ear of ears) { ear.rotation.z = -ear.userData.sx * (0.5 - 0.42 * p); ear.rotation.x = -0.15 * (1 - p); ear.scale.y = 0.9 + 0.14 * p; }
      teeth.scale.y = 1 + 0.15 * e;
    },
  };
}

// ---------- Monster: belly swells and the arms float up ----------
function monster() {
  const A = kit(0x8E6BD8), root = new THREE.Group(), puff = new THREE.Group();
  A.light.color.set(0xE9E0FA);
  root.add(puff);
  const bodyGeo = new THREE.CapsuleGeometry(0.95, 0.7, 16, 40);
  puff.add(put(new THREE.Mesh(bodyGeo, A.skin), 0, 1.35, 0, 1, 1, 0.85));
  puff.add(put(ball(1, A.light, 40), 0, 0.68, 0.34, 0.62, 0.44, 0.48));
  const horn = mat(0xF4E9CF);
  for (const sx of [-1, 1]) {
    const h = put(cone(0.16, 0.46, horn, 16), 0.5 * sx, 2.5, 0);
    h.rotation.z = -sx * 0.38;
    puff.add(h);
  }
  const big = put(eye(0.4, A, { pupil: 0.5, arcZ: 0.32 }), 0, 1.86, 0.5);
  puff.add(big);
  // Mouth: a dark half circle with two little white teeth.
  const mouth = new THREE.Group();
  mouth.add(new THREE.Mesh(new THREE.CircleGeometry(0.26, 32, Math.PI, Math.PI), mat(0x4A2A3A)));
  mouth.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.13, 24, 0, Math.PI), mat(0xF08AA6)), 0, -0.2, 0.003, 1, 0.7, 1));
  mouth.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.01), A.white), 0.09, -0.035, 0.004));
  put(mouth, 0, 1.28, 0.815);
  puff.add(openOnly(A, mouth));
  const mfront = (x, y) => new THREE.Vector3(x, y, 0.815 + 0.012);
  puff.add(happyOnly(A, tube(line(t => mfront(0.28 * t, 1.25 - 0.12 * (1 - t * t))), 0.035, A.ink)));
  const arms = [];
  for (const sx of [-1, 1]) {
    const pivot = put(new THREE.Group(), 0.88 * sx, 1.45, 0.05);
    pivot.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.45, 6, 16), A.skin2), 0.05 * sx, -0.4, 0));
    pivot.userData.sx = sx;
    arms.push(pivot); puff.add(pivot);
    root.add(put(ball(0.3, A.skin2, 24), 0.42 * sx, 0.08, 0.28, 1, 0.42, 1.2));
  }
  return {
    A, root, box: { w: 2.6, h: 2.8, cy: 1.4 }, base: { kind: 'grass', r: 1.6 },
    pose(p, e) {
      puff.scale.set(1 + 0.06 * p, 1 + 0.04 * p, 1 + 0.09 * p);
      for (const a of arms) a.rotation.z = a.userData.sx * (0.15 + 0.45 * Math.max(p, e));
      mouth.scale.setScalar(1 + 0.2 * e);
    },
  };
}

export const ANIMALS = { frog, cat, puffer, penguin, bunny, monster };

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// Grounds for the test page: a lily pad, an ice floe, a grassy island, or just water.
function ground(kind, r) {
  const g = new THREE.Group();
  const pond = put(new THREE.Mesh(new THREE.CircleGeometry(30, 64), mat(0xB4DFF5)), 0, -0.07, 0);
  pond.rotation.x = -Math.PI / 2;
  g.add(pond);
  if (kind === 'water') return g;
  const color = { pad: 0x3E9B4F, ice: 0xEEF6FB, grass: 0x6CC071 }[kind];
  const geo = kind === 'pad'
    ? new THREE.CylinderGeometry(r, r, 0.12, 64, 1, false, Math.PI + 0.32, Math.PI * 2 - 0.64)
    : new THREE.CylinderGeometry(r, r * 1.04, kind === 'ice' ? 0.2 : 0.14, 64);
  g.add(put(new THREE.Mesh(geo, mat(color)), 0, kind === 'ice' ? -0.04 : 0, 0));
  return g;
}

// A stage: one animal on a canvas. The camera never moves.
// ground: draw the pond and a base under the animal (test page). fill: how much of the canvas the animal takes up.
export function createStage(canvas, { ground: withGround = false, fill = 0.7, reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8aa0a8, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(2.5, 5, 4);
  scene.add(sun);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;

  let a = null, key = '', base = null, p = 0, e = 0, hop = 0, isHappy = false, tint = null, dead = false;
  const holder = new THREE.Group();
  scene.add(holder);

  let queued = false;
  const draw = () => {
    if (queued || dead) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (!dead) renderer.render(scene, camera); });
  };
  function apply() {
    if (!a) return;
    a.pose(reduced ? p * 0.6 : p, e);
    a.root.position.y = hop;
    shadow.scale.setScalar(1 - hop * 0.5);
    shadow.material.opacity = 0.14 * (1 - hop);
    draw();
  }
  function fit() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    if (!a) return;
    const { box } = a, t = Math.tan(THREE.MathUtils.degToRad(15));
    let dist, cy = box.cy;
    if (withGround) {
      const W = Math.max(box.w, a.base.r ? a.base.r * 1.7 : 0);
      dist = Math.max(box.h / (2 * t * 0.42), W / (2 * t * 0.62 * Math.min(1.4, aspect)));
      cy = box.cy * 0.8;
    } else {
      dist = Math.max(box.h / (2 * t * fill), box.w / (2 * t * fill * aspect));
    }
    const tilt = withGround ? 0.24 : 0.12;
    camera.position.set(0, cy + dist * tilt, dist);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
    draw();
  }
  function setTint() {
    if (!a) return;
    a.A.skin.color.set(tint ?? a.A.natural);
    a.A.skin2.color.copy(a.A.skin.color).offsetHSL(0, 0, -0.1);
    draw();
  }
  function setHappy() {
    if (!a) return;
    for (const l of a.A.lids) l.visible = !isHappy;
    for (const h of a.A.happy) h.visible = isHappy;
    for (const o of a.A.open) o.visible = !isHappy;
    draw();
  }

  // A slow, rare blink so the animal looks alive.
  let blinkTimer = 0;
  function blinkSoon() {
    blinkTimer = setTimeout(() => {
      if (dead) return;
      const until = performance.now() + 160;
      (function step() {
        const left = until - performance.now();
        const y = left > 0 ? Math.max(0.08, Math.abs(left / 80 - 1)) : 1;
        if (a) for (const l of a.A.lids) l.scale.y = y;
        draw();
        if (left > 0) requestAnimationFrame(step);
      })();
      blinkSoon();
    }, 4000 + Math.random() * 4000);
  }
  blinkSoon();

  const ro = new ResizeObserver(fit);
  ro.observe(canvas);

  return {
    get key() { return key; },
    set(next) {
      if (next === key || !ANIMALS[next]) return;
      if (a) holder.remove(a.root);
      if (base) holder.remove(base);
      key = next; a = ANIMALS[next]();
      holder.add(a.root);
      if (withGround) {
        base = ground(a.base.kind, a.base.r);
        holder.add(base);
        if (a.base.kind !== 'water') { holder.add(shadow); shadow.position.y = a.base.kind === 'ice' ? 0.07 : 0.075; } else holder.remove(shadow);
      }
      setTint(); setHappy(); apply(); fit();
    },
    pose(next) { p = next; apply(); },
    hop(h) { hop = reduced ? 0 : h; apply(); },
    happy(on) { isHappy = !!on; setHappy(); },
    tint(color) { tint = color || null; setTint(); },
    // A quick reaction when the animal is picked or tapped: two pulses, in time with its noise.
    react(len = 0.45) {
      if (reduced) return;
      const t0 = performance.now();
      (function step(now) {
        const t = (now - t0) / 1000 / len;
        e = t < 1 ? Math.abs(Math.sin(Math.PI * 2 * t)) * (1 - t * 0.3) : 0;
        apply();
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    },
    resize: fit,
    dispose() { dead = true; clearTimeout(blinkTimer); ro.disconnect(); renderer.dispose(); },
  };
}
