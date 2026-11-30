import * as THREE from 'three';
import { Sketch, rnd } from './ink.js';
import { layout, letterGeometry } from './lettering.js';
import mural from '../data/mural.json';

/*
 * Plan (metres). The glass front is z = 0, the street is +z, the room runs
 * back to z = -12. The mural wall is on the left (x = -3.2).
 */
export const ROOM = { L: -3.2, R: 3.2, H: 4, D: -12 };
const { L, R, H, D } = ROOM;
const WHITE = '#ffffff';
const SHADE = '#f1f1f3';
const INK = '#1b1b21';
const DRAPE = '#e9e8f0';
const GOLD = '#ffd257';
const MINT = '#a5d8c8';
const PINK = '#ff2fb0';
const BLUSH = '#ffe3ee';
const BLOOM = '#f0335f';
const LEAF = '#6fae6b';

/* ---------- small helpers ---------- */

const archPts = (w, y0, spring, n = 22, inset = 0) => {
  const r = w / 2 - inset;
  const pts = [[-r, y0 + inset]];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (Math.PI * i) / n;
    pts.push([Math.cos(a) * r, spring + Math.sin(a) * r]);
  }
  pts.push([r, y0 + inset]);
  return pts;
};

function clipToRoom(poly) {
  const planes = [
    (p) => p[0] - L,
    (p) => R - p[0],
    (p) => p[1] - D,
    (p) => 0 - p[1],
  ];
  let out = poly;
  for (const f of planes) {
    const next = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i];
      const b = out[(i + 1) % out.length];
      const da = f(a);
      const db = f(b);
      if (da >= 0) next.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    out = next;
    if (!out.length) return out;
  }
  return out;
}

/* ---------- shell ---------- */

function shell(s) {
  const len = -D;
  // Left, right, back walls and ceiling
  s.at(L, 0, 0, Math.PI / 2, () => s.quad(0, 0, len, H, WHITE));
  s.at(R, 0, D, -Math.PI / 2, () => s.quad(0, 0, len, H, WHITE));
  s.at(0, 0, D, 0, () => s.quad(L, 0, R - L, H, WHITE));
  s.at(0, H, 0, 0, () => s.quad(L, 0, R - L, len, '#fdfdfd'), { rx: -Math.PI / 2 });

  // Corners and crown moulding with dentils
  const crown = [0, 0.1, 0.16];
  for (const d of crown) {
    s.line([[L + d, H - 0.17 + d, 0], [L + d, H - 0.17 + d, D + d]], { w: 0.014, taper: 0, delay: 0 });
    s.line([[R - d, H - 0.17 + d, 0], [R - d, H - 0.17 + d, D + d]], { w: 0.014, taper: 0, delay: 0 });
    s.line([[L + d, H - 0.17 + d, D + d], [R - d, H - 0.17 + d, D + d]], { w: 0.014, taper: 0, delay: 0 });
  }
  for (let z = -0.2; z > D; z -= 0.16) {
    s.line([[L + 0.02, H - 0.24, z], [L + 0.02, H - 0.18, z]], { w: 0.009, max: 1 });
    s.line([[R - 0.02, H - 0.24, z], [R - 0.02, H - 0.18, z]], { w: 0.009, max: 1 });
  }
  for (const x of [L, R]) {
    s.line([[x, 0, D], [x, H, D]], { w: 0.014 });
    const i = x === L ? 0.015 : -0.015;
    s.line([[x + i, 0.12, 0], [x + i, 0.12, D]], { w: 0.01, taper: 0 });
  }
}

