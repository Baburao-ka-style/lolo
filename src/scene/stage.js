import * as THREE from 'three';
import { shared } from './ink.js';
import { buildCafe } from './cafe.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/*
 * Camera shots. Each has a scroll position, where the camera stands and what
 * it looks at. `tall` overrides a shot on portrait screens.
 */
const SHOTS = [
  { p: 0.0, pos: V(-2.0, 1.95, 12.9), at: V(-1.75, 2.5, 0), tall: { pos: V(0.35, 1.9, 16.2), at: V(0.35, 2.6, 0) } },
  { p: 0.16, pos: V(-0.3, 1.8, 6.2), at: V(-0.2, 2.2, -2), tall: { pos: V(0, 1.8, 7), at: V(0, 2.2, -2) } },
  { p: 0.3, pos: V(-0.55, 1.72, 0.9), at: V(-0.7, 1.75, -6) },
  { p: 0.43, pos: V(0.2, 1.7, -1.5), at: V(-1.1, 1.75, -7), tall: { pos: V(-0.2, 1.7, -0.9), at: V(-0.9, 1.75, -7) } },
  { p: 0.57, pos: V(-0.05, 1.82, -3.2), at: V(-3.2, 1.98, -3.5), tall: { pos: V(0.75, 1.75, -3.6), at: V(-3.2, 2.05, -3.75) } },
  { p: 0.66, pos: V(-0.35, 1.86, -3.45), at: V(-3.2, 1.98, -3.5), tall: { pos: V(0.75, 1.75, -3.8), at: V(-3.2, 2.05, -3.8) } },
  { p: 0.79, pos: V(0.0, 1.55, -5.5), at: V(-2.0, 1.2, -7.6), tall: { pos: V(0.4, 1.6, -5.2), at: V(-1.9, 1.25, -7.6) } },
  { p: 0.93, pos: V(-0.34, 1.36, -7.0), at: V(-2.2, 1.07, -6.98), tall: { pos: V(0.12, 1.44, -7.2), at: V(-2.25, 0.96, -7.4) } },
  { p: 1.0, pos: V(-0.44, 1.34, -7.06), at: V(-2.2, 1.07, -7.0), tall: { pos: V(0.02, 1.42, -7.28), at: V(-2.25, 0.96, -7.4) } },
];

// Food on the noughts-and-crosses table: file, aspect, height, x, z, tilt
const FOOD = [
  ['shake', 538 / 914, 0.52, -2.24, -7.62, 0.05],
  ['icetea', 654 / 1263, 0.52, -2.27, -7.06, -0.06],
  ['latte', 409 / 1303, 0.74, -2.31, -7.35, -0.02],
  ['cappuccino', 1222 / 871, 0.27, -1.88, -7.12, 0.04],
  ['pizza', 1245 / 540, 0.27, -1.84, -7.56, -0.03],
];

