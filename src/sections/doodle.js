/*
 * Colouring-book border, in the spirit of the café's printed menu.
 * Packs a sheet with circles, then fills each one with a small motif.
 */

function prng(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => n.toFixed(1);

const motifs = {
  spiral(r) {
    let d = '';
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;
      const a = t * 15;
      d += `${i ? 'L' : 'M'}${f(Math.cos(a) * r * t)} ${f(Math.sin(a) * r * t)}`;
    }
    return `<circle r="${f(r)}"/><path d="${d}" fill="none"/>`;
  },
  petals(r, rnd) {
    const n = 6 + Math.floor(rnd() * 4);
    let s = `<circle r="${f(r)}"/>`;
    for (let i = 0; i < n; i++) {
      s += `<path transform="rotate(${f((i * 360) / n)})" d="M0 ${f(-r * 0.2)}Q${f(r * 0.34)} ${f(-r * 0.6)} 0 ${f(-r * 0.94)}Q${f(-r * 0.34)} ${f(-r * 0.6)} 0 ${f(-r * 0.2)}"/>`;
    }
    return `${s}<circle r="${f(r * 0.18)}" class="k"/>`;
  },
  dots(r) {
    let s = `<circle r="${f(r)}"/><circle r="${f(r * 0.62)}"/><circle r="${f(r * 0.25)}"/>`;
    const n = Math.max(7, Math.round(r / 3.2));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      s += `<circle class="k" cx="${f(Math.cos(a) * r * 0.81)}" cy="${f(Math.sin(a) * r * 0.81)}" r="${f(r * 0.065)}"/>`;
    }
    return s;
  },
  scallop(r) {
    let s = '';
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      s += `<circle cx="${f(Math.cos(a) * r * 0.78)}" cy="${f(Math.sin(a) * r * 0.78)}" r="${f(r * 0.27)}"/>`;
    }
    return `${s}<circle r="${f(r * 0.72)}"/><circle r="${f(r * 0.5)}"/><circle r="${f(r * 0.28)}" class="k"/>`;
  },
  bean(r, rnd) {
    return `<g transform="rotate(${f(rnd() * 180)})"><ellipse rx="${f(r * 0.68)}" ry="${f(r)}"/><path fill="none" d="M0 ${f(-r)}C${f(r * 0.5)} ${f(-r * 0.4)} ${f(-r * 0.5)} ${f(r * 0.4)} 0 ${f(r)}"/><path fill="none" d="M${f(r * 0.36)} ${f(-r * 0.5)}Q${f(r * 0.5)} 0 ${f(r * 0.34)} ${f(r * 0.5)}"/></g>`;
  },
  slice(r, rnd) {
    return `<g transform="rotate(${f(rnd() * 360)})"><path d="M0 ${f(r)}L${f(-r * 0.78)} ${f(-r * 0.58)}Q0 ${f(-r * 1.15)} ${f(r * 0.78)} ${f(-r * 0.58)}Z"/><path fill="none" d="M${f(-r * 0.68)} ${f(-r * 0.36)}Q0 ${f(-r * 0.86)} ${f(r * 0.68)} ${f(-r * 0.36)}"/><circle cx="${f(-r * 0.16)}" cy="${f(-r * 0.18)}" r="${f(r * 0.15)}"/><circle cx="${f(r * 0.22)}" cy="${f(r * 0.1)}" r="${f(r * 0.13)}" class="k"/><circle cx="0" cy="${f(r * 0.5)}" r="${f(r * 0.1)}"/></g>`;
  },
  cup(r, rnd) {
    return `<g transform="rotate(${f((rnd() - 0.5) * 50)})"><circle r="${f(r)}"/><circle r="${f(r * 0.66)}"/><path d="M0 ${f(r * 0.4)}C${f(-r * 0.75)} ${f(-r * 0.1)} ${f(-r * 0.32)} ${f(-r * 0.62)} 0 ${f(-r * 0.2)}C${f(r * 0.32)} ${f(-r * 0.62)} ${f(r * 0.75)} ${f(-r * 0.1)} 0 ${f(r * 0.4)}Z"/></g>`;
  },
  leaf(r, rnd) {
    let s = `<g transform="rotate(${f(rnd() * 360)})"><path d="M0 ${f(r)}Q${f(-r * 0.95)} 0 0 ${f(-r)}Q${f(r * 0.95)} 0 0 ${f(r)}Z"/><path fill="none" d="M0 ${f(r)}V${f(-r * 0.7)}`;
    for (const y of [0.5, 0.1, -0.3]) s += `M0 ${f(r * y)}l${f(-r * 0.3)} ${f(-r * 0.26)}M0 ${f(r * y)}l${f(r * 0.3)} ${f(-r * 0.26)}`;
    return `${s}"/></g>`;
  },
};

export function doodleSheet({ w = 600, h = 840, seed = 11, min = 13, max = 58, tries = 2600, hole = null } = {}) {
  const rnd = prng(seed);
  const keys = Object.keys(motifs);
  const placed = [];
  for (let t = 0; t < tries; t++) {
    const target = max - (max - min) * Math.min(1, (t / tries) * 1.5);
    const x = rnd() * w;
    const y = rnd() * h;
    if (hole && x > hole[0] + target && x < hole[2] - target && y > hole[1] + target && y < hole[3] - target) continue;
    let r = target;
    for (const p of placed) {
      r = Math.min(r, Math.hypot(p.x - x, p.y - y) - p.r - 1.5);
      if (r < min) break;
    }
    if (r >= min) placed.push({ x, y, r });
  }
  const body = placed
    .map((p, i) => `<g transform="translate(${f(p.x)} ${f(p.y)})">${motifs[keys[(i + Math.floor(rnd() * 3)) % keys.length]](p.r, rnd)}</g>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><style>*{vector-effect:none}.k{fill:#16161b}</style><g fill="#fff" stroke="#16161b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
}

export const asUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