function floor(s) {
  // Herringbone, plank by plank, in the café's washed greys
  const a = 1.0;
  const b = 0.2;
  const washes = ['#e4e4e8', '#dcdce1', '#d4d4da', '#e9e9ec', '#cfcfd6'];
  const c45 = Math.SQRT1_2;
  const rot = ([x, z]) => [(x - z) * c45, (x + z) * c45 - 6];
  for (let i = -34; i < 34; i++) {
    for (let j = -7; j < 8; j++) {
      const ox = i * b + j * a;
      const oz = i * b - j * a;
      const planks = [
        [[ox, oz], [ox + a, oz], [ox + a, oz + b], [ox, oz + b]],
        [[ox, oz + b], [ox + b, oz + b], [ox + b, oz + b + a], [ox, oz + b + a]],
      ];
      for (const pl of planks) {
        const p = clipToRoom(pl.map(rot));
        if (p.length < 3) continue;
        const wash = washes[(rnd() * washes.length) | 0];
        const pos = [];
        for (let k = 1; k < p.length - 1; k++) {
          pos.push(p[0][0], 0, p[0][1], p[k + 1][0], 0, p[k + 1][1], p[k][0], 0, p[k][1]);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        s.face(g, wash);
        s.line(p.slice(0, 3).map((q) => [q[0], 0.002, q[1]]), { w: 0.006, max: 0.5, wobble: 0.004, delay: 0.1 });
      }
    }
  }
}

/* ---------- the mural wall ---------- */

function pilaster(s) {
  const w = 0.3;
  const y0 = 1.34;
  const y1 = 2.28;
  const d = 0.16;
  s.box(-w / 2, y0, 0, w, y1 - y0, d, { w: 0.012 });
  // Capital: flares out to a flat shelf
  const cap = new THREE.Shape([
    [0, 0], [d, 0], [d + 0.02, 0.05], [d + 0.09, 0.12], [d + 0.1, 0.17], [0, 0.17],
  ].map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(cap, { depth: w + 0.16, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate((w + 0.16) / 2, y1, 0);
  s.solid(g, { w: 0.014, angle: 20 });
  // Corbel with its row of drops
  s.box(-w / 2 - 0.03, y0 - 0.09, 0, w + 0.06, 0.09, d + 0.03, { w: 0.012 });
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + 0.03 + i * 0.06;
    s.line([[x, y0 - 0.02, d + 0.032], [x, y0 - 0.075, d + 0.032]], { w: 0.016, max: 1 });
  }
  const z = d + 0.004;
  s.line([[-0.115, y0 + 0.06, z], [0.115, y0 + 0.06, z], [0.115, y1 - 0.05, z], [-0.115, y1 - 0.05, z]], { closed: true, w: 0.009 });
  s.trace(mural.wave, -0.11, y1 - 0.055, 0.22, { z, w: 0.008 });
  s.trace(mural.wave, -0.11, y0 + 0.16, 0.22, { z, w: 0.008 });
  s.trace(mural.pilaster, -0.105, y1 - 0.12, 0.21, { z, w: 0.008 });
}

function archFrame(s) {
  const outer = archPts(1.36, 1.24, 2.24);
  const inner = archPts(1.36, 1.24, 2.24, 22, 0.07);
  const sh = new THREE.Shape(outer.map((p) => new THREE.Vector2(...p)));
  sh.holes.push(new THREE.Path(inner.map((p) => new THREE.Vector2(...p))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.055, bevelEnabled: false });
  s.face(g, '#f6f6f8');
  for (const z of [0.004, 0.058]) s.line(outer, { closed: true, w: 0.013, z, max: 0.3, wobble: 0.003 });
  s.line(inner.map((p) => [...p, 0.058]), { closed: true, w: 0.012, max: 0.3, wobble: 0.003 });
  s.line(archPts(1.36, 1.24, 2.24, 22, 0.105).map((p) => [...p, 0.004]), { closed: true, w: 0.009, max: 0.3 });
  // The big sweeping arch that springs from pilaster to pilaster
  s.arc(0, 2.45, 0.9, 0.02, Math.PI - 0.02, { w: 0.016, z: 0.004, n: 30 });
  s.arc(0, 2.45, 0.84, 0.02, Math.PI - 0.02, { w: 0.012, z: 0.004, n: 30 });
}

function portraitBay(s, flip = false) {
  archFrame(s);
  const z = 0.006;
  s.arc(0, 2.27, 0.5, 0, Math.PI, { w: 0.009, z, closed: true });
  s.trace(mural.urn, -0.17, 2.72, 0.34, { z, flip, w: 0.0085 });
  // Bevelled picture frame
  const o = [[-0.54, 1.36], [0.54, 1.36], [0.54, 2.2], [-0.54, 2.2]];
  const i = [[-0.47, 1.43], [0.47, 1.43], [0.47, 2.13], [-0.47, 2.13]];
  s.line(o.map((p) => [...p, z]), { closed: true, w: 0.014 });
  s.line(i.map((p) => [...p, z]), { closed: true, w: 0.012 });
  o.forEach((p, k) => s.line([[...p, z], [...i[k], z]], { w: 0.01 }));
  s.trace(mural.portrait, -0.36, 2.15, 0.72, { z, flip, w: 0.0095, delay: 0.6, spread: 2.2 });
}

function leafSprig(s, x, y, h, lean, z, { w = 0.009, leaves = 5 } = {}) {
  const top = [x + lean, y + h];
  s.curve([[x, y, z], [x + lean * 0.35, y + h * 0.5, z], [...top, z]], { w });
  for (let i = 1; i <= leaves; i++) {
    const t = i / (leaves + 0.4);
    const px = x + lean * t * t;
    const py = y + h * t;
    const dir = i % 2 ? 1 : -1;
    const l = h * 0.26 * (1.15 - t * 0.5);
    s.curve(
      [[px, py, z], [px + dir * l * 0.55, py + l * 0.62, z], [px + dir * l, py + l * 0.5, z], [px + dir * l * 0.5, py + l * 0.06, z], [px, py, z]],
      { w: w * 0.9 }
    );
    s.line([[px, py, z], [px + dir * l * 0.8, py + l * 0.4, z]], { w: w * 0.6 });
  }
}

function flower(s, x, y, r, z, { w = 0.009, petals = 5, turn = 0, fill = null } = {}) {
  for (let i = 0; i < petals; i++) {
    const a = turn + (i / petals) * Math.PI * 2;
    const sp = (Math.PI / petals) * 0.95;
    const P = (rr, aa) => [x + Math.cos(aa) * rr, y + Math.sin(aa) * rr];
    const pts = [P(r * 0.2, a), P(r * 0.75, a - sp), P(r, a - sp * 0.35), P(r * 0.92, a), P(r, a + sp * 0.35), P(r * 0.75, a + sp), P(r * 0.2, a)];
    if (fill) s.shape(pts, fill, z - 0.001);
    s.curve(pts.map((p) => [...p, z]), { w });
  }
  s.circle(x, y, r * 0.18, { z, w });
}

function windowBay(s) {
  archFrame(s);
  const z = 0.006;
  // Fanlight
  s.line([[-0.56, 2.2, z], [0.56, 2.2, z]], { w: 0.014 });
  s.line([[-0.56, 2.14, z], [0.56, 2.14, z]], { w: 0.012 });
  for (const a of [0.95, 1.28, 1.86, 2.2]) {
    s.line([[Math.cos(a) * 0.1, 2.2 + Math.sin(a) * 0.1, z], [Math.cos(a) * 0.56, 2.24 + Math.sin(a) * 0.5, z]], { w: 0.011 });
  }
  // Open casement on the left
  s.line([[-0.54, 1.3, z], [-0.54, 2.1, z], [-0.18, 2.04, z], [-0.18, 1.36, z]], { w: 0.013, closed: true });
  s.line([[-0.48, 1.4, z], [-0.48, 2.02, z], [-0.24, 1.97, z], [-0.24, 1.45, z]], { w: 0.01, closed: true });
  // Lantern
  s.line([[0.06, 2.14, z], [0.06, 1.98, z]], { w: 0.009 });
  s.line([[-0.03, 1.94, z], [0.06, 1.98, z], [0.15, 1.94, z], [0.12, 1.72, z], [0, 1.72, z]], { closed: true, w: 0.01 });
  flower(s, 0.06, 1.83, 0.055, z, { w: 0.007 });
  // Blown curtain
  s.curve([[0.14, 2.74, z], [0.2, 2.35, z], [0.36, 1.98, z], [0.6, 1.72, z]], { w: 0.013 });
  s.curve([[0.28, 2.7, z], [0.34, 2.4, z], [0.46, 2.16, z], [0.6, 2.02, z]], { w: 0.01 });
  s.curve([[0.24, 2.12, z], [0.34, 1.86, z], [0.5, 1.7, z]], { w: 0.008 });
  // Tub and foliage along the sill
  s.arc(0.3, 1.52, 0.26, 0, Math.PI * 2, { ry: 0.06, z, w: 0.01 });
  for (let i = 0; i < 13; i++) {
    const x = -0.55 + i * 0.092;
    const h = 0.09 + rnd() * 0.08;
    s.curve([[x, 1.3, z], [x - 0.045, 1.3 + h * 0.6, z], [x, 1.3 + h, z], [x + 0.05, 1.3 + h * 0.5, z], [x, 1.3, z]], { w: 0.009 });
  }
  flower(s, -0.3, 1.5, 0.05, z, { w: 0.008 });
  flower(s, 0.42, 1.49, 0.055, z, { w: 0.008, turn: 0.4 });
  // Brick planter under the frame
  s.line([[-0.74, 1.23, z], [0.74, 1.23, z], [0.68, 1.15, z], [-0.68, 1.15, z]], { closed: true, w: 0.012 });
  for (const x of [-0.45, -0.1, 0.22, 0.5]) s.line([[x, 1.23, z], [x + 0.01, 1.15, z]], { w: 0.01 });
}

function bookshelfPillar(s) {
  const w = 1.0;
  const d = 0.36;
  s.box(-w / 2, 0, 0, w, H, d, { w: 0.016 });
  const z = d + 0.005;
  const x0 = -0.4;
  const x1 = 0.4;
  // Scalloped pediment
  s.curve([[x0, 3.32, z], [-0.28, 3.38, z], [-0.16, 3.52, z], [0, 3.56, z], [0.16, 3.52, z], [0.28, 3.38, z], [x1, 3.32, z]], { w: 0.014 });
  s.curve([[x0 + 0.05, 3.32, z], [-0.2, 3.42, z], [0, 3.49, z], [0.2, 3.42, z], [x1 - 0.05, 3.32, z]], { w: 0.009 });
  s.line([[x0, 0.14, z], [x1, 0.14, z], [x1, 3.32, z], [x0, 3.32, z]], { closed: true, w: 0.015 });
  const shelves = [2.96, 2.6, 2.16, 1.72, 1.28, 0.9];
  shelves.forEach((y) => {
    s.line([[x0, y, z], [x1, y, z]], { w: 0.014 });
    s.line([[x0 + 0.03, y + 0.035, z], [x1 - 0.03, y + 0.035, z]], { w: 0.009 });
  });
  // Drawers with handles
  for (const y of [3.14, 2.78]) {
    s.curve([[-0.1, y + 0.02, z], [-0.06, y - 0.035, z], [0.06, y - 0.035, z], [0.1, y + 0.02, z]], { w: 0.013 });
    s.circle(-0.1, y + 0.03, 0.014, { z, w: 0.008 });
    s.circle(0.1, y + 0.03, 0.014, { z, w: 0.008 });
  }
  // Books
  const books = (y, from, to, lean) => {
    let x = from;
    while (x < to) {
      const bw = 0.045 + rnd() * 0.035;
      const bh = 0.24 + rnd() * 0.08;
      const k = rnd() < lean ? 0.06 : 0;
      s.line([[x, y, z], [x + bw, y, z], [x + bw + k, y + bh, z], [x + k, y + bh, z]], { closed: true, w: 0.01, max: 1 });
      if (rnd() > 0.4) s.line([[x + k * 0.8, y + bh * 0.8, z], [x + bw + k * 0.8, y + bh * 0.8, z]], { w: 0.007, max: 1 });
      x += bw + 0.008 + k;
    }
  };
  books(2.2, x0 + 0.05, x1 - 0.12, 0.2);
  books(1.32, x0 + 0.05, 0.1, 0.3);
  // Hanging planters on a string
  s.curve([[x0, 2.1, z], [-0.2, 2.03, z], [0, 2.07, z], [0.2, 2.02, z], [x1, 2.09, z]], { w: 0.008 });
  for (const [x, t] of [[-0.24, 0], [0.02, 1], [0.27, 0]]) {
    s.line([[x - 0.05, 1.9, z], [x, 2.04, z], [x + 0.05, 1.9, z]], { w: 0.007 });
    s.line([[x - 0.05, 1.9, z], [x + 0.05, 1.9, z], [x + 0.035, 1.8, z], [x - 0.035, 1.8, z]], { closed: true, w: 0.01 });
    for (const k of [-0.05, 0, 0.05]) s.curve([[x, 1.9, z], [x + k * 0.6, 1.94, z], [x + k, 1.93 + t * 0.02, z]], { w: 0.007 });
  }
  // Stacked books + cupboard
  for (let i = 0; i < 3; i++) s.box(0.14 + i * 0.015, 1.32 + i * 0.055, z - 0.005, 0.2 - i * 0.02, 0.05, 0.004, { w: 0.009 });
  s.line([[0, 0.2, z], [0, 0.86, z]], { w: 0.011 });
  for (const x of [x0 + 0.06, 0.05]) s.line([[x, 0.24, z], [x + 0.29, 0.24, z], [x + 0.29, 0.8, z], [x, 0.8, z]], { closed: true, w: 0.01 });
}

function banquette(s, zFrom, zTo, against = 'left') {
  const len = zFrom - zTo;
  const draw = () => {
    // Local: x along the bench, z out into the room
    s.box(0, 0, 0, len, 0.1, 0.62, { color: INK, w: 0.008 });
    s.box(0, 0.1, 0, len, 0.2, 0.7, { w: 0.012 });
    s.box(0, 0.3, 0, len, 0.16, 0.74, { w: 0.022 });
    const back = new THREE.Shape([[0.1, 0.46], [0.2, 0.46], [0.17, 1.02], [0.13, 1.1], [0.05, 1.11], [0, 1.08], [0, 0.46]].map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(back, { depth: len, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    g.translate(len, 0, 0);
    s.face(g, WHITE);
    s.line([[0, 1.11, 0.05], [len, 1.11, 0.05]], { w: 0.02, taper: 0 });
    s.line([[0, 0.465, 0.2], [len, 0.465, 0.2]], { w: 0.02, taper: 0 });
    // Black piping, the café's signature stripe
    const n = Math.round(len / 0.3);
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * len;
      s.curve([[x, 0.465, 0.204], [x, 0.75, 0.189], [x, 1.02, 0.174], [x, 1.09, 0.136], [x, 1.114, 0.05]], { w: 0.021, taper: 0.1, n: 8 });
    }
  };
  if (against === 'left') s.at(L, 0, zFrom, Math.PI / 2, draw);
  else s.at(zTo, 0, D, 0, draw);
}

/* ---------- furniture ---------- */

function chair(s) {
  // White café chair, facing +z
  const seat = new THREE.Shape();
  seat.moveTo(-0.2, -0.2);
  seat.lineTo(0.2, -0.2);
  seat.quadraticCurveTo(0.23, 0, 0.21, 0.19);
  seat.quadraticCurveTo(0, 0.23, -0.21, 0.19);
  seat.quadraticCurveTo(-0.23, 0, -0.2, -0.2);
  const sg = new THREE.ExtrudeGeometry(seat, { depth: 0.035, bevelEnabled: false, curveSegments: 5 });
  sg.rotateX(Math.PI / 2);
  sg.translate(0, 0.47, 0);
  s.solid(sg, { w: 0.011, angle: 40 });
  for (const [x, z, dx, dz] of [[-0.18, 0.17, -0.03, 0.04], [0.18, 0.17, 0.03, 0.04], [-0.18, -0.18, -0.03, -0.07], [0.18, -0.18, 0.03, -0.07]]) {
    const g = new THREE.CylinderGeometry(0.02, 0.014, 0.44, 5);
    g.translate(0, 0.22, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = 1 - p.getY(i) / 0.44;
      p.setX(i, p.getX(i) + x + dx * t);
      p.setZ(i, p.getZ(i) + z + dz * t);
    }
    g.computeVertexNormals();
    s.face(g, WHITE);
    for (const e of [-0.02, 0.02]) s.line([[x + e, 0.44, z], [x + dx + e * 0.7, 0, z + dz]], { w: 0.01, taper: 0.1 });
  }
  // Back with its slots
  const b = new THREE.Shape();
  b.moveTo(-0.15, 0.42);
  b.lineTo(-0.2, 0.68);
  b.quadraticCurveTo(-0.25, 0.84, -0.16, 0.86);
  b.quadraticCurveTo(0, 0.89, 0.16, 0.86);
  b.quadraticCurveTo(0.25, 0.84, 0.2, 0.68);
  b.lineTo(0.15, 0.42);
  b.closePath();
  const slot = (x0, x1, y0, y1) => {
    const h = new THREE.Path();
    h.moveTo(x0, y0);
    h.lineTo(x0, y1);
    h.lineTo(x1, y1);
    h.lineTo(x1, y0);
    h.closePath();
    b.holes.push(h);
  };
  slot(-0.155, -0.065, 0.6, 0.69);
  slot(-0.04, 0.04, 0.6, 0.69);
  slot(0.065, 0.155, 0.6, 0.69);
  slot(-0.12, -0.045, 0.48, 0.565);
  slot(0.045, 0.12, 0.48, 0.565);
  const bg = new THREE.ExtrudeGeometry(b, { depth: 0.028, bevelEnabled: false, curveSegments: 6 });
  const bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i);
    const y = bp.getY(i);
    bp.setZ(i, bp.getZ(i) - 0.2 + x * x * 1.1 - (y - 0.42) * 0.16);
  }
  bg.computeVertexNormals();
  s.solid(bg, { w: 0.01, angle: 62 });
}

function tableTop(s, kind) {
  // Drawn flat on the glass: local x/y is the table surface
  const t = 0.35;
  const z = 0.004;
  s.line([[-t + 0.03, -t + 0.03, z], [t - 0.03, -t + 0.03, z], [t - 0.03, t - 0.03, z], [-t + 0.03, t - 0.03, z]], { closed: true, w: 0.006 });
  if (kind === 'chess') {
    const n = 8;
    const c = 0.42 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) s.quad(-0.21 + i * c, -0.21 + j * c, c, c, INK, z);
    s.line([[-0.21, -0.21, z], [0.21, -0.21, z], [0.21, 0.21, z], [-0.21, 0.21, z]], { closed: true, w: 0.008 });
    for (const [x, y, r] of [[-0.28, -0.28, 0], [0.28, -0.28, 1.57], [0.28, 0.28, 3.14], [-0.28, 0.28, 4.71]]) {
      s.at(x, y, 0, 0, () => {
        s.curve([[-0.02, 0.1, z], [-0.03, 0.02, z], [0.02, -0.02, z], [0.1, -0.02, z]], { w: 0.007 });
        s.curve([[0, 0.05, z], [0.03, 0.03, z], [0.02, 0.0, z], [0, 0.02, z]], { w: 0.006 });
      }, { rz: r });
    }
  } else if (kind === 'ttt') {
    s.line([[-0.07, 0.21, z], [-0.055, -0.2, z]], { w: 0.018, taper: 0.8, delay: 1.2 });
    s.line([[0.06, 0.21, z], [0.085, -0.21, z]], { w: 0.018, taper: 0.8, delay: 1.5 });
    s.line([[-0.21, 0.06, z], [0.2, 0.075, z]], { w: 0.018, taper: 0.8, delay: 1.8 });
    s.line([[-0.2, -0.08, z], [0.21, -0.06, z]], { w: 0.018, taper: 0.8, delay: 2.1 });
  } else if (kind === 'ludo') {
    const c = 0.56 / 15;
    const at = (i) => -0.28 + i * c;
    for (const [i, j] of [[0, 0], [9, 0], [0, 9], [9, 9]]) {
      s.line([[at(i), at(j), z], [at(i + 6), at(j), z], [at(i + 6), at(j + 6), z], [at(i), at(j + 6), z]], { closed: true, w: 0.008 });
      for (const [a, b] of [[1.8, 1.8], [4.2, 1.8], [1.8, 4.2], [4.2, 4.2]]) s.circle(at(i + a), at(j + b), c * 0.7, { z, w: 0.006, n: 12 });
    }
    for (let k = 0; k <= 3; k++) {
      s.line([[at(6 + k), at(0), z], [at(6 + k), at(15), z]], { w: 0.005, max: 1 });
      s.line([[at(0), at(6 + k), z], [at(15), at(6 + k), z]], { w: 0.005, max: 1 });
    }
    for (let k = 1; k < 15; k++) {
      if (k > 6 && k < 9) continue;
      s.line([[at(6), at(k), z], [at(9), at(k), z]], { w: 0.005, max: 1 });
      s.line([[at(k), at(6), z], [at(k), at(9), z]], { w: 0.005, max: 1 });
    }
  } else {
    // Snakes and ladders
    const n = 8;
    const c = 0.56 / n;
    for (let k = 0; k <= n; k++) {
      s.line([[-0.28 + k * c, -0.28, z], [-0.28 + k * c, 0.28, z]], { w: 0.005, max: 1 });
      s.line([[-0.28, -0.28 + k * c, z], [0.28, -0.28 + k * c, z]], { w: 0.005, max: 1 });
    }
    s.curve([[-0.2, 0.22, z], [-0.1, 0.12, z], [-0.2, 0.04, z], [-0.08, -0.06, z], [-0.16, -0.18, z]], { w: 0.02, taper: 0.7, n: 24 });
    s.curve([[0.22, 0.1, z], [0.12, 0.02, z], [0.2, -0.08, z], [0.1, -0.2, z]], { w: 0.018, taper: 0.7, n: 20 });
    for (const k of [0, 0.05]) s.line([[0.0 + k, -0.2, z], [0.1 + k, 0.22, z]], { w: 0.009 });
    for (let k = 0; k < 7; k++) s.line([[0.01 + k * 0.0143, -0.16 + k * 0.06, z], [0.06 + k * 0.0143, -0.16 + k * 0.06, z]], { w: 0.007, max: 1 });
  }
}

function table(s, kind) {
  s.box(-0.36, 0.72, -0.36, 0.72, 0.045, 0.72, { w: 0.013 });
  s.box(-0.35, 0.765, -0.35, 0.7, 0.008, 0.7, { color: '#eef7f5', w: 0.007 });
  const leg = new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10);
  leg.translate(0, 0.37, 0);
  s.face(leg, WHITE);
  for (const x of [-0.036, 0.036]) {
    s.line([[x, 0.03, 0], [x, 0.72, 0]], { w: 0.01, taper: 0 });
    s.line([[0, 0.03, x], [0, 0.72, x]], { w: 0.01, taper: 0 });
  }
  s.box(-0.21, 0, -0.21, 0.42, 0.025, 0.42, { w: 0.011 });
  s.at(0, 0.775, 0, 0, () => tableTop(s, kind), { rx: -Math.PI / 2 });
}

function armchair(s) {
  // Winged armchair facing +x
  const side = new THREE.Shape();
  side.moveTo(-0.4, 0.1);
  side.lineTo(0.36, 0.1);
  side.lineTo(0.36, 0.52);
  side.quadraticCurveTo(0.34, 0.6, 0.24, 0.59);
  side.lineTo(0.02, 0.6);
  side.quadraticCurveTo(-0.14, 0.64, -0.17, 0.86);
  side.quadraticCurveTo(-0.18, 1.1, -0.28, 1.14);
  side.quadraticCurveTo(-0.42, 1.14, -0.42, 1.0);
  side.closePath();
  for (const z of [-0.4, 0.31]) {
    const g = new THREE.ExtrudeGeometry(side, { depth: 0.09, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, z);
    s.solid(g, { w: 0.02, angle: 40 });
  }
  s.box(-0.36, 0.14, -0.31, 0.7, 0.2, 0.62, { w: 0.012 });
  s.box(-0.28, 0.34, -0.3, 0.64, 0.13, 0.6, { w: 0.018 });
  const back = new THREE.BoxGeometry(0.16, 0.78, 0.62);
  back.rotateZ(0.12);
  back.translate(-0.3, 0.78, 0);
  s.solid(back, { w: 0.014 });
  s.box(-0.14, 0.48, -0.16, 0.1, 0.28, 0.32, { w: 0.012 });
  for (const [x, z] of [[-0.34, -0.34], [0.3, -0.34], [-0.34, 0.34], [0.3, 0.34]]) s.box(x - 0.02, 0, z - 0.02, 0.04, 0.1, 0.04, { color: INK, w: 0.008 });
}

/* ---------- back wall, right wall, ceiling ---------- */

function backWall(s) {
  s.at(0, 0, D + 0.01, 0, () => {
    // Trellis
    const cx = -0.3;
    const cy = 1.42;
    const r = 2.15;
    const outside = (x, y) => Math.hypot(x - cx, y - cy) > r + 0.1;
    for (const dir of [1, -1]) {
      for (let k = -9; k < 9; k += 0.34) {
        let run = [];
        const flush = () => {
          if (run.length > 1) s.line([run[0], run[run.length - 1]], { w: 0.006, wobble: 0.01 });
          run = [];
        };
        for (let y = 1.4; y <= 3.75; y += 0.08) {
          const x = k + dir * y * 0.9;
          if (x > L && x < R && outside(x, y)) run.push([x, y, 0]);
          else flush();
        }
        flush();
      }
    }
    // The half-moon window
    for (const rr of [r, r + 0.07, r - 0.06]) s.arc(cx, cy, rr, 0, Math.PI, { w: 0.016, n: 48 });
    s.line([[cx - r - 0.2, cy, 0], [cx + r + 0.2, cy, 0]], { w: 0.02 });
    s.line([[cx - r - 0.2, cy - 0.08, 0], [cx + r + 0.2, cy - 0.08, 0]], { w: 0.012 });
    for (let col = -4; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        const w = 0.5;
        const h = 0.48;
        const x0 = cx + col * w + 0.04;
        const y0 = cy + 0.06 + row * h;
        const x1 = x0 + w - 0.08;
        const y1 = y0 + h - 0.08;
        const far = Math.max(Math.hypot(x0 - cx, y1 - cy), Math.hypot(x1 - cx, y1 - cy));
        if (far > r - 0.08) continue;
        s.line([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], { closed: true, w: 0.011 });
        const m = (x0 + x1) / 2;
        s.curve([[x0 + 0.05, y0 + 0.1, 0], [m - 0.05, y0 + 0.2 + rnd() * 0.08, 0], [m + 0.05, y0 + 0.12, 0], [x1 - 0.05, y0 + 0.24, 0]], { w: 0.007 });
        if (rnd() > 0.5) s.circle(m + 0.08, y1 - 0.1, 0.035, { w: 0.007 });
      }
    }
    for (let x = L + 0.2; x < R; x += 0.28) s.line([[x, 0.12, 0], [x, cy - 0.1, 0]], { w: 0.01 });
  });
  // Mint pastry counter
  s.at(1.35, 0, D + 0.2, 0, () => {
    s.box(0, 0, 0, 1.5, 0.5, 0.7, { color: MINT, w: 0.013 });
    s.box(0, 0.5, 0, 1.5, 0.85, 0.6, { color: '#e6f5f0', w: 0.013 });
    s.box(-0.03, 1.35, -0.03, 1.56, 0.06, 0.7, { color: MINT, w: 0.013 });
    for (const y of [0.76, 1.04]) {
      s.line([[0, y, 0.61], [1.5, y, 0.61]], { w: 0.01 });
      for (let i = 0; i < 6; i++) {
        const x = 0.14 + i * 0.24;
        if ((i + (y > 1 ? 1 : 0)) % 2) {
          s.arc(x, y + 0.02, 0.07, 0, Math.PI, { z: 0.612, w: 0.009, closed: true });
          s.circle(x, y + 0.105, 0.015, { z: 0.612, w: 0.008 });
        } else {
          s.line([[x - 0.07, y + 0.01, 0.612], [x + 0.07, y + 0.01, 0.612], [x - 0.05, y + 0.12, 0.612]], { closed: true, w: 0.009 });
        }
      }
    }
  });
}

function rightWall(s) {
  // Brick column by the window
  s.at(R, 0, -0.1, -Math.PI / 2, () => {
    s.box(-1.0, 0, 0, 0.8, H, 0.22, { w: 0.014 });
  });
  s.at(R - 0.225, 0, -0.1, -Math.PI / 2, () => {
    for (let row = 0; row < 24; row++) {
      const y = 0.1 + row * 0.155;
      s.line([[-1.0, y, 0], [-0.2, y, 0]], { w: 0.007 });
      for (let k = 0; k < 3; k++) {
        const x = -0.98 + k * 0.3 + (row % 2) * 0.15;
        if (x < -0.22) s.line([[x, y, 0], [x, y + 0.155, 0]], { w: 0.007, max: 1 });
      }
    }
  }, {});
  // Tall painted plants in vases
  s.at(R - 0.01, 0, -3.1, -Math.PI / 2, () => {
    const vase = (x, w, h) => {
      s.curve([[x - w * 0.3, 0.3 + h, 0], [x - w * 0.36, 0.3 + h * 0.86, 0], [x - w * 0.5, 0.3 + h * 0.5, 0], [x - w * 0.3, 0.3, 0]], { w: 0.014 });
      s.curve([[x + w * 0.3, 0.3 + h, 0], [x + w * 0.36, 0.3 + h * 0.86, 0], [x + w * 0.5, 0.3 + h * 0.5, 0], [x + w * 0.3, 0.3, 0]], { w: 0.014 });
      s.arc(x, 0.3 + h, w * 0.3, 0, Math.PI * 2, { ry: 0.03, w: 0.012 });
      s.line([[x - w * 0.3, 0.3, 0], [x + w * 0.3, 0.3, 0]], { w: 0.014 });
      s.curve([[x - w * 0.42, 0.3 + h * 0.6, 0], [x, 0.3 + h * 0.54, 0], [x + w * 0.42, 0.3 + h * 0.6, 0]], { w: 0.01 });
    };
    [[-1.1, 0.5, 0.8], [0.1, 0.62, 1.0], [1.5, 0.5, 0.76]].forEach(([x, w, h], i) => {
      vase(x, w, h);
      const top = 0.32 + h;
      leafSprig(s, x, top, 1.5, -0.55, 0, { w: 0.012, leaves: 6 });
      leafSprig(s, x, top, 1.75 + i * 0.08, 0.1, 0, { w: 0.012, leaves: 7 });
      leafSprig(s, x, top, 1.35, 0.6, 0, { w: 0.012, leaves: 5 });
      flower(s, x - 0.22, top + 0.75, 0.16, 0.002, { w: 0.011, petals: 6, turn: i });
    });
  });
  // Teapots on a painted shelf
  s.at(R - 0.01, 0, -7.6, -Math.PI / 2, () => {
    for (const y of [1.5, 2.4]) {
      s.line([[-1.6, y, 0], [1.6, y, 0]], { w: 0.018 });
      s.line([[-1.6, y - 0.07, 0], [1.6, y - 0.07, 0]], { w: 0.012 });
      for (const x of [-1.3, 1.3]) s.curve([[x, y - 0.07, 0], [x + 0.02, y - 0.24, 0], [x + 0.14, y - 0.3, 0]], { w: 0.012 });
    }
    const pot = (x, y, k) => {
      s.curve([[x - 0.16 * k, y, 0], [x - 0.27 * k, y + 0.16 * k, 0], [x - 0.15 * k, y + 0.36 * k, 0], [x + 0.15 * k, y + 0.36 * k, 0], [x + 0.27 * k, y + 0.16 * k, 0], [x + 0.16 * k, y, 0]], { w: 0.015 });
      s.arc(x, y + 0.36 * k, 0.15 * k, 0, Math.PI, { ry: 0.07 * k, w: 0.012 });
      s.circle(x, y + 0.46 * k, 0.025 * k, { w: 0.012 });
      s.curve([[x + 0.25 * k, y + 0.12 * k, 0], [x + 0.4 * k, y + 0.2 * k, 0], [x + 0.42 * k, y + 0.36 * k, 0], [x + 0.5 * k, y + 0.38 * k, 0]], { w: 0.013 });
      s.curve([[x - 0.24 * k, y + 0.28 * k, 0], [x - 0.46 * k, y + 0.34 * k, 0], [x - 0.44 * k, y + 0.08 * k, 0], [x - 0.24 * k, y + 0.1 * k, 0]], { w: 0.013 });
    };
    pot(-0.95, 1.5, 1.1);
    pot(0.2, 1.5, 0.8);
    pot(0.75, 2.4, 1.15);
    for (const x of [-1.2, -0.75, -0.3]) {
      s.line([[x - 0.12, 2.62, 0], [x - 0.08, 2.41, 0], [x + 0.08, 2.41, 0], [x + 0.12, 2.62, 0]], { w: 0.012, closed: true });
      s.arc(x + 0.12, 2.53, 0.05, -1.4, 1.4, { w: 0.011 });
      s.curve([[x - 0.03, 2.67, 0], [x, 2.72, 0], [x - 0.03, 2.77, 0], [x, 2.83, 0]], { w: 0.008 });
    }
    for (const x of [1.15]) {
      leafSprig(s, x, 1.72, 0.5, 0.12, 0, { leaves: 4 });
      s.line([[x - 0.12, 1.72, 0], [x + 0.12, 1.72, 0], [x + 0.08, 1.5, 0], [x - 0.08, 1.5, 0]], { w: 0.012, closed: true });
    }
  });
}

function ceiling(s) {
  // Gold oval coffers: the room's one warm note
  for (const [x, z, rx, rz] of [[-0.5, -3.4, 0.85, 0.5], [0.3, -8.2, 0.85, 0.5]]) {
    s.at(x, H - 0.01, z, 0, () => {
      const e = new THREE.Shape();
      e.absellipse(0, 0, rx, rz, 0, Math.PI * 2);
      const g = new THREE.ShapeGeometry(e, 32);
      s.face(g, GOLD);
      s.arc(0, 0, rx, 0, Math.PI * 2, { ry: rz, w: 0.02, z: 0.01, taper: 0, n: 40 });
      s.arc(0, 0, rx - 0.09, 0, Math.PI * 2, { ry: rz - 0.07, w: 0.01, z: 0.012, taper: 0, n: 40 });
      flower(s, 0, 0, 0.3, 0.012, { w: 0.009, petals: 8 });
    }, { rx: Math.PI / 2 });
  }
  for (const [x, z] of [[-2, -1.6], [1.4, -2.4], [-2, -5.4], [1.4, -5.6], [-2, -9], [1.8, -9.4]]) {
    s.at(x, H - 0.012, z, 0, () => {
      s.circle(0, 0, 0.09, { w: 0.012, n: 16 });
      s.circle(0, 0, 0.06, { w: 0.007, n: 14 });
    }, { rx: Math.PI / 2 });
  }
  // Bubble chandelier
  s.at(1.35, 3.0, -1.9, 0.35, () => {
    s.line([[0, 1, 0], [0, 0, 0]], { w: 0.008, taper: 0 });
    s.line([[-0.75, 0.1, 0], [-0.2, -0.02, 0], [0.25, 0.08, 0], [0.8, -0.04, 0]], { w: 0.011, taper: 0 });
    for (const [x, y, r] of [[-0.75, 0, 0.11], [-0.45, 0.17, 0.09], [-0.18, -0.12, 0.1], [0.08, 0.15, 0.1], [0.32, -0.02, 0.11], [0.56, 0.12, 0.08], [0.8, -0.12, 0.1]]) {
      const disc = new THREE.CircleGeometry(r, 24);
      disc.translate(x, y, 0.01);
      s.face(disc, '#fff6d6');
      const core = new THREE.CircleGeometry(r * 0.3, 12);
      core.translate(x, y, 0.014);
      s.face(core, GOLD);
      s.circle(x, y, r, { z: 0.02, w: 0.01 });
      s.arc(x, y, r * 0.7, 0.5, 1.4, { z: 0.02, w: 0.007 });
    }
  });
}

/* ---------- street ---------- */

function scooter(s) {
  const z = 0.01;
  const red = '#c9cad2';
  const wheel = (x) => {
    const d = new THREE.CircleGeometry(0.23, 26);
    d.translate(x, 0.23, 0);
    s.face(d, INK);
    const h = new THREE.CircleGeometry(0.12, 20);
    h.translate(x, 0.23, 0.004);
    s.face(h, WHITE);
    s.circle(x, 0.23, 0.23, { z, w: 0.02 });
    s.circle(x, 0.23, 0.05, { z, w: 0.012 });
  };
  wheel(-0.52);
  wheel(0.62);
  const rear = [[-0.86, 0.5], [-0.78, 0.36], [-0.5, 0.3], [-0.22, 0.26], [0.02, 0.24], [0.1, 0.3], [-0.02, 0.38], [-0.1, 0.6], [-0.2, 0.72], [-0.7, 0.72], [-0.84, 0.62]];
  s.shape(rear, red, 0.006);
  s.curve(rear.map((p) => [...p, z]), { loop: true, w: 0.018 });
  s.curve([[-0.74, 0.58, z], [-0.5, 0.64, z], [-0.28, 0.5, z], [-0.5, 0.42, z], [-0.72, 0.48, z]], { w: 0.011 });
  const seat = [[-0.8, 0.74], [-0.2, 0.72], [-0.08, 0.76], [-0.18, 0.86], [-0.5, 0.88], [-0.78, 0.84]];
  s.shape(seat, INK, 0.008);
  s.curve(seat.map((p) => [...p, z]), { loop: true, w: 0.014 });
  s.line([[0.02, 0.24, z], [0.36, 0.24, z], [0.42, 0.34, z]], { w: 0.03 });
  const shield = [[0.36, 0.26], [0.5, 0.32], [0.46, 0.66], [0.4, 0.98], [0.3, 1.0], [0.34, 0.66]];
  s.shape(shield, WHITE, 0.006);
  s.curve(shield.map((p) => [...p, z]), { loop: true, w: 0.017 });
  const fender = [[0.4, 0.4], [0.62, 0.52], [0.86, 0.36], [0.7, 0.42], [0.5, 0.34]];
  s.shape(fender, red, 0.012);
  s.curve(fender.map((p) => [...p, 0.016]), { loop: true, w: 0.015 });
  s.line([[0.36, 0.98, z], [0.22, 1.08, z], [0.1, 1.06, z]], { w: 0.026 });
  const lamp = new THREE.CircleGeometry(0.07, 18);
  lamp.translate(0.46, 1.0, 0.012);
  s.face(lamp, '#fff1bd');
  s.circle(0.46, 1.0, 0.07, { z: 0.016, w: 0.014 });
  s.line([[0.26, 1.08, z], [0.2, 1.28, z]], { w: 0.01 });
  s.circle(0.17, 1.33, 0.06, { z, w: 0.013 });
  s.curve([[-0.84, 0.74, z], [-1.02, 0.8, z], [-0.98, 0.64, z], [-0.84, 0.62, z]], { w: 0.014 });
  s.line([[-0.1, 0.26, z], [-0.16, 0.02, z]], { w: 0.016 });
}

function plant(s, x, z, h, flowers) {
  s.at(x, 0.5, z, (rnd() - 0.5) * 0.8, () => {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const lean = (i - (n - 1) / 2) * 0.13;
      const l = h * (0.6 + rnd() * 0.4);
      const tip = [lean * 1.6, l];
      const pts = [[0, 0], [lean * 0.4 - 0.05, l * 0.5], tip, [lean * 0.9 + 0.06, l * 0.5]];
      s.shape(pts, i % 2 ? LEAF : '#8bc187', i * 0.012);
      s.curve([...pts, pts[0]].map((p) => [...p, i * 0.012 + 0.004]), { w: 0.008 });
    }
    if (flowers) flower(s, (rnd() - 0.5) * 0.14, h * 1.02, 0.11 + rnd() * 0.035, 0.07, { w: 0.009, petals: 6, turn: rnd() * 2, fill: BLOOM });
  });
}