export function createStage(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(shared.uPaper.value, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.07, 60);

  const cafe = buildCafe();
  scene.add(cafe.root);

  const loader = new THREE.TextureLoader();
  const stickers = FOOD.map(([name, ratio, h, x, z, tilt], i) => {
    const tex = loader.load(`/img/food/${name}-sticker.webp`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(h * ratio, h);
    geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide })
    );
    mesh.position.set(x, 0.772, z);
    mesh.renderOrder = 5 + i;
    mesh.userData = { tilt, i };
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });

  let tall = false;
  let shots = [];
  let width = 1;
  let height = 1;
  let minPx = 1;
  const drawSize = new THREE.Vector2(1, 1);

  const posAt = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  // Hermite interpolation, so the move never stops dead between shots
  function sample(p, key, out) {
    let i = 0;
    while (i < shots.length - 2 && p > shots[i + 1].p) i++;
    const a = shots[i];
    const b = shots[i + 1];
    const prev = shots[Math.max(0, i - 1)];
    const next = shots[Math.min(shots.length - 1, i + 2)];
    const span = b.p - a.p;
    const t = clamp((p - a.p) / span);
    const t2 = t * t;
    const t3 = t2 * t;
    for (const ax of ['x', 'y', 'z']) {
      const m0 = i === 0 ? 0 : ((b[key][ax] - prev[key][ax]) / (b.p - prev.p)) * span;
      const m1 = i + 2 >= shots.length ? 0 : ((next[key][ax] - a[key][ax]) / (next.p - a.p)) * span;
      out[ax] =
        (2 * t3 - 3 * t2 + 1) * a[key][ax] +
        (t3 - 2 * t2 + t) * m0 +
        (-2 * t3 + 3 * t2) * b[key][ax] +
        (t3 - t2) * m1;
    }
    return out;
  }

  function resize() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    tall = width / height < 0.85;
    shots = SHOTS.map((s) => ({
      p: s.p,
      pos: (tall && s.tall?.pos) || s.pos,
      at: (tall && s.tall?.at) || s.at,
    }));
    camera.aspect = width / height;
    camera.fov = tall ? 56 : width / height < 1.3 ? 50 : 42;
    camera.updateProjectionMatrix();
    drawSize.set(width * dpr, height * dpr);
    minPx = 0.95 * dpr;
    cafe.lights.mat.uniforms.uS.value = height * dpr;
  }

  const state = { target: 0, p: 0, mx: 0, my: 0, tx: 0, ty: 0, intro: reduced ? 1 : 0, running: false };
  let last = 0;
  let raf = 0;

  function render(t, dt) {
    const k = 1 - Math.exp(-dt * 7);
    state.p += (state.target - state.p) * (reduced ? 1 : k);
    state.mx += (state.tx - state.mx) * k * 0.6;
    state.my += (state.ty - state.my) * k * 0.6;
    if (state.intro < 1) state.intro = clamp(state.intro + dt / 2.4);
    const p = state.p;

    if (!reduced) shared.uStep.value = Math.floor(t * 5);
    cafe.lights.mat.uniforms.uT.value = reduced ? 0 : t;

    sample(p, 'pos', posAt);
    sample(p, 'at', lookAt);

    // The ink front runs ahead of the camera, so the room draws itself
    const intro = 1 - Math.pow(1 - state.intro, 2);
    const ahead = 3.2 + smooth(0.1, 0.36, p) * 5.2 + smooth(0.36, 0.5, p) * 8;
    shared.uFront.value = -0.4 + intro * ahead + Math.max(0, -posAt.z) * 0.4;
    cafe.glowMat.opacity = smooth(0.2, 0.45, p) * (0.66 + (reduced ? 0 : Math.sin(t * 1.3) * 0.04));

    // Curtains swing open
    const open = smooth(0.03, 0.24, p);
    const sway = reduced ? 0 : Math.sin(t * 0.9) * 0.008;
    const wide = 1.72 - open * 0.78;
    cafe.curtains.left.scale.x = wide + sway;
    cafe.curtains.right.scale.x = wide - sway;

    const near = smooth(0, 0.25, p);
    const look = (tall ? 0.15 : 0.5) * (1 - near) + 0.08 * near;
    camera.position.copy(posAt);
    camera.position.x += state.mx * look;
    camera.position.y -= state.my * look * 0.35;
    camera.lookAt(lookAt);
    if (!reduced) {
      // A hint of footsteps while walking in
      const walk = smooth(0.12, 0.3, p) * (1 - smooth(0.5, 0.6, p));
      camera.position.y += Math.sin(p * 120) * 0.012 * walk;
    }

    // Food pops up one by one
    stickers.forEach((m) => {
      const { i, tilt } = m.userData;
      const q = clamp((p - (0.765 + i * 0.026)) / 0.05);
      m.visible = q > 0.001;
      if (!m.visible) return;
      const c1 = 1.9;
      const e = 1 + (c1 + 1) * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2);
      m.scale.setScalar(Math.max(0.001, e) * (tall ? 0.92 : 1));
      const face = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
      m.rotation.set(0, face + (1 - q) * 1.2, tilt + (reduced ? 0 : Math.sin(t * 1.6 + i * 1.7) * 0.022), 'YXZ');
    });

    shared.uRes.value.copy(drawSize);
    shared.uMinPx.value = minPx;
    renderer.render(scene, camera);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    render(now / 1000, dt);
  }

  function start() {
    if (state.running) return;
    state.running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    state.running = false;
    cancelAnimationFrame(raf);
  }

  resize();
  addEventListener('resize', resize);
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      state.tx = (e.clientX / innerWidth) * 2 - 1;
      state.ty = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  return {
    start,
    stop,
    resize,
    state,
    renderer,
    set progress(v) {
      state.target = v;
    },
    /** Jump without easing: used when the page loads part-way down. */
    jump(v) {
      state.target = state.p = v;
      state.intro = 1;
      render(performance.now() / 1000, 0.016);
    },
  };
}
