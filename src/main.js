import '@fontsource/caprasimo/latin-400.css';
import '@fontsource-variable/shantell-sans/full.css';
import '@fontsource/kalam/devanagari-700.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { cafe, topics, rooms } from './data/site.js';
import { initPaint } from './sections/paint.js';
import { initBook } from './sections/book.js';
import { initGame } from './sections/game.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hover = matchMedia('(hover: hover)').matches;

document.documentElement.classList.add('js');

/* ---------- smooth scroll ---------- */

let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.11, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/** Run start/stop as an element enters and leaves the screen. */
function whileVisible(el, start, stop, margin = '120px') {
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: margin }).observe(el);
}

/** Run once, the first time an element is properly on screen. */
function onceSeen(el, fn, threshold = 0.45) {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fn();
    },
    { threshold }
  );
  io.observe(el);
}

/* ---------- 1. the walk ---------- */

const walk = $('#walk');
const caps = $$('.cap', walk).map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to }));

function setCaps(p) {
  for (const { el, from, to } of caps) {
    const on = p >= from && p < to;
    if (on !== el.classList.contains('is-on')) el.classList.toggle('is-on', on);
    el.inert = !on;
  }
}

async function initWalk() {
  const canvas = $('.walk__canvas');
  setCaps(0);
  let stage;
  try {
    // Draw the Devanagari pier lettering with the right font
    await Promise.race([document.fonts.load('700 40px Kalam', 'दि'), new Promise((r) => setTimeout(r, 1200))]);
    const { createStage } = await import('./scene/stage.js');
    stage = createStage(canvas, { reduced });
  } catch (err) {
    console.warn('3D café unavailable, showing the photo instead.', err);
    walk.classList.add('is-still');
    $('[data-enter]').href = '#colour';
    ScrollTrigger.refresh();
    return;
  }
  walk.classList.add('is-ready');

  const st = ScrollTrigger.create({
    trigger: walk,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (s) => {
      stage.progress = s.progress;
      setCaps(s.progress);
    },
  });
  if (st.progress > 0.01) {
    stage.jump(st.progress);
    setCaps(st.progress);
  }
  whileVisible(walk, stage.start, stage.stop);

  $('[data-enter]').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const y = walk.offsetTop + (walk.offsetHeight - innerHeight) * 0.45;
    if (lenis) lenis.scrollTo(y, { duration: 5, easing: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) });
    else scrollTo(0, y);
  });

  if (import.meta.env.DEV) window.__stage = stage;
}
initWalk();

/* ---------- 2. colour it in ---------- */

const paintEl = $('[data-paint]');
const paint = initPaint(paintEl, { reduced });
onceSeen($('[data-frame]'), () => setTimeout(() => paint.demo(), 350), 0.55);

/* ---------- 3. the spinning logo ---------- */

const coinCanvas = $('.halves__coin');
onceSeen(
  coinCanvas,
  async () => {
    try {
      const { createCoin } = await import('./scene/coin.js');
      const coin = createCoin(coinCanvas, { reduced });
      whileVisible(coinCanvas, coin.start, coin.stop);
      $('[data-spin]').addEventListener('click', () => coin.spin(0.42));
      if (!reduced) {
        ScrollTrigger.create({
          trigger: '.halves',
          start: 'top bottom',
          end: 'center center',
          onUpdate: (s) => {
            coin.scroll = (1 - s.progress) * -5.4;
          },
        });
      }
      coinCanvas.classList.add('is-ready');
    } catch (err) {
      console.warn('3D logo unavailable.', err);
      coinCanvas.insertAdjacentHTML('afterend', '<svg class="halves__coin halves__flat" aria-hidden="true"><use href="#mark"/></svg>');
      coinCanvas.remove();
      $('[data-spin]').remove();
    }
  },
  0
);

/* ---------- 4 & 5. menu and game ---------- */

const book = initBook($('[data-menu]'), { reduced });
onceSeen($('[data-book]'), () => setTimeout(() => book.open(), 500), 0.4);
initGame($('[data-game]'), { reduced });

/* ---------- 6. the room ---------- */

const arches = $('[data-arches]');
for (const r of rooms) {
  const fig = document.createElement('figure');
  fig.className = 'arch';
  fig.innerHTML = `
    <button type="button" class="arch__btn" aria-pressed="false" aria-label="${r.label}: ink over the photo">
      <span class="arch__pane" style="--pos:${r.pos}">
        <img src="/img/room/${r.id}.webp" alt="${r.alt}" loading="lazy" draggable="false">
        <img class="arch__ink" src="/img/room/${r.id}-ink.webp" alt="" loading="lazy" draggable="false">
      </span>
    </button>
    <figcaption>${r.label}</figcaption>`;
  const btn = $('.arch__btn', fig);
  const pane = $('.arch__pane', fig);
  const at = (e) => {
    const b = pane.getBoundingClientRect();
    pane.style.setProperty('--x', `${((e.clientX - b.left) / b.width) * 100}%`);
    pane.style.setProperty('--y', `${((e.clientY - b.top) / b.height) * 100}%`);
  };
  if (hover) {
    btn.addEventListener('pointerenter', (e) => {
      at(e);
      pane.classList.add('is-peek');
    });
    btn.addEventListener('pointermove', at);
    btn.addEventListener('pointerleave', () => pane.classList.remove('is-peek'));
  }
  btn.addEventListener('click', (e) => {
    if (e.clientX) at(e);
    const on = pane.classList.toggle('is-open');
    btn.setAttribute('aria-pressed', String(on));
  });
  arches.append(fig);
}

