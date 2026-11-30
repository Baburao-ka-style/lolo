import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import glyphs from '../data/glyphs.json';

const cache = {};
const loader = new SVGLoader();

function shapesFor(ch) {
  if (!cache[ch]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${glyphs.g[ch].d}"/></svg>`;
    const paths = loader.parse(svg).paths;
    cache[ch] = paths.flatMap((p) => p.toShapes());
  }
  return cache[ch];
}

/** Lays out runs like [['THE', .4], ['LOLO', .7]] (cap height in metres), centred on x = 0. */
export function layout(runs, { gap = 0.2, track = 0.02 } = {}) {
  const items = [];
  let x = 0;
  runs.forEach(([text, size, dy = 0], r) => {
    const k = size / glyphs.cap;
    for (const ch of text) {
      const g = glyphs.g[ch];
      items.push({ ch, x, y: dy, k });
      x += g.a * k + track * size;
    }
    if (r < runs.length - 1) x += gap;
  });
  const w = x;
  items.forEach((i) => (i.x -= w / 2));
  return { items, width: w };
}

export function letterGeometry(ch, k, depth) {
  const g = new THREE.ExtrudeGeometry(shapesFor(ch), {
    depth: depth / k,
    bevelEnabled: false,
    curveSegments: 5,
  });
  // Font outlines are y-down once converted to SVG, so flip and fix winding
  g.scale(k, -k, k);
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 9) {
    for (let j = 0; j < 3; j++) {
      const t = p[i + 3 + j];
      p[i + 3 + j] = p[i + 6 + j];
      p[i + 6 + j] = t;
    }
  }
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  return g;
}
