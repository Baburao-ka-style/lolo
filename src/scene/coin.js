import * as THREE from 'three';
import { Sketch, shared, rnd } from './ink.js';
import { layout, letterGeometry } from './lettering.js';

/*
 * The café logo as an object: half pizza, half latte, spinnable.
 * Front faces +z. The back is a plate that says LOLO.
 */

const HALF = Math.PI;

function halfDisc(r, z, start) {
  const g = new THREE.CircleGeometry(r, 40, start, HALF);
  g.translate(0, 0, z);
  return g;
}

function halfTorus(r, tube, z, start, squash = 1) {
  const g = new THREE.TorusGeometry(r, tube, 12, 48, HALF);
  g.rotateZ(start);
  g.scale(1, 1, squash);
  g.translate(0, 0, z);
  return g;
}

function buildCoin() {
  const s = new Sketch({ order: () => -100 });
  const L = Math.PI / 2; // start angle of the left half
  const R = -Math.PI / 2;

  // Plate: rim, body, back
  const rim = new THREE.TorusGeometry(1.16, 0.06, 14, 80);
  s.face(rim, '#ffffff');
  const body = new THREE.CylinderGeometry(1.15, 1.02, 0.14, 64);
  body.rotateX(Math.PI / 2);
  body.translate(0, 0, -0.05);
  s.face(body, '#ffffff');
  s.circle(0, 0, 1.03, { z: 0.035, w: 0.016, n: 64, max: 1 });

  /* Pizza half */
  s.face(halfTorus(0.88, 0.115, 0.07, L, 0.85), '#e2a052');
  s.face(halfDisc(0.84, 0.075, L), '#d9432f');
  s.face(halfDisc(0.79, 0.085, L), '#ffd257');
  // Melted edge
  const melt = [];
  for (let i = 0; i <= 26; i++) {
    const a = L + (i / 26) * HALF;
    const r = 0.79 + Math.sin(i * 1.9) * 0.022;
    melt.push([Math.cos(a) * r, Math.sin(a) * r, 0.092]);
  }
  s.curve(melt, { w: 0.012 });
  // Toasted crust flecks
  for (let i = 0; i < 12; i++) {
    const a = L + 0.2 + rnd() * (HALF - 0.4);
    const d = new THREE.CircleGeometry(0.02 + rnd() * 0.018, 10);
    d.translate(Math.cos(a) * 0.89, Math.sin(a) * 0.89, 0.171);
    s.face(d, '#b9702c');
  }
  for (const a of [L + HALF * 0.25, L + HALF * 0.5, L + HALF * 0.75]) {
    s.line([[Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.094], [Math.cos(a) * 0.97, Math.sin(a) * 0.97, 0.175]], { w: 0.018, taper: 0.5 });
  }
  const tomato = (x, y, r) => {
    const g = new THREE.CylinderGeometry(r, r, 0.04, 22);
    g.rotateX(Math.PI / 2);
    g.translate(x, y, 0.105);
    s.face(g, '#ef4a3a');
    s.circle(x, y, r, { z: 0.128, w: 0.012 });
    s.circle(x, y, r * 0.62, { z: 0.128, w: 0.008 });
    for (let k = 0; k < 3; k++) s.circle(x + Math.cos(k * 2.1) * r * 0.35, y + Math.sin(k * 2.1) * r * 0.35, r * 0.09, { z: 0.128, w: 0.007, n: 8 });
  };
  const olive = (x, y, r = 0.055) => {
    const g = new THREE.TorusGeometry(r, r * 0.5, 8, 18);
    g.translate(x, y, 0.115);
    s.face(g, '#34343d');
  };
  const pepper = (x, y, turn, color) => {
    const g = new THREE.TorusGeometry(0.11, 0.024, 8, 16, 2.4);
    g.rotateZ(turn);
    g.translate(x, y, 0.112);
    s.face(g, color);
  };
  const basil = (x, y, turn) =>
    s.at(x, y, 0, 0, () => {
      const pts = [[0, -0.1], [0.06, -0.02], [0.045, 0.07], [0, 0.12], [-0.045, 0.07], [-0.06, -0.02]];
      s.shape(pts, '#5fae5b', 0.128);
      s.line([...pts, pts[0]].map((p) => [...p, 0.132]), { w: 0.01, max: 1, wobble: 0 });
      s.line([[0, -0.09, 0.132], [0, 0.09, 0.132]], { w: 0.007 });
    }, { rz: turn });
  tomato(-0.36, 0.5, 0.12);
  tomato(-0.58, -0.1, 0.115);
  tomato(-0.24, -0.56, 0.11);
  tomato(-0.2, 0.16, 0.085);
  olive(-0.6, 0.3);
  olive(-0.14, 0.64, 0.048);
  olive(-0.38, -0.3);
  olive(-0.13, -0.2, 0.045);
  olive(-0.5, -0.48, 0.045);
  pepper(-0.36, 0.14, 0.6, '#66b75e');
  pepper(-0.18, 0.4, 2.8, '#ffb52e');
  pepper(-0.22, -0.38, 4.2, '#66b75e');
  pepper(-0.62, 0.1, 1.2, '#ffb52e');
  basil(-0.44, 0.3, 0.7);
  basil(-0.34, -0.08, -1.1);
  basil(-0.4, -0.64, 2.2);

  /* Coffee half */
  s.face(halfTorus(0.9, 0.085, 0.11, R, 1.1), '#ffffff');
  s.face(halfDisc(0.86, 0.085, R), '#7b4526');
  s.face(halfDisc(0.79, 0.092, R), '#b87440');
  s.face(halfDisc(0.7, 0.098, R), '#cf9059');
  for (const r of [0.79, 0.7]) s.arc(0, 0, r, R, R + HALF, { z: 0.102, w: 0.01, n: 40 });
  // Latte heart
  const heart = (k, z, color) => {
    const pts = [];
    for (let i = 0; i <= 44; i++) {
      const t = (i / 44) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push([0.375 + hx * 0.0178 * k, 0.04 + hy * 0.024 * k]);
    }
    if (color) s.shape(pts.slice(0, -1), color, z);
    s.line(pts.map((p) => [...p, z + 0.003]), { w: 0.014, max: 1, wobble: 0, taper: 0 });
  };
  heart(1, 0.104, '#fff4e2');
  heart(0.68, 0.11, '#e9b988');
  heart(0.4, 0.116, '#fff4e2');
  for (const r of [0.825, 0.965]) s.arc(0, 0, r, R, R + HALF, { z: r > 0.9 ? 0.14 : 0.15, w: 0.012, n: 40 });

  // The split down the middle
  const wall = new THREE.BoxGeometry(0.05, 1.9, 0.12);
  wall.translate(0, 0, 0.1);
  s.solid(wall, { color: '#ffffff', w: 0.013 });

  /* Back of the plate */
  s.at(0, 0, -0.12, Math.PI, () => {
    const d = new THREE.CircleGeometry(1.0, 56);
    d.translate(0, 0, 0.005);
    s.face(d, '#ff2fb0');
    s.circle(0, 0, 1.0, { z: 0.01, w: 0.02, n: 64, max: 1 });
    s.circle(0, 0, 0.92, { z: 0.01, w: 0.01, n: 64, max: 1 });
    const { items } = layout([['LOLO', 0.44]], {});
    for (const it of items) {
      const g = letterGeometry(it.ch, it.k, 0.09);
      g.translate(it.x, -0.21, 0.01);
      s.face(g, (n) => (Math.abs(n.z) > 0.6 ? '#ffffff' : '#1b1b21'));
      s.edges(g, { w: 0.012, wobble: 0, max: 1 });
    }
  });
  return s.build({ hull: true });
}

