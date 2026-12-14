// =========================================================
// HEAP — as palavras caem e fazem um monte no fim da página
// Tudo o que se solta do texto (as palavras que a máquina come, as que
// caem quando o texto parte, e no fim os nossos nomes) cai pelo ecrã
// abaixo e vai para o monte. O monte só se vê no fim: um monte de
// areia feito de letras, com os restos dos nossos nomes em grande, e
// letras que continuam a cair e a escorregar pelas encostas.
//
// A física do monte é a da areia: cada letra cai numa coluna e, se a
// encosta ficar mais inclinada do que o ângulo de repouso, escorrega
// para a coluna vizinha mais baixa até assentar.
// =========================================================

import { CONFIG } from './config.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

const PILE = [];                    // palavras que caíram (texto)
let filler = '';                    // restos do texto, para o monte nunca ficar vazio

export const pileWords = () => PILE;
export function setFiller(text) { filler = text; }

// ---------------------------------------------------------
// Cair: spans fixos com gravidade, que saem pelo fundo do ecrã
// ---------------------------------------------------------
const falling = [];
let raf = 0, last = 0;

function fall(text, x, y, { font, color, delay = 0, spin = 1 } = {}) {
  const s = document.createElement('span');
  s.className = 'falling';
  s.textContent = text;
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  if (font) s.style.font = font;
  if (color) s.style.color = color;
  document.body.append(s);
  falling.push({ el: s, x: 0, y: 0, vx: (Math.random() - 0.5) * 70, vy: -40 - Math.random() * 90,
    r: 0, vr: (Math.random() - 0.5) * 260 * spin, t0: performance.now() + delay });
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
}