function sign(s, runs, x, y, z, color, side, opt) {
  const { items } = layout(runs, opt);
  s.at(x, y, z, 0, () => {
    for (const it of items) {
      const g = letterGeometry(it.ch, it.k, opt.depth);
      g.translate(it.x, it.y, 0);
      s.face(g, (n) => (Math.abs(n.z) > 0.6 ? color : side));
      s.edges(g, { w: opt.w, angle: 36, wobble: 0, max: 1 });
    }
  });
}

function street(s) {
  const top = 5.02;
  const base = 3.72;
  // Café fascia and piers
  s.box(L - 0.35, base, 0, 7.5, top - base, 0.4, { color: SHADE, w: 0.02 });
  sign(s, [['THE', 0.4], ['LOLO', 0.74, -0.1], ['CAFE', 0.4]], 0.2, 4.15, 0.4, INK, '#8d8d99', { depth: 0.13, w: 0.011, gap: 0.2 });
  s.box(L - 0.35, 0, -0.1, 0.35, base, 0.4, { w: 0.016 });
  s.box(R, 0, -0.1, 0.95, base, 0.45, { w: 0.016 });
  // Window mullions, sill
  s.box(L, 0, -0.08, R - L, 0.42, 0.14, { color: SHADE, w: 0.014 });
  s.line([[0.55, 0.42, 0.02], [0.55, base, 0.02]], { w: 0.008, taper: 0 });

  // Building above: timber cladding and long windows
  s.box(-9.4, top + 0.02, -0.6, 15.4, 5.2, 1.0, { color: '#f7f6f5', w: 0.018 });
  for (let y = top + 0.3; y < top + 5; y += 0.27) s.line([[-9.4, y, 0.41], [6, y, 0.41]], { w: 0.006, max: 0.6, wobble: 0.012 });
  for (const y of [top + 1.1, top + 3.1]) {
    s.box(-8.4, y, 0.38, 13.2, 1.25, 0.06, { color: '#dfeaf2', w: 0.016 });
    for (let x = -6.4; x < 4.6; x += 2.1) s.line([[x, y, 0.45], [x, y + 1.25, 0.45]], { w: 0.012 });
    s.line([[-8.4, y + 0.42, 0.45], [4.8, y + 0.42, 0.45]], { w: 0.008 });
  }

  // Fresh-Up Bakery next door
  const bx0 = -9.3;
  const bx1 = L - 0.5;
  s.at(0, 0, -3.2, 0, () => s.quad(bx0, 0, bx1 - bx0, 3.6, BLUSH));
  s.at(bx0, 0, 0, Math.PI / 2, () => s.quad(0, 0, 3.2, 3.6, '#ffd6e6'));
  s.at(bx1, 0, -3.2, -Math.PI / 2, () => s.quad(0, 0, 3.2, 3.6, '#ffd6e6'));
  s.at(0, 3.6, 0, 0, () => s.quad(bx0, 0, bx1 - bx0, 3.2, '#fff0f6'), { rx: -Math.PI / 2 });
  s.at(0, 0.56, 0, 0, () => s.quad(bx0, 0, bx1 - bx0, 3.2, '#f6eef2'), { rx: -Math.PI / 2 });
  for (const x of [bx0, bx1]) s.line([[x, 0.56, 0], [x, 0.56, -3.2], [x, 3.6, -3.2], [x, 3.6, 0]], { w: 0.014 });
  s.line([[bx0, 3.6, -3.2], [bx1, 3.6, -3.2]], { w: 0.012 });
  s.at(0, 0.56, -3.18, 0, () => {
    for (const x of [-8.3, -7.1, -5.9, -4.7]) {
      s.at(x, 0, 0, 0, () => {
        const o = archPts(0.9, 0.3, 1.8);
        s.shape(o, '#ffffff', 0.002);
        s.line(o.map((p) => [...p, 0.01]), { closed: true, w: 0.016 });
        s.line(archPts(0.9, 0.3, 1.8, 20, 0.07).map((p) => [...p, 0.01]), { closed: true, w: 0.01 });
        for (const y of [0.75, 1.2, 1.65]) {
          s.line([[-0.38, y, 0.01], [0.38, y, 0.01]], { w: 0.012 });
          for (const q of [-0.24, 0, 0.24]) s.line([[q - 0.08, y, 0.01], [q + 0.08, y, 0.01], [q + 0.07, y + 0.18, 0.01], [q - 0.07, y + 0.18, 0.01]], { closed: true, w: 0.009, max: 1 });
        }
      });
    }
  });
  s.box(-7.9, 0.56, -1.9, 3.6, 0.4, 0.8, { color: '#ffffff', w: 0.013 });
  s.box(-7.9, 0.96, -1.9, 3.6, 0.6, 0.7, { color: '#fff3d4', w: 0.013 });
  s.line([[-7.9, 1.26, -1.19], [-4.3, 1.26, -1.19]], { w: 0.009 });
  for (let i = 0; i < 11; i++) {
    const x = -7.7 + i * 0.32;
    for (const y of [0.98, 1.28]) s.arc(x, y, 0.09, 0, Math.PI, { z: -1.185, w: 0.01, closed: true });
  }
  s.box(bx0 - 0.1, 3.5, 0, bx1 - bx0 + 0.1, 1.15, 0.36, { color: '#f5f0f4', w: 0.02 });
  sign(s, [['Fresh-up', 0.5]], (bx0 + bx1) / 2, 4.02, 0.36, PINK, '#b3127a', { depth: 0.1, w: 0.009 });
  sign(s, [['Bakery', 0.2]], (bx0 + bx1) / 2, 3.65, 0.36, PINK, '#b3127a', { depth: 0.06, w: 0.006, track: 0.08 });
  // Steps up to the bakery
  for (let i = 0; i < 4; i++) s.box(bx0, 0, 0.02, bx1 - bx0 + 0.35, 0.56 - i * 0.14, 0.4 + i * 0.34, { color: '#f0f0f2', w: 0.013 });

  // Planter bed under the café window
  s.box(L - 0.1, 0, 0.45, 7.3, 0.5, 0.95, { color: '#e9e9ee', w: 0.016 });
  for (let i = 0; i < 46; i++) {
    const back = i % 2;
    const x = L + 0.05 + (i / 46) * 7.0 + (rnd() - 0.5) * 0.1;
    plant(s, x, back ? 0.72 : 1.16, (back ? 0.56 : 0.4) + rnd() * 0.16, i % 5 !== 0);
  }

  // Pavement
  s.line([[-12, 0, 1.46], [10, 0, 1.46]], { w: 0.012, max: 0.6 });
  s.line([[-12, 0, 3.6], [12, 0, 3.6]], { w: 0.012, max: 0.6 });
  for (let i = 0; i < 12; i++) s.line([[-10 + i * 1.8, 0, 1.5], [-10.6 + i * 1.95, 0, 3.6]], { w: 0.008, max: 0.6 });
  s.at(2.35, 0, 2.7, 0.18, () => scooter(s));
  s.at(4.25, 0, 2.9, 0.22, () => scooter(s));
}