/* ---------- 7. word of mouth ---------- */

const most = Math.max(...topics.map((t) => t[1]));
$('[data-topics]').innerHTML = topics
  .map(([name, n], i) => {
    const w = (n / most) * 100;
    return `<li style="--w:${w.toFixed(1)}%;--i:${i}"><span class="strokes__name">${name}</span><span class="strokes__track"><span class="strokes__bar"></span><b>${n}</b></span></li>`;
  })
  .join('');
onceSeen($('[data-topics]'), () => $('[data-topics]').classList.add('is-in'), 0.3);

/* ---------- 8. curtain edge ---------- */

(function swags() {
  const svg = $('.swags');
  const n = 24;
  const w = 100;
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = i * w;
    s += `<g transform="translate(${x} 0)"><path class="swags__f" d="M0 -4V26C14 74 86 74 100 26V-4Z"/><path d="M0 26C14 74 86 74 100 26M3 20C20 56 80 56 97 20M8 12C26 38 74 38 92 12M16 4C32 20 68 20 84 4M0 0V28M100 0V28"/></g>`;
  }
  svg.setAttribute('viewBox', `0 0 ${n * w} 70`);
  svg.innerHTML = s;
})();

/* ---------- 9. visit ---------- */

for (const a of $$('[data-link]')) a.href = cafe.links[a.dataset.link];
const tel = $('[data-tel]');
tel.href = `tel:${cafe.phone}`;
tel.textContent = cafe.phoneLabel;

function clock12(h) {
  return `${((h + 11) % 12) + 1} ${h < 12 ? 'am' : 'pm'}`;
}
function showOpen() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
  const get = (t) => +parts.find((p) => p.type === t).value;
  const h = (get('hour') % 24) + get('minute') / 60;
  const el = $('[data-open]');
  const open = h >= cafe.opens && h < cafe.closes;
  el.dataset.state = open ? 'open' : 'closed';
  el.textContent = open
    ? `Open now, until ${clock12(cafe.closes)}`
    : `Closed right now. Opens at ${clock12(cafe.opens)}${h >= cafe.closes ? ' tomorrow' : ' today'}`;
}
showOpen();
setInterval(showOpen, 60000);

/* ---------- motion ---------- */

if (!reduced) {
  // Headlines arrive a word at a time, as if lettered by hand
  for (const h of $$('[data-ink]')) {
    const words = h.innerHTML.split(/(\s+)/);
    h.innerHTML = words.map((w) => (w.trim() ? `<span class="w">${w}</span>` : w)).join('');
    gsap.from($$('.w', h), {
      yPercent: 60,
      rotate: () => gsap.utils.random(-9, 9),
      opacity: 0,
      duration: 0.7,
      ease: 'back.out(1.9)',
      stagger: 0.07,
      scrollTrigger: { trigger: h, start: 'top 88%', once: true },
    });
  }

  gsap.from('.halves__a', { xPercent: -24, ease: 'none', scrollTrigger: { trigger: '.halves', start: 'top bottom', end: 'center center', scrub: 0.6 } });
  gsap.from('.halves__b', { xPercent: 24, ease: 'none', scrollTrigger: { trigger: '.halves', start: 'top bottom', end: 'center center', scrub: 0.6 } });

  gsap.from('.arch', {
    y: 90,
    rotate: (i) => (i % 2 ? 2.5 : -2.5),
    duration: 0.9,
    ease: 'back.out(1.4)',
    stagger: 0.09,
    scrollTrigger: { trigger: arches, start: 'top 88%', once: true },
  });

  gsap.fromTo(
    '.bakery__photo img',
    { scale: 1.18, yPercent: -4 },
    { scale: 1.04, yPercent: 3, ease: 'none', scrollTrigger: { trigger: '.bakery', start: 'top bottom', end: 'bottom top', scrub: true } }
  );

  // The map sketches itself, then the pin drops
  const roads = $$('.map__roads path, .map__arrow');
  roads.forEach((p) => {
    const l = p.getTotalLength();
    p.style.strokeDasharray = l;
    p.style.strokeDashoffset = l;
  });
  gsap
    .timeline({ scrollTrigger: { trigger: '.map', start: 'top 78%', once: true } })
    .to(roads, { strokeDashoffset: 0, duration: 1.1, stagger: 0.07, ease: 'power2.inOut' })
    .from('.map__names text', { opacity: 0, duration: 0.3, stagger: 0.12 }, 0.8)
    .from('.map__pin', { y: -190, opacity: 0, duration: 0.8, ease: 'bounce.out' }, 1.1)
    .from('.map__here', { opacity: 0, x: -12, duration: 0.4 }, 1.7);

  gsap.from('.foot__big span', { yPercent: 70, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 0.4 } });
}

// Layout shifts once web fonts and lazy images land
document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