function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (let i = falling.length - 1; i >= 0; i--) {
    const p = falling[i];
    if (now < p.t0) continue;
    p.vy += 1500 * dt;                       // gravidade
    p.vx *= 0.99;
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    p.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.r.toFixed(1)}deg)`;
    if (p.el.getBoundingClientRect().top > innerHeight + 30) { p.el.remove(); falling.splice(i, 1); }
  }
  raf = falling.length ? requestAnimationFrame(step) : 0;
}

const storyFont = () => {
  const s = document.querySelector('.story .flow') || document.querySelector('.story');
  const cs = s ? getComputedStyle(s) : null;
  return cs ? { font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, color: cs.color } : {};
};

// palavras comidas pela máquina: as que se veem caem do sítio delas
export function dropWords(words, rect, { animate = 14 } = {}) {
  PILE.push(...words);
  if (!rect || REDUCE) return;
  const f = storyFont();
  const fs = parseFloat(f.font?.match(/(\d+(?:\.\d+)?)px/)?.[1]) || 17;
  const n = Math.min(words.length, animate);
  const lines = Math.max(1, Math.round(rect.height / (fs * 1.45)));
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * lines;
    const line = Math.min(lines - 1, Math.floor(u));
    fall(words[i], rect.left + (u - line) * rect.width - 20, rect.top + line * (rect.height / lines), { ...f, delay: i * 45 });
  }
}

// uma palavra que já está no texto (um span): cai a partir do sítio dela
export function dropNode(node, { delay = 0 } = {}) {
  const r = node.getBoundingClientRect();
  const text = node.textContent.trim();
  if (!text) return;
  PILE.push(text);
  if (r.bottom < 0 || r.top > innerHeight || REDUCE) return;
  const cs = getComputedStyle(node);
  fall(text, r.left, r.top, { font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, color: cs.color, delay });
}

// ---------------------------------------------------------
// Créditos: os nomes são riscados e depois caem, palavra a palavra,
// até ficarem metidos no monte
// ---------------------------------------------------------
export function initCredits(section) {
  const names = [...section.querySelectorAll('.name')];
  const after = [...section.querySelectorAll('.after')];
  let done = false;
  const io = new IntersectionObserver(async (entries) => {
    if (done || !entries.some((e) => e.isIntersecting)) return;
    done = true;
    io.disconnect();
    // riscar devagar, um nome de cada vez, como à mão
    for (const n of names) { n.classList.add('struck'); await pause(1500); }
    await pause(1600);
    // os nomes soltam-se e caem palavra a palavra (João · Campos) até ao monte
    const h = ensureHeap();
    names.forEach((n, k) => {
      const text = n.textContent;
      const cs = getComputedStyle(n);
      const range = document.createRange();
      const node = n.firstChild;
      const parts = [];
      for (const m of text.matchAll(/\S+/g)) {
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        parts.push({ w: m[0], x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, ww: r.width, size: parseFloat(cs.fontSize) });
      }
      h?.dropName(k, parts, { delay: k * 1400 });
      PILE.push(...text.split(' '));
      n.classList.add('gone');                       // o nome de papel dá lugar às palavras que caem
    });
    await pause(4600);
    after.forEach((a, i) => setTimeout(() => a.classList.add('on'), i * 500));
  }, { threshold: 0.75 });
  io.observe(section);
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);
const clean = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

// quanto o fundo já escureceu (0 = cinzento do monte, 1 = preto), conforme o scroll
export const darkness = (y, heapTop, vh) => smooth(clamp01((y - heapTop - 0.2 * vh) / (1.25 * vh)));

// ---------------------------------------------------------
// O monte (canvas no fim da página)
// ---------------------------------------------------------
let heap = null, heapEls = null;

export function initHeap(section) {
  const canvas = section.querySelector('canvas');
  heapEls = { canvas, section };
  const io = new IntersectionObserver((entries) => {
    const vis = entries.some((e) => e.isIntersecting);
    if (vis) ensureHeap();
    if (heap) heap.visible = vis;
  }, { rootMargin: '220% 0px' });
  io.observe(section);
}

function ensureHeap() {
  if (!heap && heapEls) heap = buildHeap(heapEls.canvas, heapEls.section);
  heap?.run();
  return heap;
}

function buildHeap(canvas, section) {
  const W = section.clientWidth, H = section.clientHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');
  off.width = canvas.width; off.height = canvas.height;
  const o = off.getContext('2d');
  o.setTransform(dpr, 0, 0, dpr, 0, 0);
  o.textAlign = 'center'; o.textBaseline = 'middle';

  const CW = 8;                               // largura de uma coluna de areia
  const cols = Math.ceil(W / CW);
  const BASE = Math.round(H * 0.055);         // chão de texto, de ponta a ponta (por baixo continua o texto)
  const h = new Float32Array(cols);           // altura do monte em cada coluna
  for (let c = 0; c < cols; c++) h[c] = BASE + 9 * Math.sin(c * 0.07) + 6 * Math.sin(c * 0.19 + 1);   // o chão ondula (sem aresta reta)
  const REPOSE = 2.4;                         // diferença máxima entre colunas vizinhas (ângulo de repouso)
  const GRAIN = 6;                            // quanto sobe o monte por cada palavra
  const maxH = H * 0.78;
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--serif') || 'Georgia, serif';
  const mono = getComputedStyle(document.documentElement).getPropertyValue('--mono') || 'monospace';

  // as palavras do monte: tudo o que caiu e, se for pouco, restos do texto
  let words = PILE.map(clean).filter((w) => w.length > 1).slice(-800);
  if (words.length < 700) words = words.concat(filler.split(/\s+/).map(clean).filter((w) => w.length > 1).slice(0, 700 - words.length));
  let wi = 0;
  const nextWord = () => words[(wi++) % words.length] || 'word';

  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const landCol = (c) => {
    // escorrega para a vizinha mais baixa enquanto a encosta estiver inclinada demais
    for (let k = 0; k < 400; k++) {
      const l = c > 0 ? h[c - 1] : Infinity, r = c < cols - 1 ? h[c + 1] : Infinity;
      const low = Math.min(l, r);
      if (h[c] - low <= REPOSE) break;
      c = l < r ? c - 1 : l > r ? c + 1 : (Math.random() < 0.5 ? c - 1 : c + 1);
    }
    return c;
  };
  const spawnCol = () => Math.max(2, Math.min(cols - 3, Math.round(cols / 2 + gauss() * cols * 0.2)));
  // a inclinação da encosta numa coluna (para as palavras se deitarem nela)
  const slope = (c) => {
    const a = h[Math.max(0, c - 3)], b = h[Math.min(cols - 1, c + 3)];
    return Math.atan2(a - b, 6 * CW);
  };
  const hAvg = (c) => {
    let s = 0, n = 0;
    for (let k = -6; k <= 6; k++) { const j = c + k; if (j >= 0 && j < cols) { s += h[j]; n++; } }
    return s / n;
  };

  // o aspeto de uma palavra do monte (a mesma quando cai e quando assenta)
  const mkStyle = () => ({ size: 13 + Math.random() * 9, g: Math.round(22 + Math.random() * 75), mono: Math.random() < 0.3, jit: (Math.random() - 0.5) * 0.5 });
  const fontOf = (st) => `${st.size.toFixed(1)}px ${st.mono ? mono : serif}`;
  const colorOf = (st) => `rgb(${st.g},${st.g},${st.g - 2})`;

  // uma palavra assenta: deitada mais ou menos ao longo da encosta, a cair para um lado
  function bake(word, c, y, st = mkStyle()) {
    o.save();
    o.translate(c * CW + CW / 2, y);
    o.rotate(slope(c) + st.jit);
    o.font = fontOf(st);
    o.fillStyle = colorOf(st);
    o.fillText(word, 0, 0);
    o.restore();
  }
  function settle(c) {
    // uma palavra ocupa várias colunas: sobe um pouco as vizinhas também
    for (let k = -2; k <= 2; k++) {
      const j = c + k;
      if (j >= 0 && j < cols && h[j] < maxH) h[j] += GRAIN * (k === 0 ? 1 : 0.3);
    }
  }
  function place(word) {
    const c = landCol(spawnCol());
    bake(word, c, H - h[c] - 2);
    settle(c);
  }

  // o chão de texto, por baixo do monte (continua no ecrã seguinte), com a beira desfeita aos poucos
  const colOf = (x) => Math.max(0, Math.min(cols - 1, Math.round(x / CW)));
  for (let y = H - 3; y > H - BASE - 30; y -= 6) {
    for (let x = -10; x < W + 10; x += 20 + Math.random() * 36) {
      const c = colOf(x);
      if (H - y > h[c] + Math.random() * 7) continue;
      bake(nextWord(), c, y + (Math.random() - 0.5) * 6);
    }
  }
  for (let i = 0; i < Math.round(cols * 1.6); i++) {         // grãos soltos por cima da beira
    const c = Math.floor(Math.random() * cols);
    bake(nextWord(), c, H - h[c] - Math.random() * 18);
  }
  // o monte já feito: assenta todas as palavras de uma vez
  for (let i = 0; i < words.length; i++) place(nextWord());

  // ---------------------------------------------------------
  // Os nossos nomes: caem como palavras e ficam metidos no monte,
  // deitados ao longo da encosta, a negrito e sem contorno
  // ---------------------------------------------------------
  const NAME_SIZE = Math.max(28, Math.min(42, W * 0.03));
  const NAME_INK = '#0c0c0b';
  const SPOTS = [[-0.15, 6], [0.16, 8], [0.01, 150]];     // [em volta do cume (fração das colunas), fundo (px)]
  const slots = [];
  const peak = () => h.reduce((m, v, i) => (v > h[m] ? i : m), 0);
  function nameText(g2, w, x, y, rot, size, bold, strike = 0) {
    g2.save();
    g2.translate(x, y); g2.rotate(rot);
    g2.font = `400 ${size.toFixed(1)}px ${serif}`;
    g2.fillStyle = NAME_INK; g2.strokeStyle = NAME_INK;
    g2.lineJoin = 'round'; g2.lineWidth = bold * (size / 15);
    if (bold > 0.02) g2.strokeText(w, 0, 0);
    g2.fillText(w, 0, 0);
    if (strike > 0.01) {                                  // o risco do nome de papel acompanha cada metade
      const half = g2.measureText(w).width / 2 + size * 0.15;
      g2.globalAlpha = strike; g2.lineWidth = 1.5;
      g2.beginPath(); g2.moveTo(-half, size * 0.07); g2.lineTo(half, size * 0.07); g2.stroke();
    }
    g2.restore();
  }
  function makeSlot(k, parts) {
    const p = peak();
    const [dx, depth] = SPOTS[k % SPOTS.length];
    const cc = Math.max(12, Math.min(cols - 13, p + Math.round(cols * dx)));
    o.font = `500 ${NAME_SIZE}px ${serif}`;
    const widths = parts.map((q) => o.measureText(q.w).width + NAME_SIZE / 17);
    const gap = NAME_SIZE * 0.3;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
    let x = -total / 2;
    const ws = parts.map((q, i) => { const xo = x + widths[i] / 2; x += widths[i] + gap; return { w: q.w, xo, landed: false }; });
    const y = H - hAvg(cc) + depth;
    return { cc, depth, ws, ny: y, nrot: slope(cc) * 0.5 };
  }
  function drawNames() {
    for (const s of slots) {
      for (const w of s.ws) if (w.landed) nameText(ctx, w.w, s.cc * CW + CW / 2 + w.xo * Math.cos(s.nrot), s.ny + w.xo * Math.sin(s.nrot), s.nrot, NAME_SIZE, 1);
    }
  }

  // ---------------------------------------------------------
  // As palavras que continuam a cair vêm do texto, lá em cima: soltam-se do
  // fim da história e caem pela página abaixo (por cima dos créditos) até ao
  // monte, sempre a descer devagar e a desviar-se aos poucos para onde vão
  // assentar. Desenham-se num canvas fixo, com posições na página: quem olha
  // para o monte vê-as chegar de cima, sem ver de onde vêm; quem sobe vê-as
  // a sair do texto.
  // ---------------------------------------------------------
  const rain = document.createElement('canvas');
  rain.className = 'rain';
  rain.setAttribute('aria-hidden', 'true');
  document.body.append(rain);
  const rctx = rain.getContext('2d');
  const sizeRain = () => { rain.width = Math.round(innerWidth * dpr); rain.height = Math.round(innerHeight * dpr); };
  sizeRain();
  addEventListener('resize', sizeRain);
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;

  const drops = [];
  let spawnAcc = 0, lt = performance.now(), running = false;
  const api = {
    visible: false,
    dropName(k, parts, { delay = 0 } = {}) {
      if (slots[k]) return;
      const s = makeSlot(k, parts);
      slots[k] = s;
      const t0 = performance.now() + delay;
      // o nome parte-se ao meio (entre o nome e o apelido) e cada metade
      // vai para o seu lado: o nome para a esquerda, o apelido para a direita
      const two = parts.length === 2;
      const xb = two ? ((parts[0].x + parts[0].ww / 2) + (parts[1].x - parts[1].ww / 2)) / 2 : 0;
      const pair = { t0, xb, yb: parts[0].y };
      parts.forEach((q, i) => {
        drops.push({ name: true, slot: s, word: s.ws[i], pair: two ? pair : null, side: i === 0 ? -1 : 1, phase: two ? 'pre' : 'fall',
          size0: q.size, cx0: q.x, x0: q.x, y0: q.y, x: q.x, y: q.y, vy: 0, vx: 0, om: 0, r: 0, r0: 0, ox: 0, ro: 0, a: 1, ph: Math.random() * 6, start: t0 });
      });
    },
    run() {
      if (running) return;
      running = true; lt = performance.now();
      requestAnimationFrame(frame);
    },
  };
  function frame(now) {
    const dt = Math.min(0.05, (now - lt) / 1000); lt = now;
    const story = document.querySelector('.story');
    const sr = story.getBoundingClientRect();
    const heapTop = docTop(section);
    spawnAcc += dt;
    while (spawnAcc > 0.3 && drops.length < 90) {
      spawnAcc -= 0.3;
      // nasce no texto, no último bocado da história
      const x0 = sr.left + 30 + Math.random() * Math.max(10, sr.width - 60);
      const y0 = sr.bottom + scrollY - Math.random() * innerHeight * 1.1 - 40;
      const c = landCol(spawnCol());
      const tx = c * CW + CW / 2;
      drops.push({ w: nextWord(), st: mkStyle(), x0, y0, x: x0, y: y0, vy: 0, c, tx, rot0: (Math.random() - 0.5) * 1.2, a: 0, ph: Math.random() * 6,
        span: Math.max(200, heapTop + H - h[c] - y0) });
    }

    // os nomes acompanham o monte quando ele sobe (devagar, sem saltos)
    for (const s of slots) {
      s.ny += (H - hAvg(s.cc) + s.depth - s.ny) * Math.min(1, dt * 3);
      s.nrot += (slope(s.cc) * 0.5 - s.nrot) * Math.min(1, dt * 3);
    }

    // o monte (parado) e os nomes
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(off, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawNames();

    // a chuva de palavras, em coordenadas da página
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rctx.clearRect(0, 0, rain.width, rain.height);
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rctx.textAlign = 'center'; rctx.textBaseline = 'middle';
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.name) {                                       // uma metade de um dos nossos nomes
        const s = d.slot;
        const P = d.pair;
        const HOLD = 700;                                 // o nome fica um instante parado, riscado, antes de partir
        if (d.phase === 'pre') {
          const t = now - P.t0;
          if (t >= HOLD) {                                // parte-se: o nome para um lado, o apelido para o outro
            d.x = d.cx0; d.y = P.yb; d.r = 0;
            d.vx = d.side * (110 + Math.random() * 50);
            d.vy = -(50 + Math.random() * 40);
            d.om = d.side * (0.5 + Math.random() * 0.4);
            d.phase = 'free'; d.t1 = now;
          } else {
            const sy0 = P.yb - scrollY;
            if (sy0 > -120 && sy0 < innerHeight + 120) nameText(rctx, d.word.w, d.cx0, sy0, 0, d.size0, 0, 1);
            continue;
          }
        }
        if (d.phase === 'free') {                         // voam em pedaços, cada um para o seu lado
          const t = (now - d.t1) / 1000;
          d.vy += 700 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.om * dt;
          const sy = d.y - scrollY;
          if (t > 0.55) {                                 // daqui em diante guia-se até ao monte
            d.phase = 'fall'; d.x0 = d.x; d.y0 = d.y; d.r0 = d.r; d.ox = 0; d.ro = 0; d.vxo = d.vx; d.om0 = d.om;
          } else {
            if (sy > -120 && sy < innerHeight + 120) nameText(rctx, d.word.w, d.x, sy, d.r, d.size0, 0, 1);
            continue;
          }
        }
        d.vy = Math.min(300, d.vy + 170 * dt);
        d.y += d.vy * dt;
        const tx = s.cc * CW + CW / 2 + d.word.xo * Math.cos(s.nrot);
        const ty = heapTop + s.ny + d.word.xo * Math.sin(s.nrot);
        if (d.y >= ty) { d.word.landed = true; drops.splice(i, 1); continue; }
        const pr = clamp01((d.y - d.y0) / Math.max(1, ty - d.y0)), e = smooth(pr);
        // a inércia do voo vai-se apagando devagar (sem solavancos)
        if (d.vxo !== undefined) { d.vxo *= Math.exp(-2.4 * dt); d.om *= Math.exp(-2.4 * dt); d.ox += d.vxo * dt; d.ro += d.om * dt; }
        d.x = d.x0 + (tx - d.x0) * e + d.ox * (1 - e) + (d.pair ? 0 : Math.sin(now / 700 + d.ph) * 5 * (1 - e));
        const rot = d.r0 + (s.nrot - d.r0) * e + d.ro * (1 - e);
        const sy = d.y - scrollY;
        if (sy < -80 || sy > innerHeight + 80) continue;
        nameText(rctx, d.word.w, d.x, sy, rot, d.size0 + (NAME_SIZE - d.size0) * e, e, d.pair ? clamp01(1 - pr * 4) : 0);
        continue;
      }
      d.vy = Math.min(280, d.vy + 180 * dt);              // acelera devagar e chega a uma velocidade constante (o ar)
      d.y += d.vy * dt; d.a = Math.min(1, d.a + dt * 1.2);
      const surface = heapTop + H - h[d.c];
      if (d.y >= surface) {
        const c = landCol(d.c);
        bake(d.w, c, H - h[c] - 2, d.st);
        settle(c);
        drops.splice(i, 1);
        continue;
      }
      // a descer, desliza aos poucos para a coluna onde vai assentar e deita-se na encosta
      const pr = clamp01((d.y - d.y0) / d.span), e = smooth(pr);
      d.x = d.x0 + (d.tx - d.x0) * e + Math.sin(now / 900 + d.ph) * 7 * (1 - e);
      const sy = d.y - scrollY;
      if (sy < -30 || sy > innerHeight + 30) continue;
      rctx.save();
      rctx.globalAlpha = d.a;
      rctx.translate(d.x, sy); rctx.rotate(d.rot0 + (slope(d.c) + d.st.jit - d.rot0) * e);
      rctx.font = fontOf(d.st); rctx.fillStyle = colorOf(d.st);
      rctx.fillText(d.w, 0, 0);
      rctx.restore();
    }
    requestAnimationFrame(frame);
  }
  return api;
}

// ---------------------------------------------------------
// O texto que enche o ecrã: depois do monte, ao descer, há cada vez mais
// palavras, até ocuparem o ecrã todo (e só então aparece o título)
// ---------------------------------------------------------
export function initWall(section) {
  const canvas = section.querySelector('canvas');
  let built = false;
  new IntersectionObserver((es) => {
    if (built || !es.some((e) => e.isIntersecting)) return;
    built = true;
    buildWall(canvas, section);
  }, { rootMargin: '300% 0px' }).observe(section);
}

function buildWall(canvas, section) {
  const W = section.clientWidth, H = section.clientHeight;
  const vh = innerHeight;
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--serif') || 'Georgia, serif';
  const mono = getComputedStyle(document.documentElement).getPropertyValue('--mono') || 'monospace';

  // um fundo escuro que começa transparente (junta-se ao monte) e fecha devagar, sem aresta
  const ramp = vh * 1.0;
  const grad = g.createLinearGradient(0, 0, 0, ramp);
  for (let i = 0; i <= 8; i++) grad.addColorStop(i / 8, `rgba(10,10,9,${smooth(i / 8).toFixed(3)})`);
  g.fillStyle = grad; g.fillRect(0, 0, W, ramp);
  g.fillStyle = 'rgb(10,10,9)'; g.fillRect(0, ramp, W, H - ramp);

  let pool = PILE.map(clean).filter((w) => w.length > 1);
  pool = pool.concat(filler.split(/\s+/).map(clean).filter((w) => w.length > 1));
  if (!pool.length) pool = ['word'];
  let wi = Math.floor(Math.random() * pool.length);

  // a luminosidade de fundo a que cada linha vai ser vista (para as palavras terem sempre contraste)
  const lumAt = (y) => {
    const a = smooth(clamp01(y / ramp));
    const paper = 150 * (1 - darkness(vh * 0.5 + y, 0, vh));   // o fundo quando esta linha está a meio do ecrã
    return (1 - a) * paper + a * 10;
  };
  for (let y = 4; y < H; y += 5 + 4 * smooth(clamp01(y / (vh * 0.5)))) {   // mais cerrada junto ao monte, como ele
    const lum = lumAt(y);
    let x = -Math.random() * 50;
    while (x < W + 20) {
      const word = pool[(wi++) % pool.length];
      const size = 13 + Math.random() * 9;
      const w = word.length * size * 0.52;
      const mn = Math.random() < 0.3;
      const m = smooth(clamp01(y / (ramp * 0.9)));        // 0 = igual às palavras do monte, 1 = as do ecrã escuro
      const gr = Math.random() > m ? 22 + Math.random() * 75
        : lum > 85 ? lum - (50 + Math.random() * 45) : lum + (26 + Math.random() * 34);
      const v = Math.round(Math.max(8, Math.min(150, gr)));
      g.save();
      g.translate(x + w / 2, y + (Math.random() - 0.5) * 8);
      g.rotate((Math.random() - 0.5) * 0.6);
      g.font = `${size.toFixed(1)}px ${mn ? mono : serif}`;
      g.fillStyle = `rgb(${v},${v},${v - 2})`;
      g.fillText(word, 0, 0);
      g.restore();
      x += w + 3 + Math.random() * 12;
    }
  }
}