/* ---------- curtains (separate, they move) ---------- */

function drape(s, dir) {
  // Hinged at x = 0, falling towards dir
  const X = (v) => v * dir;
  const outline = [
    [0, 3.7], [1.75, 3.7], [1.66, 3.1], [1.36, 2.5], [0.78, 1.9], [0.5, 1.62], [0.62, 1.3], [0.86, 0.8], [1.02, 0.36], [0, 0.36],
  ];
  const c = new THREE.CatmullRomCurve3(outline.slice(1, -1).map((p) => new THREE.Vector3(X(p[0]), p[1], 0)), false, 'centripetal');
  const edge = c.getPoints(40).map((p) => [p.x, p.y]);
  s.shape([[0, 3.7], ...edge, [0, 0.36]], DRAPE);
  s.line(edge.map((p) => [...p, 0.01]), { w: 0.024, wobble: 0, max: 1 });
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    s.curve(
      [[X(1.7 * t), 3.6, 0.01], [X(1.55 * t), 2.9, 0.01], [X(1.0 * t + 0.02), 2.25, 0.01], [X(0.46 * t + 0.03), 1.72, 0.01]],
      { w: 0.013 + (i % 2) * 0.005, taper: 0.8, n: 16 }
    );
    s.curve([[X(0.46 * t + 0.02), 1.5, 0.01], [X(0.66 * t), 1.0, 0.01], [X(0.96 * t), 0.4, 0.01]], { w: 0.014, taper: 0.7, n: 12 });
  }
  // Tie-back and tassel
  const band = [[0, 1.74], [0.3, 1.66], [0.54, 1.7], [0.55, 1.58], [0.3, 1.53], [0, 1.6]].map((p) => [X(p[0]), p[1]]);
  s.shape(band, WHITE, 0.012);
  s.line(band.map((p) => [...p, 0.02]), { closed: true, w: 0.015 });
  const tx = X(0.34);
  s.curve([[tx, 1.56, 0.02], [tx + X(0.06), 1.36, 0.02], [tx, 1.2, 0.02]], { w: 0.012 });
  const tassel = [[tx - 0.05, 1.2], [tx + 0.05, 1.2], [tx + 0.09, 0.86], [tx - 0.09, 0.86]];
  s.shape(tassel, WHITE, 0.016);
  s.line(tassel.map((p) => [...p, 0.024]), { closed: true, w: 0.013 });
  for (const k of [-0.04, 0, 0.04]) s.line([[tx + k * 0.6, 1.18, 0.024], [tx + k * 1.4, 0.88, 0.024]], { w: 0.008 });
}

