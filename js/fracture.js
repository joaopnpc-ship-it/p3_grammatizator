// =========================================================
// FRACTURE — a página parte-se.
//
// O texto sai da coluna e espalha-se pela largura do ecrã em
// fragmentos soltos, encaixados uns nos outros, cada um com a sua
// largura e posição. Cada fragmento tem:
//   · um contorno próprio, linha a linha (degraus, pirâmides,
//     recortes, zigue-zagues, colunas estreitas, letras afastadas);
//   · uma profundidade (perto · meio · longe): tamanho, tom e
//     velocidade de scroll diferentes (paralaxe).
// Nada é acrescentado: é só o texto, partido.
// =========================================================

import { el, rng } from './util.js';
import { clearHoles } from './wrap.js';

let story, flow, paraEls;
let frags = null;
let level = 0;
let depthItems = [];

// por nível — muitos níveis pequenos: cada pop-up parte o texto só um pouco mais
const HOLE   = [0, 1, 2, 4, 6, 8, 11, 14, 17, 20];             // buraco central (% da largura)
const SEG    = [0, 900, 780, 660, 560, 470, 400, 340, 280, 220]; // caracteres por trecho
const GAP    = [0, 0.03, 0.06, 0.1, 0.15, 0.21, 0.28, 0.38, 0.48, 0.58];
const INDENT = [0, 0.12, 0.2, 0.28, 0.36, 0.44, 0.5, 0.56, 0.62, 0.66];
const WIDTH  = [[0, 0], [66, 78], [56, 70], [48, 62], [40, 56], [34, 50], [30, 46], [26, 43], [23, 40], [21, 38]];  // largura dos fragmentos (%)
const DEPTH  = Array.from({ length: 10 }, () => [0, 1, 0]);
const PARALLAX = { near: 0.12, mid: 0, far: -0.16 };
const MAX = HOLE.length - 1;

export function initFracture(storyEl, flowEl, paras) {
  story = storyEl;
  flow = flowEl;
  paraEls = paras;
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued || !frags) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; parallax(); });
  }, { passive: true });
  window.addEventListener('resize', () => { if (level > 0) { const n = level; level = 0; build(units(), n); level = n; } });
}

export const getLevel = () => level;

const units = () =>
  [...story.querySelectorAll('.sect, .s, .scar')].sort((a, b) => a.dataset.o - b.dataset.o);

function findAnchor(list) {
  const mid = window.innerHeight * 0.45;
  for (const u of list) {
    const r = u.getBoundingClientRect();
    if (r.bottom > mid && r.height > 0) return u;
  }
  return null;
}

export function setFracture(n) {
  n = Math.max(0, Math.min(MAX, n));
  if (n === level) return;
  clearHoles();                                       // os espaços à volta do círculo saem antes de partir o texto

  const list = units();
  const anchor = findAnchor(list);
  const anchorTop = anchor ? anchor.getBoundingClientRect().top : 0;

  if (n === 0) restore(list);
  else build(list, n);
  level = n;

  if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - anchorTop);
  parallax();
}

function restore(list) {
  list.forEach((u) => paraEls[u.dataset.p].append(u));
  frags?.remove();
  frags = null;
  depthItems = [];
  flow.hidden = false;
  story.classList.remove('fractured');
  flow.classList.remove('restoring');
  void flow.offsetWidth;
  flow.classList.add('restoring');
}

// ---------- profundidade: cada camada corre a uma velocidade ----------
function parallax() {
  if (!frags) return;
  const view = window.scrollY + window.innerHeight / 2;
  const h = window.innerHeight;
  for (const it of depthItems) {
    if (!it.k) continue;
    const d = it.center - view;
    if (Math.abs(d) > h * 1.6) continue;
    it.el.style.setProperty('--py', `${(d * it.k).toFixed(1)}px`);
  }
}

// =========================================================
// Contornos linha a linha
// =========================================================

function makeProfile(type, r) {
  const walk = [];
  let v = r();
  for (let i = 0; i < 160; i++) {
    v = Math.min(1, Math.max(0, v + (r() - 0.5) * 0.7));
    walk.push(v);
  }
  const blocks = Array.from({ length: 80 }, () => (r() < 0.3 ? 0 : 0.2 + r() * 0.8));
  return { type, walk, blocks, stepLen: 2 + Math.floor(r() * 3), amp: 0.55 + r() * 0.45 };
}

function profileAt(p, i, n) {
  const t = n > 1 ? i / (n - 1) : 0;
  let v;
  switch (p.type) {
    case 'grow':   v = t; break;
    case 'shrink': v = 1 - t; break;
    case 'notch':  v = Math.sin(Math.PI * t); break;
    case 'zig':    v = p.walk[i % p.walk.length]; break;
    case 'steps':  v = p.blocks[Math.floor(i / p.stepLen) % p.blocks.length]; break;
    case 'narrow': v = 0.85 + 0.15 * p.walk[i % p.walk.length]; break;
    default:       v = 0;
  }
  return v * p.amp;
}

