import * as THREE from 'three';

/**
 * Ink engine.
 *
 * Everything in the 3D café is built from two things, the same way the real
 * room is: white surfaces, and brush strokes painted on top of them.
 *
 *  - Sketch.face()  → paper-white (or washed) surface
 *  - Sketch.line()  → a hand-wobbled, tapering stroke
 *  - Sketch.solid() → both at once (surface + its hard edges inked)
 *
 * All strokes in a Sketch are merged into one instanced draw call. A stroke
 * only becomes visible once the "ink front" (uFront) has travelled past it,
 * which is what makes the room sketch itself as you scroll.
 */

export const shared = {
  uStep: { value: 0 },
  uBoil: { value: 0.0045 },
  uFront: { value: 4 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uMinPx: { value: 1.1 },
  uPaper: { value: new THREE.Color('#fbfbfa') },
  uInk: { value: new THREE.Color('#16161b') },
  uFog: { value: new THREE.Vector2(18, 42) },
};

let seed = 7;
export function rnd() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

const lineVert = /* glsl */ `
attribute vec3 aA;
attribute vec3 aB;
attribute vec2 aW;
attribute float aD;
uniform float uStep, uBoil, uMinPx;
uniform vec2 uRes;
varying float vSide, vHalf, vD, vDepth, vFade;

vec3 hash3(vec3 p){
  p = floor(p * 60.0 + 0.5);
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p + uStep * 17.13) * 43758.5453) - 0.5;
}

void main(){
  vec3 A = aA + hash3(aA) * uBoil;
  vec3 B = aB + hash3(aB) * uBoil;
  vec4 va = modelViewMatrix * vec4(A, 1.0);
  vec4 vb = modelViewMatrix * vec4(B, 1.0);
  // Pull strokes a hair towards the camera so they sit on top of surfaces
  va.xyz *= 0.9955;
  vb.xyz *= 0.9955;

  float near = -0.07;
  vD = aD;
  if (va.z > near && vb.z > near) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (va.z > near) va = mix(va, vb, (near - va.z) / (vb.z - va.z));
  else if (vb.z > near) vb = mix(vb, va, (near - vb.z) / (va.z - vb.z));

  vec4 ca = projectionMatrix * va;
  vec4 cb = projectionMatrix * vb;
  vec2 sa = ca.xy / ca.w * uRes * 0.5;
  vec2 sb = cb.xy / cb.w * uRes * 0.5;
  vec2 dir = sb - sa;
  float len = length(dir);
  dir = len > 1e-4 ? dir / len : vec2(1.0, 0.0);
  vec2 n = vec2(-dir.y, dir.x);

  vec4 c = mix(ca, cb, position.y);
  float w = mix(aW.x, aW.y, position.y);
  float px = w * projectionMatrix[1][1] * uRes.y * 0.5 / c.w;
  vFade = clamp(px / uMinPx, 0.0, 1.0);
  px = max(px, uMinPx);
  float halfW = px * 0.5 + 0.75;
  vHalf = halfW;
  vSide = position.x * halfW;
  vDepth = c.w;
  vec2 off = n * position.x * halfW + dir * (position.y * 2.0 - 1.0) * px * 0.32;
  c.xy += off / (uRes * 0.5) * c.w;
  gl_Position = c;
}`;

const lineFrag = /* glsl */ `
precision highp float;
uniform vec3 uInk, uPaper;
uniform float uFront;
uniform vec2 uFog;
varying float vSide, vHalf, vD, vDepth, vFade;
void main(){
  if (vD > uFront) discard;
  float a = 1.0 - smoothstep(vHalf - 1.4, vHalf, abs(vSide));
  float fog = smoothstep(uFog.x, uFog.y, vDepth);
  vec3 col = mix(uInk, uPaper, fog * 0.82);
  a *= mix(0.35, 1.0, vFade);
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

const faceVert = /* glsl */ `
attribute vec3 aColor;
attribute float aO;
varying vec3 vN, vC;
varying float vDepth, vO;
void main(){
  vN = normalize(mat3(modelMatrix) * normal);
  vC = aColor;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vO = aO;
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const faceFrag = /* glsl */ `
precision highp float;
uniform vec3 uPaper;
uniform float uFront;
uniform vec2 uFog;
varying vec3 vN, vC;
varying float vDepth, vO;
void main(){
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  // Flat, graphic shading: lit from above and a little from the street
  float shade = 0.945 + 0.055 * n.y + 0.018 * n.z - 0.012 * abs(n.x);
  float shown = 1.0 - smoothstep(uFront - 2.2, uFront - 0.2, vO);
  vec3 col = mix(uPaper, vC * shade, shown);
  float fog = smoothstep(uFog.x, uFog.y, vDepth);
  col = mix(col, uPaper, fog * 0.75);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const lineMaterial = new THREE.ShaderMaterial({
  vertexShader: lineVert,
  fragmentShader: lineFrag,
  uniforms: shared,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
});

const faceMaterial = new THREE.ShaderMaterial({
  vertexShader: faceVert,
  fragmentShader: faceFrag,
  uniforms: shared,
  side: THREE.DoubleSide,
});

// Inverted hull: a black skin just behind a form, for bold sticker-like outlines
const hullMaterial = new THREE.ShaderMaterial({
  vertexShader: /* glsl */ `
    uniform float uHull;
    void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * uHull, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk;
    void main(){ gl_FragColor = vec4(uInk, 1.0);
      #include <colorspace_fragment>
    }`,
  uniforms: { uInk: shared.uInk, uHull: { value: 0.016 } },
  side: THREE.BackSide,
});

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Color();

export class Sketch {
  constructor({ order } = {}) {
    this.m = new THREE.Matrix4();
    this.stack = [];
    this.A = [];
    this.B = [];
    this.W = [];
    this.D = [];
    this.fp = [];
    this.fn = [];
    this.fc = [];
    this.fo = [];
    this.order = order || ((p) => -p.z);
  }

  /** Run fn inside a translated / rotated / scaled local space. */
  at(x, y, z, ry, fn, { rx = 0, rz = 0, s = 1 } = {}) {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)
    );
    this.stack.push(this.m.clone());
    this.m.multiply(local);
    fn(this);
    this.m = this.stack.pop();
    return this;
  }

  /** points: array of [x, y, z?] */
  line(points, { w = 0.012, wobble = 0.005, closed = false, max = 0.2, taper = 0.45, delay = null } = {}) {
    const pts = points.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0).applyMatrix4(this.m));
    if (closed) pts.push(pts[0].clone());
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = a.distanceTo(b);
      const n = Math.max(1, Math.ceil(len / max));
      for (let k = 0; k < n; k++) {
        const p = a.clone().lerp(b, k / n);
        if (k > 0 && wobble) {
          p.x += (rnd() - 0.5) * wobble;
          p.y += (rnd() - 0.5) * wobble;
          p.z += (rnd() - 0.5) * wobble;
        }
        out.push(p);
      }
    }
    out.push(pts[pts.length - 1]);
    const N = out.length - 1;
    let total = 0;
    for (let i = 0; i < N; i++) total += out[i].distanceTo(out[i + 1]);
    const start = delay === null ? rnd() * 0.9 : delay;
    const base = this.order(out[0]) + start;
    const phase = rnd() * 6.28;
    let acc = 0;
    const width = (t) => {
      const ends = closed ? 1 : 1 - taper + taper * Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 2.2);
      return w * ends * (0.9 + 0.16 * Math.sin(phase + t * total * 5));
    };
    for (let i = 0; i < N; i++) {
      const a = out[i];
      const b = out[i + 1];
      const l = a.distanceTo(b);
      this.A.push(a.x, a.y, a.z);
      this.B.push(b.x, b.y, b.z);
      this.W.push(width(acc / total), width((acc + l) / total));
      const along = base + Math.min(1.4, acc * 0.55);
      this.D.push(Math.max(along, this.order(a)));
      acc += l;
    }
    return this;
  }

  arc(cx, cy, r, a0, a1, opt = {}) {
    const ry = opt.ry ?? r;
    const n = opt.n ?? Math.max(8, Math.ceil(Math.abs(a1 - a0) * 8));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry, opt.z || 0]);
    }
    return this.line(pts, { max: 1, wobble: 0, ...opt });
  }

  circle(cx, cy, r, opt = {}) {
    return this.arc(cx, cy, r, 0, Math.PI * 2, { taper: 0, ...opt });
  }

  /** Smooth curve through points. */
  curve(points, opt = {}) {
    const c = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)),
      !!opt.loop,
      'centripetal'
    );
    const n = opt.n ?? points.length * 5;
    return this.line(
      c.getPoints(n).map((p) => [p.x, p.y, p.z]),
      { max: 1, wobble: 0, ...opt }
    );
  }

  face(geometry, color = '#ffffff') {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!g.attributes.normal) g.computeVertexNormals();
    const nm = new THREE.Matrix3().getNormalMatrix(this.m);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const isFn = typeof color === 'function';
    if (!isFn) tmpC.set(color);
    for (let i = 0; i < pos.count; i++) {
      tmpB.fromBufferAttribute(nor, i);
      if (isFn) tmpC.set(color(tmpB));
      tmpA.fromBufferAttribute(pos, i).applyMatrix4(this.m);
      this.fo.push(this.order(tmpA));
      tmpB.applyMatrix3(nm).normalize();
      this.fp.push(tmpA.x, tmpA.y, tmpA.z);
      this.fn.push(tmpB.x, tmpB.y, tmpB.z);
      this.fc.push(tmpC.r, tmpC.g, tmpC.b);
    }
    return this;
  }

  edges(geometry, { angle = 28, ...opt } = {}) {
    const e = new THREE.EdgesGeometry(geometry, angle);
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      this.line(
        [
          [p.getX(i), p.getY(i), p.getZ(i)],
          [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)],
        ],
        { taper: 0, delay: 0.2, ...opt }
      );
    }
    return this;
  }

  solid(geometry, { color = '#ffffff', ...opt } = {}) {
    this.face(geometry, color);
    this.edges(geometry, opt);
    return this;
  }

  /** Box given by its min corner and size. */
  box(x, y, z, w, h, d, opt = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x + w / 2, y + h / 2, z + d / 2);
    return this.solid(g, opt);
  }

  quad(x, y, w, h, color, z = 0) {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(x + w / 2, y + h / 2, z);
    return this.face(g, color);
  }

  shape(points, color = '#ffffff', z = 0) {
    const s = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ShapeGeometry(s);
    g.translate(0, 0, z);
    return this.face(g, color);
  }

  /** Strokes traced from the real murals. `flip` mirrors horizontally. */
  trace(data, x, y, width, { w = 0.009, z = 0, flip = false, delay = 0.3, spread = 1.6 } = {}) {
    const k = width / data.w;
    data.lines.forEach((l, i) => {
      this.line(
        l.map(([px, py]) => [x + (flip ? data.w - px : px) * k, y - py * k, z]),
        { w, wobble: 0, max: 1, taper: 0.35, delay: delay + (i / data.lines.length) * spread }
      );
    });
    return this;
  }

  build({ hull = false } = {}) {
    const group = new THREE.Group();
    if (this.fp.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.fp, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.fn, 3));
      g.setAttribute('aColor', new THREE.Float32BufferAttribute(this.fc, 3));
      g.setAttribute('aO', new THREE.Float32BufferAttribute(this.fo, 1));
      const mesh = new THREE.Mesh(g, faceMaterial);
      mesh.frustumCulled = false;
      group.add(mesh);
      if (hull) {
        const skin = new THREE.Mesh(g, hullMaterial);
        skin.frustumCulled = false;
        group.add(skin);
      }
    }
    if (this.A.length) {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(this.A), 3));
      g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(this.B), 3));
      g.setAttribute('aW', new THREE.InstancedBufferAttribute(new Float32Array(this.W), 2));
      g.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(this.D), 1));
      g.instanceCount = this.D.length;
      const mesh = new THREE.Mesh(g, lineMaterial);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      group.add(mesh);
      group.userData.strokes = this.D.length;
    }
    this.A = this.B = this.W = this.D = this.fp = this.fn = this.fc = this.fo = null;
    return group;
  }
}
