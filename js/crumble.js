// =========================================================
// CRUMBLE — a cada pop-up, o texto parte-se um pouco mais, nas pontas
// O texto fica na coluna e lê-se sempre. Só as margens se vão roendo:
// a cada pop-up aparecem mais "mordidas" nas pontas das linhas (floats
// invisíveis com um contorno aos degraus, à esquerda ou à direita),
// cada vez um pouco mais fundas; e algumas palavras soltam-se e caem
// para o monte do fim (js/heap.js), deixando o espaço vazio.
// Quando se assina, tudo volta (restoreAll).
// =========================================================

import { dropNode } from './heap.js';
import { setFracture } from './fracture.js';

let count = 0;
const bites = [];

// palavras visíveis que ainda podem cair
function candidates(story) {
  const h = innerHeight;
  const out = [];
  const walker = document.createTreeWalker(story, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!p || p.closest('.scar, .gone, .scrambling, .deleting, .caret, .w, .sect, .bite-edge')) continue;
    const pr = p.getBoundingClientRect();
    if (pr.bottom < h * 0.08 || pr.top > h * 0.92) continue;
    for (const m of n.data.matchAll(/[\p{L}\p{N}’']{3,}/gu)) {
      range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.top > h * 0.08 && r.bottom < h * 0.92 && r.width) out.push({ node: n, i: m.index, len: m[0].length });
    }
  }
  return out;
}

// uma mordida na ponta das linhas: um float com contorno aos degraus
function makeBite(level, lh) {
  const side = Math.random() < 0.5 ? 'left' : 'right';
  const lines = 1 + Math.floor(Math.random() * (1.5 + Math.min(level, 10) * 0.35));
  const L = Math.min(level, 10);
  const max = 8 + L * 5 + Math.random() * (6 + L * 2);           // px: pouco no início, nunca muito
  const xs = Array.from({ length: lines }, () => Math.round(max * (0.25 + Math.random() * 0.75)));
  const W = Math.max(...xs);
  const pts = [];
  if (side === 'left') {
    pts.push('0px 0px');
    xs.forEach((x, i) => pts.push(`${x}px ${i * lh}px`, `${x}px ${(i + 1) * lh}px`));
    pts.push(`0px ${lines * lh}px`);
  } else {
    pts.push(`${W}px 0px`);
    xs.forEach((x, i) => pts.push(`${W - x}px ${i * lh}px`, `${W - x}px ${(i + 1) * lh}px`));
    pts.push(`${W}px ${lines * lh}px`);
  }
  const b = document.createElement('span');
  b.className = 'bite-edge';
  b.setAttribute('aria-hidden', 'true');
  b.style.cssText = `float:${side};width:${W}px;height:${lines * lh}px;shape-outside:polygon(${pts.join(',')});`;
  return b;
}

// o primeiro pedaço de texto no meio do ecrã, para o scroll não saltar
function anchorOf(story) {
  const mid = innerHeight * 0.45;
  for (const u of story.querySelectorAll('.para > .s, .para > .sect')) {
    const r = u.getBoundingClientRect();
    if (r.bottom > mid && r.height) return u;
  }
  return null;
}

export function crumble(story, { extraLevels = 0, words = null } = {}) {
  count += 1 + extraLevels;
  const level = count;
  const lh = parseFloat(getComputedStyle(story).lineHeight) || 25;
  const anchor = anchorOf(story);
  const before = anchor?.getBoundingClientRect().top ?? 0;

  // mordidas novas, espalhadas por todo o texto (mais um pouco a cada pop-up)
  const units = [...story.querySelectorAll('.para > .s')];
  const n = Math.round(units.length * Math.min(0.08, 0.025 + level * 0.006));
  for (let k = 0; k < n; k++) {
    const u = units[Math.floor(Math.random() * units.length)];
    if (u.previousElementSibling?.classList.contains('bite-edge')) continue;
    const b = makeBite(level, lh);
    u.before(b);
    bites.push(b);
  }
  if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - before);

  // depois, algumas palavras soltam-se e caem
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const want = words ?? Math.min(26, 2 + level * 2);
    const pool = candidates(story);
    const chosen = [];
    for (let k = 0; k < want && pool.length; k++) chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    chosen.sort((a, b) => (a.node === b.node ? b.i - a.i : 0));
    chosen.forEach((c, k) => {
      if (!c.node.isConnected || c.i + c.len > c.node.data.length) return;
      const range = document.createRange();
      range.setStart(c.node, c.i); range.setEnd(c.node, c.i + c.len);
      const span = document.createElement('span');
      span.className = 'gone-word';
      try { range.surroundContents(span); } catch { return; }
      dropNode(span, { delay: k * 70 });
      span.classList.add('gone');
    });
  }));
}

// assinou: o texto volta ao normal (sem mordidas, com as palavras de volta)
export function restoreAll(story) {
  const anchor = story && anchorOf(story);
  const before = anchor?.getBoundingClientRect().top ?? 0;
  setFracture(0);                                      // os fragmentos voltam à coluna
  bites.splice(0).forEach((b) => b.remove());
  document.querySelectorAll('.gone-word').forEach((s) => s.replaceWith(s.textContent));
  document.querySelectorAll('.story .s').forEach((s) => s.normalize());
  if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - before);
}