const IN_TYPES  = ['grow', 'shrink', 'notch', 'zig', 'steps', 'zig', 'steps'];
const OUT_TYPES = ['grow', 'shrink', 'steps', 'notch'];
const pickFrom = (arr, r) => arr[Math.floor(r() * arr.length)];

function designSegment(side, r) {
  const inSide  = side === 'l' ? 'right' : 'left';
  const outSide = side === 'l' ? 'left' : 'right';
  const shape = { left: null, right: null };
  const x = r();

  if (x < 0.08) {
    // direito
  } else if (x < 0.52) {
    shape[inSide] = makeProfile(pickFrom(IN_TYPES, r), r);
  } else if (x < 0.72) {
    shape[outSide] = makeProfile(pickFrom(OUT_TYPES, r), r);
  } else if (x < 0.91) {
    const t = pickFrom(['grow', 'shrink', 'notch', 'zig'], r);
    shape.left = makeProfile(t, r);
    shape.right = makeProfile(t, r);
    shape.left.amp *= 0.55; shape.right.amp *= 0.55;
  } else {
    shape[inSide] = makeProfile('narrow', r);
  }

  const a = r();
  const align = a < 0.52 ? 'justify'
    : a < 0.68 ? (side === 'l' ? 'left' : 'right')
    : a < 0.8 ? (side === 'l' ? 'right' : 'left')
    : 'center';

  return { shape, align, spaced: r() < 0.09 };
}

function stepFloat(where, profile, lines, lh, maxPx) {
  const xs = [];
  for (let i = 0; i < lines; i++) xs.push(Math.round(profileAt(profile, i, lines) * maxPx));
  const W = Math.max(...xs, 0);
  if (W < 4) return null;

  const pts = [];
  if (where === 'left') {
    pts.push('0px 0px');
    xs.forEach((x, i) => { pts.push(`${x}px ${i * lh}px`, `${x}px ${(i + 1) * lh}px`); });
    pts.push(`0px ${lines * lh}px`);
  } else {
    pts.push(`${W}px 0px`);
    xs.forEach((x, i) => { pts.push(`${W - x}px ${i * lh}px`, `${W - x}px ${(i + 1) * lh}px`); });
    pts.push(`${W}px ${lines * lh}px`);
  }
  const f = el('div', 'bite');
  f.style.cssText = `float:${where};width:${W}px;height:${lines * lh}px;shape-outside:polygon(${pts.join(',')});`;
  return f;
}

function shapeAll(grid, n) {
  const segs = [...grid.querySelectorAll('.seg')];
  for (let pass = 0; pass < 2; pass++) {
    // uma só leitura de medidas por passagem
    const sizes = segs.map((s) => {
      const last = s.querySelector(':scope > .s:last-child, :scope > .sect:last-child') || s.lastElementChild;
      const top = s.getBoundingClientRect().top;
      const bottom = last ? last.getBoundingClientRect().bottom : top;
      return [Math.max(0, bottom - top), s.clientWidth, parseFloat(getComputedStyle(s).lineHeight) || 21];
    });
    segs.forEach((s, k) => {
      s.querySelectorAll(':scope > .bite').forEach((b) => b.remove());
      const [h, w, lh] = sizes[k];
      const lines = Math.max(1, Math.floor(h / lh + 0.2));
      const { shape } = s._design;
      for (const where of ['left', 'right']) {
        if (!shape[where]) continue;
        const max = shape[where].type === 'narrow' ? w * 0.8 : w * INDENT[n];
        const f = stepFloat(where, shape[where], lines, lh, max);
        if (f) s.prepend(f);
      }
    });
  }
}

// =========================================================
// Montagem
// =========================================================

// Todos os fragmentos ficam no mesmo plano (mesmo tamanho e tom, como na referência).
// Para voltar a ter camadas, devolver 'near' / 'far' com as probabilidades de DEPTH.
function pickDepth() {
  return 'mid';
}