function valance(s) {
  const n = 6;
  const w = (R - L) / n;
  for (let i = 0; i < n; i++) {
    const x0 = L + i * w;
    const pts = [[x0, 3.72]];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      pts.push([x0 + w * t, 3.42 - Math.sin(Math.PI * t) * 0.4]);
    }
    pts.push([x0 + w, 3.72]);
    s.shape(pts, DRAPE, 0.02 + (i % 2) * 0.004);
    for (const [d, lw] of [[0.4, 0.024], [0.29, 0.014], [0.18, 0.014], [0.08, 0.012]]) {
      const c = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        c.push([x0 + w * (0.02 + 0.96 * t), 3.46 + (0.4 - d) * 0.25 - Math.sin(Math.PI * t) * d - 0.04, 0.034]);
      }
      s.line(c, { w: lw, max: 1, wobble: 0, taper: 0.7 });
    }
    s.line([[x0, 3.72, 0.034], [x0, 3.38, 0.034]], { w: 0.018 });
  }
}

/* ---------- textures & glow ---------- */

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,205,92,.95)');
  g.addColorStop(0.35, 'rgba(255,214,120,.45)');
  g.addColorStop(1, 'rgba(255,220,140,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function marathiPlane() {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 640;
  const x = c.getContext('2d');
  x.fillStyle = '#1b1b21';
  x.textAlign = 'center';
  x.font = '700 150px Kalam, "Nirmala UI", sans-serif';
  x.fillText('दि', 192, 160);
  x.fillText('लोलो', 192, 345);
  x.fillText('कॅफे', 192, 530);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 1.2),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
  );
  m.position.set(R + 0.475, 2.35, 0.37);
  m.renderOrder = 3;
  return m;
}