export function createCoin(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.z = 5.4;
  const tilt = new THREE.Group();
  const coin = buildCoin();
  tilt.add(coin);
  scene.add(tilt);

  let size = 1;
  let dpr = 1;
  const resize = () => {
    size = canvas.clientWidth || 400;
    dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size, false);
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  const st = { ry: 0, vy: 0, rx: 0.1, drag: false, lx: 0, ly: 0, scroll: 0, idle: 0 };

  canvas.addEventListener('pointerdown', (e) => {
    st.drag = true;
    st.lx = e.clientX;
    st.ly = e.clientY;
    st.vy = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-held');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!st.drag) return;
    const dx = e.clientX - st.lx;
    const dy = e.clientY - st.ly;
    st.lx = e.clientX;
    st.ly = e.clientY;
    st.vy = dx * 0.011;
    st.ry += st.vy;
    st.rx = Math.max(-0.8, Math.min(0.8, st.rx + dy * 0.006));
    st.idle = 0;
  });
  const end = () => {
    st.drag = false;
    canvas.classList.remove('is-held');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  let raf = 0;
  let running = false;
  let last = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const t = now / 1000;
    if (!st.drag) {
      st.ry += st.vy;
      st.vy *= Math.exp(-dt * 2.2);
      st.rx += (0.1 - st.rx) * (1 - Math.exp(-dt * 2));
      st.idle += dt;
      // Once it slows, drift back to whichever side is nearest the front
      if (Math.abs(st.vy) < 0.012) {
        const home = Math.round(st.ry / (Math.PI * 2)) * Math.PI * 2;
        st.ry += (home - st.ry) * (1 - Math.exp(-dt * 1.6));
      }
    }
    if (!reduced) shared.uStep.value = Math.floor(t * 5);
    shared.uRes.value.set(size * dpr, size * dpr);
    shared.uMinPx.value = 0.95 * dpr;
    tilt.rotation.x = st.rx + (reduced ? 0 : Math.sin(t * 0.8) * 0.05);
    tilt.rotation.z = -0.08;
    coin.rotation.y = st.ry + st.scroll + (reduced ? 0 : Math.sin(t * 0.9) * 0.22);
    renderer.render(scene, camera);
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    spin(v = 0.32) {
      st.vy = v;
    },
    set scroll(v) {
      st.scroll = v;
    },
  };
}
