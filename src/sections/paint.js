import { dishes } from '../data/site.js';

/*
 * "Colour it in". Each dish has two pictures: an ink version, where only the
 * food is in colour, and the full photo. A brush mask decides which one shows.
 */

const GRID = 34;
const DONE = 0.7;

function makeStamp(r) {
  const c = document.createElement('canvas');
  c.width = c.height = r * 2;
  const x = c.getContext('2d');
  // Bristles: solid in the middle, ragged at the rim
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * r * 0.86;
    const s = (1 - d / r) * r * 0.3 + 1.5;
    x.globalAlpha = 0.5 + Math.random() * 0.5;
    x.beginPath();
    x.ellipse(r + Math.cos(a) * d, r + Math.sin(a) * d, s * 1.5, s * 0.8, a, 0, 7);
    x.fill();
  }
  return c;
}

const load = (src) =>
  new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

export function initPaint(root, { reduced }) {
  const frame = root.querySelector('[data-frame]');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const picks = root.querySelector('[data-picks]');
  const el = (k) => root.querySelector(`[data-${k}]`);
  const name = el('name');
  const price = el('price');
  const text = el('text');
  const pct = el('pct');
  const hint = el('hint');

  const mask = document.createElement('canvas');
  const mx = mask.getContext('2d');
  const tmp = document.createElement('canvas');
  const tx = tmp.getContext('2d');

  let cur = null;
  let ink = null;
  let full = null;
  let stamp = null;
  let radius = 80;
  let cells = new Uint8Array(0);
  let cols = 1;
  let rows = 1;
  let covered = 0;
  let dirty = false;
  let lastPt = null;
  let flooding = false;
  let touched = false;
  let token = 0;
  const cache = {};

  const draw = () => {
    dirty = false;
    if (!ink) return;
    const { width: w, height: h } = canvas;
    ctx.drawImage(ink, 0, 0, w, h);
    tx.globalCompositeOperation = 'source-over';
    tx.clearRect(0, 0, w, h);
    tx.drawImage(mask, 0, 0);
    tx.globalCompositeOperation = 'source-in';
    tx.drawImage(full, 0, 0, w, h);
    ctx.drawImage(tmp, 0, 0);
  };
  const queue = () => {
    if (dirty) return;
    dirty = true;
    requestAnimationFrame(draw);
  };

  const report = () => {
    const f = Math.min(1, covered / cells.length / (flooding ? 1 : DONE / 0.99));
    const shown = flooding ? f : Math.min(0.99, f);
    pct.textContent = `${Math.round(shown * 100)}%`;
    root.style.setProperty('--fill', shown.toFixed(3));
    if (!flooding && covered / cells.length > DONE) flood(lastPt || { x: canvas.width / 2, y: canvas.height / 2 });
  };

  const cover = (x, y, r) => {
    const cw = canvas.width / cols;
    const ch = canvas.height / rows;
    for (let j = Math.max(0, Math.floor((y - r) / ch)); j <= Math.min(rows - 1, Math.floor((y + r) / ch)); j++) {
      for (let i = Math.max(0, Math.floor((x - r) / cw)); i <= Math.min(cols - 1, Math.floor((x + r) / cw)); i++) {
        const dx = (i + 0.5) * cw - x;
        const dy = (j + 0.5) * ch - y;
        const k = j * cols + i;
        if (!cells[k] && dx * dx + dy * dy < r * r) {
          cells[k] = 1;
          covered++;
        }
      }
    }
  };

  const dab = (x, y) => {
    mx.save();
    mx.translate(x, y);
    mx.rotate(Math.random() * 6.3);
    mx.drawImage(stamp, -radius, -radius);
    mx.restore();
    cover(x, y, radius * 0.8);
  };

  const strokeTo = (p) => {
    if (!ink || flooding) return;
    if (!lastPt) lastPt = p;
    const d = Math.hypot(p.x - lastPt.x, p.y - lastPt.y);
    const n = Math.max(1, Math.ceil(d / (radius * 0.28)));
    for (let i = 1; i <= n; i++) {
      dab(lastPt.x + ((p.x - lastPt.x) * i) / n, lastPt.y + ((p.y - lastPt.y) * i) / n);
    }
    lastPt = p;
    queue();
    report();
  };

  const finish = () => {
    mx.fillRect(0, 0, mask.width, mask.height);
    covered = cells.length;
    flooding = true;
    queue();
    report();
    root.classList.add('is-done');
    hint.textContent = 'All coloured in.';
  };

  const flood = (from) => {
    if (!ink || flooding) return;
    flooding = true;
    if (reduced) return finish();
    const mine = token;
    const far = Math.hypot(canvas.width, canvas.height);
    const t0 = performance.now();
    const step = (now) => {
      if (mine !== token) return;
      const t = Math.min(1, (now - t0) / 1100);
      const r = far * t * t;
      mx.beginPath();
      for (let a = 0; a <= 40; a++) {
        const th = (a / 40) * Math.PI * 2;
        const rr = r * (1 + Math.sin(th * 7 + t * 5) * 0.05 + Math.sin(th * 3) * 0.05);
        mx.lineTo(from.x + Math.cos(th) * rr, from.y + Math.sin(th) * rr);
      }
      mx.fill();
      cover(from.x, from.y, r);
      queue();
      report();
      if (t < 1) requestAnimationFrame(step);
      else finish();
    };
    requestAnimationFrame(step);
  };

  const reset = () => {
    token++;
    flooding = false;
    lastPt = null;
    covered = 0;
    cells.fill(0);
    mx.clearRect(0, 0, mask.width, mask.height);
    root.classList.remove('is-done');
    hint.textContent = matchMedia('(hover: hover)').matches ? 'Move your cursor over the drawing.' : 'Swipe side to side on the drawing.';
    queue();
    report();
  };

  const fit = () => {
    if (!cur) return;
    const box = frame.getBoundingClientRect();
    const [w, h] = cur.size;
    // Stacked layout: the frame takes the picture's height. Side by side: it fits the frame.
    const room = matchMedia('(max-width: 900px)').matches ? Math.min(innerHeight * 0.62, 560) : box.height;
    const k = Math.min(box.width / w, room / h);
    canvas.style.width = `${Math.round(w * k)}px`;
    canvas.style.height = `${Math.round(h * k)}px`;
  };

  async function show(dish) {
    const mine = ++token;
    cur = dish;
    name.textContent = dish.name;
    price.textContent = dish.price;
    text.textContent = dish.text;
    root.style.setProperty('--wash', dish.wash);
    canvas.setAttribute('aria-label', `${dish.name}. Ink drawing you can colour in to reveal the photo.`);
    picks.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === dish.id)));
    cache[dish.id] ??= Promise.all([load(`/img/food/${dish.id}-ink.webp`), load(`/img/food/${dish.id}-full.webp`)]);
    let pair;
    try {
      pair = await cache[dish.id];
    } catch {
      delete cache[dish.id];
      hint.textContent = 'That picture didn’t load. Pick another dish.';
      return;
    }
    if (mine !== token) return;
    [ink, full] = pair;
    const [w, h] = dish.size;
    for (const c of [canvas, mask, tmp]) {
      c.width = w;
      c.height = h;
    }
    radius = Math.round(Math.min(w, h) * 0.1);
    stamp = makeStamp(radius);
    cols = GRID;
    rows = Math.round((GRID * h) / w);
    cells = new Uint8Array(cols * rows);
    fit();
    reset();
    if (!reduced) {
      canvas.animate(
        [
          { transform: 'rotate(-2.5deg) scale(.94)', opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1.2)' }
      );
    }
  }

  dishes.forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pick';
    b.dataset.id = d.id;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML =
      d.id === 'fondue'
        ? `<span class="pick__img pick__img--round"><img src="/img/food/fondue-full.webp" alt="" loading="lazy"></span>`
        : `<span class="pick__img"><img src="/img/food/${d.id}-sticker.webp" alt="" loading="lazy"></span>`;
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = d.name;
    b.append(label);
    b.addEventListener('click', () => {
      touched = true;
      show(d);
    });
    picks.append(b);
  });

  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
  };
  canvas.addEventListener('pointerenter', (e) => {
    lastPt = point(e);
  });
  canvas.addEventListener('pointerdown', (e) => {
    touched = true;
    lastPt = point(e);
    strokeTo(lastPt);
  });
  canvas.addEventListener('pointermove', (e) => {
    touched = true;
    const list = e.getCoalescedEvents?.() ?? [];
    if (list.length) list.forEach((q) => strokeTo(point(q)));
    else strokeTo(point(e));
  });
  for (const ev of ['pointerleave', 'pointerup', 'pointercancel']) {
    canvas.addEventListener(ev, () => {
      if (!flooding) lastPt = null;
    });
  }

  el('all').addEventListener('click', () => flood({ x: canvas.width / 2, y: canvas.height / 2 }));
  el('reset').addEventListener('click', reset);
  addEventListener('resize', fit);
  show(dishes[0]);

  /** One scripted brush stroke, so people see what the canvas does. */
  return {
    async demo() {
      if (reduced || touched) return;
      await cache[cur.id];
      const mine = token;
      const t0 = performance.now();
      const step = (now) => {
        if (touched || mine !== token) return;
        const t = Math.min(1, (now - t0) / 1500);
        const e = 1 - Math.pow(1 - t, 2);
        strokeTo({
          x: canvas.width * (0.08 + e * 0.84),
          y: canvas.height * (0.2 + Math.sin(e * 11) * 0.09),
        });
        if (t < 1) requestAnimationFrame(step);
        else lastPt = null;
      };
      requestAnimationFrame(step);
    },
  };
}