function fairyLights(glow) {
  const wire = new Sketch({ order: () => 0 });
  const pos = [];
  const top = 5.0;
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const a = new THREE.Vector3(-8.8 + t * 13.6, top, 0.5);
    const b = new THREE.Vector3(-11 + t * 19, top + 2.1 + Math.sin(t * 9) * 0.3, 5.4);
    const pts = [];
    for (let k = 0; k <= 18; k++) {
      const u = k / 18;
      const p = a.clone().lerp(b, u);
      p.y -= Math.sin(Math.PI * u) * 0.75;
      pts.push([p.x, p.y, p.z]);
      if (k > 0) pos.push(p.x, p.y - 0.03, p.z);
    }
    wire.line(pts, { w: 0.006, max: 1, wobble: 0, taper: 0, delay: 0 });
  }
  // A swag pinned along both signs
  for (let sw = 0; sw < 8; sw++) {
    const x0 = -9.2 + sw * 1.66;
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const p = [x0 + 1.66 * u, top - Math.sin(Math.PI * u) * 0.22, 0.52];
      pts.push(p);
      pos.push(p[0], p[1] - 0.02, p[2]);
    }
    wire.line(pts, { w: 0.005, max: 1, wobble: 0, taper: 0, delay: 0 });
  }
  const count = pos.length / 3;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => Math.random() * 6.28), 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: { value: 0 }, uMap: { value: glow }, uS: { value: 1 } },
    vertexShader: `attribute float aP; uniform float uT,uS; varying float vA;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
      vA = .72 + .28*sin(uT*2.2 + aP); gl_PointSize = uS * (.2 + .05*vA) / -mv.z; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ vec2 p = gl_PointCoord - .5; float d = length(p);
      vec4 halo = texture2D(uMap, gl_PointCoord) * vec4(1.,1.,1.,vA);
      float core = 1. - smoothstep(.11,.15,d);
      gl_FragColor = mix(halo, vec4(1.,.8,.2,1.), core);
      #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;
  const group = wire.build();
  group.add(points);
  return { group, mat };
}

/* ---------- assembly ---------- */

export function buildCafe() {
  const root = new THREE.Group();
  const glow = glowTexture();

  const room = new Sketch();
  shell(room);
  floor(room);

  const bays = [
    [-1.75, 'window'],
    [-3.75, 'portrait'],
    [-7.35, 'window'],
    [-9.35, 'portrait2'],
  ];
  for (const [z, kind] of bays) {
    room.at(L + 0.005, 0, z, Math.PI / 2, () => {
      if (kind === 'window') windowBay(room);
      else portraitBay(room, kind === 'portrait2');
    });
  }
  const pil = [-0.75, -2.75, -4.75, -6.35, -8.35, -10.35];
  for (const z of pil) room.at(L, 0, z, Math.PI / 2, () => pilaster(room));
  room.at(L, 0, -5.55, Math.PI / 2, () => bookshelfPillar(room));
  banquette(room, -0.5, -5.0);
  banquette(room, -6.1, -11.2);
  backWall(room);
  rightWall(room);
  ceiling(room);

  const tables = [
    [-2.05, -1.75, 'ludo'],
    [-2.05, -3.75, 'chess'],
    [-2.05, -7.35, 'ttt'],
    [-2.05, -9.35, 'snakes'],
  ];
  for (const [x, z, kind] of tables) {
    room.at(x, 0, z, Math.PI / 2, () => table(room, kind));
    room.at(x + 0.68, 0, z + 0.04, -Math.PI / 2 + (rnd() - 0.5) * 0.35, () => chair(room));
  }
  // Window seats: two wing chairs facing each other
  room.at(2.0, 0, -1.3, 0, () => table(room, 'ludo'));
  room.at(1.12, 0, -1.3, 0, () => armchair(room));
  room.at(2.8, 0, -1.3, Math.PI, () => armchair(room));
  root.add(room.build());

  const out = new Sketch({ order: () => 0 });
  street(out);
  root.add(out.build());
  root.add(marathiPlane());

  // Curtains hang just inside the glass
  const mk = (fn) => {
    const s = new Sketch({ order: () => 0 });
    fn(s);
    return s.build();
  };
  const left = mk((s) => drape(s, 1));
  left.position.set(L, 0, -0.04);
  const right = mk((s) => drape(s, -1));
  right.position.set(R, 0, -0.04);
  const val = mk(valance);
  val.position.z = -0.03;
  root.add(left, right, val);

  // Warm uplight above each pilaster
  const gm = new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.75 });
  const gp = new THREE.PlaneGeometry(1.1, 1.2);
  const glows = new THREE.Group();
  for (const z of pil) {
    const m = new THREE.Mesh(gp, gm);
    m.position.set(L + 0.012, 2.62, z);
    m.rotation.y = Math.PI / 2;
    m.renderOrder = 1;
    glows.add(m);
  }
  root.add(glows);

  const lights = fairyLights(glow);
  root.add(lights.group);

  return { root, curtains: { left, right }, glowMat: gm, lights, tables };
}
