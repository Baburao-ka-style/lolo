/*
 * Noughts and crosses, on a copy of the café's own table.
 * You are crosses. Lolo plays noughts, and sometimes lets its guard down.
 */

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
const NAMES = ['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right'];

export const winner = (b) => LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]) || null;
const free = (b) => b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);

function minimax(b, me) {
  const w = winner(b);
  if (w) return { s: b[w[0]] === 'o' ? 10 : -10 };
  const f = free(b);
  if (!f.length) return { s: 0 };
  let best = { s: me === 'o' ? -99 : 99, i: f[0] };
  for (const i of f) {
    b[i] = me;
    const { s } = minimax(b, me === 'o' ? 'x' : 'o');
    b[i] = null;
    const v = s * 0.9;
    if (me === 'o' ? v > best.s : v < best.s) best = { s: v, i };
  }
  return best;
}

export function reply(board, slip = 0.3) {
  const f = free(board);
  if (Math.random() < slip) return f[Math.floor(Math.random() * f.length)];
  return minimax([...board], 'o').i;
}

// Tapering brush marks, drawn as filled shapes and wiped in with a mask stroke
const X_ART = `
  <svg viewBox="0 0 100 100" class="mark-x" aria-hidden="true">
    <path pathLength="1" d="M20 18 C40 40 60 58 82 84"/>
    <path pathLength="1" d="M80 16 C62 40 42 60 17 85"/>
  </svg>`;
const O_ART = `
  <svg viewBox="0 0 100 100" class="mark-o" aria-hidden="true">
    <path pathLength="1" d="M56 15 C26 12 14 36 17 55 C20 78 42 88 60 83 C80 77 88 56 82 38 C78 24 66 16 48 17"/>
  </svg>`;

function splatter(seed) {
  let a = seed;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  let s = '';
  const corners = [[62, 60], [540, 66], [58, 540], [545, 536]];
  for (const [cx, cy] of corners) {
    for (let i = 0; i < 34; i++) {
      const an = r() * 6.28;
      const d = r() * r() * 74;
      s += `<circle cx="${(cx + Math.cos(an) * d).toFixed(1)}" cy="${(cy + Math.sin(an) * d).toFixed(1)}" r="${(0.7 + r() * r() * 6).toFixed(1)}"/>`;
    }
  }
  // Dry-brush edges
  const bar = (x, y, w, h, n, vert) => {
    for (let i = 0; i < n; i++) {
      const o = r() * (vert ? w : h);
      const l = (vert ? h : w) * (0.25 + r() * 0.75);
      const st = r() * ((vert ? h : w) - l);
      const t = 0.8 + r() * 2.6;
      s += vert
        ? `<rect x="${(x + o).toFixed(1)}" y="${(y + st).toFixed(1)}" width="${t.toFixed(1)}" height="${l.toFixed(1)}" rx="1"/>`
        : `<rect x="${(x + st).toFixed(1)}" y="${(y + o).toFixed(1)}" width="${l.toFixed(1)}" height="${t.toFixed(1)}" rx="1"/>`;
    }
  };
  bar(34, 26, 330, 18, 15, false);
  bar(236, 556, 330, 18, 15, false);
  bar(26, 34, 18, 300, 14, true);
  bar(556, 266, 18, 300, 14, true);
  return s;
}

export function initGame(root, { reduced }) {
  const table = root.querySelector('[data-table]');
  const grid = root.querySelector('[data-grid]');
  const art = root.querySelector('[data-art]');
  const status = root.querySelector('[data-status]');
  const again = root.querySelector('[data-again]');
  const tally = { x: root.querySelector('[data-tx]'), o: root.querySelector('[data-to]') };
  const score = { x: 0, o: 0 };
  let board = Array(9).fill(null);
  let busy = false;
  let over = false;
  let round = 0;

  art.innerHTML = splatter(4242);

  const cells = NAMES.map((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cell';
    b.addEventListener('click', () => play(i));
    grid.append(b);
    return b;
  });

  const paint = () => {
    cells.forEach((c, i) => {
      const v = board[i];
      if ((c.dataset.v || null) !== v) {
        c.innerHTML = v === 'x' ? X_ART : v === 'o' ? O_ART : '';
        if (v) c.dataset.v = v;
        else delete c.dataset.v;
      }
      c.setAttribute('aria-label', `${NAMES[i]}: ${v === 'x' ? 'your cross' : v === 'o' ? 'Lolo’s nought' : 'empty'}`);
      c.setAttribute('aria-disabled', String(Boolean(v) || busy || over));
    });
  };

  const drawTally = (k) => {
    const n = score[k];
    let s = '';
    for (let i = 0; i < Math.min(n, 15); i++) {
      const g = Math.floor(i / 5);
      const j = i % 5;
      const x = g * 56 + 6 + j * 9;
      s += j < 4 ? `<path d="M${x} 6 L${x - 2} 34"/>` : `<path d="M${g * 56} 28 L${g * 56 + 40} 10"/>`;
    }
    tally[k].innerHTML = !n ? '<em>No wins yet</em>' : `<svg viewBox="0 0 170 40" aria-hidden="true">${s}</svg><span class="sr-only">${n}</span>`;
  };

  function settle() {
    const w = winner(board);
    if (!w && free(board).length) return false;
    over = true;
    if (w) {
      const who = board[w[0]];
      score[who]++;
      drawTally(who);
      w.forEach((i, k) => {
        cells[i].style.setProperty('--d', `${k * 90}ms`);
        cells[i].classList.add('is-win');
      });
      status.textContent = who === 'x' ? 'You win. Nicely played.' : 'Lolo takes it. One more?';
    } else {
      status.textContent = 'A draw. Order something and go again.';
    }
    again.textContent = 'Play again';
    paint();
    return true;
  }

  function lolo() {
    busy = true;
    paint();
    status.textContent = 'Lolo is thinking…';
    const mine = round;
    setTimeout(
      () => {
        if (mine !== round) return;
        board[reply(board)] = 'o';
        busy = false;
        if (!settle()) status.textContent = 'Your turn.';
        paint();
      },
      reduced ? 150 : 650
    );
  }

  function play(i) {
    if (busy || over || board[i]) return;
    board[i] = 'x';
    paint();
    if (!settle()) lolo();
  }

  again.addEventListener('click', () => {
    round++;
    board = Array(9).fill(null);
    over = busy = false;
    cells.forEach((c) => c.classList.remove('is-win'));
    again.textContent = 'Clear the table';
    paint();
    // Loser of the toss: Lolo opens every other round
    if (round % 2) lolo();
    else status.textContent = 'Your turn.';
  });

  if (!reduced && matchMedia('(hover: hover)').matches) {
    const area = table.parentElement;
    area.addEventListener('pointermove', (e) => {
      const r = area.getBoundingClientRect();
      table.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
      table.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
    });
    area.addEventListener('pointerleave', () => {
      table.style.setProperty('--rx', '0deg');
      table.style.setProperty('--ry', '0deg');
    });
  }

  drawTally('x');
  drawTally('o');
  paint();
}
