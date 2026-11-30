import { menuPages } from '../data/site.js';
import { doodleSheet, asUrl } from './doodle.js';

/*
 * The spiral-bound menu. Wide screens get a two-page spread that turns like a
 * book. Narrow screens get a notepad that flips up over its rings.
 */

const ribbon = (title) => `
  <h4 class="ribbon">
    <svg class="ribbon__art" viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true">
      <path d="M4 12 H296 L276 33 L296 55 H4 L24 33 Z" fill="#fff" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>
    <span>${title}</span>
  </h4>`;

const pageHTML = (p) => `
  <div class="sheet">
    <div class="sheet__paper">
      ${p.groups
        .map(
          (g) => `${ribbon(g.title)}
        <ul class="items">${g.items
          .map(([n, r]) => `<li><span class="items__n">${n}</span><span class="items__d" aria-hidden="true"></span><span class="items__p">₹${r}</span></li>`)
          .join('')}</ul>`
        )
        .join('')}
    </div>
  </div>`;

const coverHTML = `
  <div class="sheet sheet--cover">
    <div class="sheet__label">
      <svg class="mark" aria-hidden="true"><use href="#mark"/></svg>
      <p>The<br>Lolo<br>Cafe</p>
      <span>Menu</span>
    </div>
  </div>`;

const backHTML = `
  <div class="sheet sheet--cover">
    <div class="sheet__label sheet__label--back">
      <svg class="mark" aria-hidden="true"><use href="#mark"/></svg>
      <span>That’s the lot. Hungry?</span>
    </div>
  </div>`;

export function initBook(root, { reduced }) {
  const book = root.querySelector('[data-book]');
  const tabs = root.querySelector('[data-tabs]');
  const prev = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');
  const mq = matchMedia('(max-width: 820px)');

  root.style.setProperty('--doodle', asUrl(doodleSheet({ seed: 23, hole: [80, 80, 520, 760] })));
  root.style.setProperty('--doodle-full', asUrl(doodleSheet({ seed: 5, max: 70 })));

  // Sides in reading order: cover, pages, back
  const sides = [coverHTML, ...menuPages.map(pageHTML), backHTML];
  let single = mq.matches;
  let pos = 0; // leaves turned
  let leaves = [];
  const opened = { done: false };

  const pageNow = () => (single ? pos : pos === 0 ? 0 : pos * 2 - 1); // left-hand side index
  const maxPos = () => (single ? sides.length - 1 : leaves.length);

  function layout() {
    book.innerHTML = '';
    leaves = [];
    book.classList.toggle('book--single', single);
    const count = single ? sides.length : sides.length / 2;
    for (let i = 0; i < count; i++) {
      const leaf = document.createElement('div');
      leaf.className = 'leaf';
      const front = single ? sides[i] : sides[i * 2];
      const back = single ? '<div class="sheet sheet--blank"></div>' : sides[i * 2 + 1];
      leaf.innerHTML = `<div class="leaf__side leaf__side--front">${front}</div><div class="leaf__side leaf__side--back">${back}</div>`;
      book.append(leaf);
      leaves.push(leaf);
    }
    const rings = document.createElement('div');
    rings.className = 'rings';
    rings.setAttribute('aria-hidden', 'true');
    rings.innerHTML = '<i></i>'.repeat(single ? 11 : 15);
    book.append(rings);
  }

  function update(animate = true) {
    book.classList.toggle('book--still', !animate || reduced);
    book.dataset.state = pos === 0 ? 'closed' : !single && pos === leaves.length ? 'ended' : 'open';
    leaves.forEach((leaf, i) => {
      const turned = i < pos;
      leaf.classList.toggle('is-turned', turned);
      // Highest leaf on each pile is the one nearest the fold
      const z = turned ? i + 1 : leaves.length - i;
      leaf.style.zIndex = z;
      leaf.style.setProperty('--z', z);
      const [front, back] = leaf.children;
      front.inert = single ? i !== pos : i !== pos;
      back.inert = single ? true : i !== pos - 1;
    });
    const left = pageNow();
    tabs.querySelectorAll('button').forEach((b, i) => {
      const side = i + 1;
      const on = single ? side === left : pos > 0 && (side === left || side === left + 1);
      b.setAttribute('aria-pressed', String(on));
    });
    prev.disabled = pos === 0;
    next.disabled = pos === maxPos();
  }

  function go(to, animate = true) {
    const target = Math.max(0, Math.min(maxPos(), to));
    if (target === pos && animate) return;
    opened.done = true;
    pos = target;
    update(animate);
  }

  menuPages.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.tab;
    b.addEventListener('click', () => {
      const side = i + 1;
      go(single ? side : Math.ceil(side / 2));
    });
    tabs.append(b);
  });

  prev.addEventListener('click', () => go(pos - 1));
  next.addEventListener('click', () => go(pos + 1));

  // Click a page to turn it, or swipe
  let downX = null;
  book.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
  });
  book.addEventListener('pointerup', (e) => {
    if (downX === null) return;
    const dx = e.clientX - downX;
    downX = null;
    if (Math.abs(dx) > 40) return go(pos + (dx < 0 ? 1 : -1));
    if (Math.abs(dx) > 6 || String(getSelection())) return;
    if (pos === 0) return go(1);
    if (single) return;
    const r = book.getBoundingClientRect();
    go(pos + (e.clientX > r.left + r.width / 2 ? 1 : -1));
  });
  book.addEventListener('pointercancel', () => {
    downX = null;
  });

  mq.addEventListener('change', () => {
    const side = Math.max(1, pageNow());
    single = mq.matches;
    layout();
    pos = Math.min(maxPos(), single ? side : Math.ceil(side / 2));
    update(false);
  });

  layout();
  update(false);

  return {
    open() {
      if (!opened.done) go(1);
    },
  };
}