function build(list, n) {
  const r = rng(n * 7919 + 13);
  const grid = el('div', 'frags');
  const narrowScreen = window.innerWidth < 700;

  const items = [];          // { frag, side, left, width }
  let side = 'r';            // o primeiro bloco cai à esquerda (o início do texto)
  let frag, seg, fragChars = 0, segChars = 0, fragTarget = 0, segTarget = 0;

  const newSeg = (first) => {
    const d = designSegment(side === 'l' ? 'l' : 'r', r);
    seg = el('div', 'seg');
    seg._design = d;
    seg.style.textAlign = d.align;
    if (d.spaced) seg.classList.add('spaced');
    if (!first && r() < GAP[n]) seg.style.marginTop = `${(1 + Math.floor(r() * (1 + n / 2))) * 1.42}em`;
    frag.append(seg);
    segChars = 0;
    segTarget = d.spaced ? 80 + r() * 120 : SEG[n] * (0.45 + r() * 1.1);
  };

  const newFrag = () => {
    // alterna de lado quase sempre; às vezes repete, para o desenho não ficar previsível
    side = r() < 0.85 ? (side === 'l' ? 'r' : 'l') : side;

    // largura e posição livres: um fragmento pode atravessar o meio da página
    let width, left;
    if (narrowScreen) {
      width = 66 + r() * 28;
      left = side === 'l' ? r() * (100 - width) * 0.5 : (100 - width) * (0.5 + r() * 0.5);
    } else {
      const [wMin, wMax] = WIDTH[n];
      width = r() < 0.08 && n > 3 ? 14 + r() * 6 : wMin + r() * (wMax - wMin);   // às vezes uma tira estreita
      // os da esquerda ficam na metade esquerda do espaço livre, os da direita na direita
      const free = 100 - width;
      left = side === 'l' ? r() * free * 0.5 : free * (0.5 + r() * 0.5);
    }

    const depth = pickDepth(n, r);
    frag = el('div', `frag d-${depth}`);
    frag.dataset.side = side;
    frag.style.left = `${left.toFixed(2)}%`;
    frag.style.width = `${width.toFixed(2)}%`;
    frag.style.setProperty('--from', side === 'l' ? '70px' : '-70px');
    frag.style.setProperty('--delay', `${Math.round(r() * 240)}ms`);
    // sem inclinação; só nos últimos níveis da escalada os blocos começam a torcer, pouco
    if (n >= 6) frag.style.setProperty('--rot', `${((r() - 0.5) * (n - 5) * 0.9).toFixed(2)}deg`);
    grid.append(frag);
    items.push({ frag, side, depth });

    fragChars = 0;
    fragTarget = SEG[n] * (1.6 + r() * 1.6);
    newSeg(true);
  };

  newFrag();
  let lastWasSect = false;
  for (const u of list) {
    if (!lastWasSect) {
      if (fragChars >= fragTarget) newFrag();
      else if (segChars >= segTarget) newSeg(false);
    }
    seg.append(u);
    const len = u.textContent.length;
    fragChars += len;
    segChars += len;
    lastWasSect = u.classList.contains('sect');
  }

  frags?.remove();
  story.append(grid);
  frags = grid;
  flow.hidden = true;
  story.classList.add('fractured');

  shapeAll(grid, n);

  // ---------- encaixe ----------
  // Cada lado da página vai-se enchendo como uma pilha contínua (sem grandes
  // vazios), mas cada bloco mantém a sua largura e o seu recuo próprios,
  // por isso as margens nunca ficam alinhadas como numa coluna.
  const heights = items.map((it) => it.frag.offsetHeight);
  const lh = parseFloat(getComputedStyle(grid).lineHeight) || 21;
  // linha do horizonte por percentagem da largura: cada bloco assenta no
  // ponto mais alto que já está por baixo dele (nada se sobrepõe, mesmo
  // os blocos largos dos primeiros níveis, que ocupam as duas metades)
  const sky = new Float32Array(100);
  const start = lh * (1 + r() * 3);
  for (let k = 50; k < 100; k++) sky[k] = start;      // o lado direito começa um pouco mais abaixo
  depthItems = [];
  items.forEach((it, i) => {
    const L = narrowScreen ? 0 : Math.max(0, Math.floor(parseFloat(it.frag.style.left)));
    const R = narrowScreen ? 100 : Math.min(100, Math.ceil(parseFloat(it.frag.style.left) + parseFloat(it.frag.style.width)));
    let base = 0;
    for (let k = L; k < R; k++) base = Math.max(base, sky[k]);
    const gap = r() < GAP[n] * 0.6 ? (1 + Math.floor(r() * (1 + n / 2))) * lh : r() * 0.5 * lh;
    const top = base + gap;
    it.frag.style.top = `${Math.round(top)}px`;
    for (let k = L; k < R; k++) sky[k] = top + heights[i];
    depthItems.push({ el: it.frag, k: 0, center: 0, top, h: heights[i] });
  });
  const cursor = { l: Math.max(...sky), r: 0 };
  grid.style.height = `${Math.round(Math.max(cursor.l, cursor.r) + lh * 2)}px`;

  const gridTop = grid.getBoundingClientRect().top + window.scrollY;
  depthItems.forEach((d) => { d.center = gridTop + d.top + d.h / 2; });

  document.body.classList.remove('shake');
  void document.body.offsetWidth;
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), 400);
}
