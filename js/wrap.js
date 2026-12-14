// =========================================================
// WRAP — o texto contorna o retângulo da máquina
// O retângulo está fixo no canto de baixo, à direita. Se crescer até
// entrar na coluna de texto, as linhas que passam ao lado dele ficam
// mais curtas e contornam-no (um float invisível do tamanho certo,
// que acompanha o scroll). O texto nunca se parte a meio da linha.
// =========================================================

import { dockEl } from './dock.js';
import { el } from './util.js';

const GAP = 16;                         // folga entre o texto e o retângulo
let flow, spacer, hole, raf = 0;

export function initWrap(flowEl) {
  flow = flowEl;
  spacer = el('span', 'wrap-spacer');
  hole = el('span', 'wrap-hole');
  spacer.setAttribute('aria-hidden', 'true');
  hole.setAttribute('aria-hidden', 'true');
  flow.prepend(spacer, hole);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('dockresize', () => {
    // o retângulo cresce com uma transição: o texto acompanha-o
    const until = performance.now() + 1800;
    const follow = () => { update(); if (performance.now() < until) requestAnimationFrame(follow); };
    requestAnimationFrame(follow);
  });
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); });
}

// os efeitos (fracture) podem tirar os floats do sítio: voltam a pôr-se no início
export function clearHoles() { set(0, 0, 0); }

function set(y, w, h) {
  spacer.style.height = `${Math.max(0, y)}px`;
  hole.style.width = `${Math.max(0, w)}px`;
  hole.style.height = `${Math.max(0, h)}px`;
}

function update() {
  const dock = dockEl();
  const html = document.documentElement.classList;
  if (!dock || !dock.classList.contains('on') || flow.hidden || html.contains('p2') || html.contains('after')) {
    set(0, 0, 0);
    return;
  }
  if (spacer.parentNode !== flow || flow.firstChild !== spacer) flow.prepend(spacer, hole);
  const d = dock.getBoundingClientRect();
  const f = flow.getBoundingClientRect();
  const w = f.right - (d.left - GAP);
  if (w <= 0) { set(0, 0, 0); return; }                 // não chega à coluna
  let y = d.top - GAP - f.top;
  let h = d.height + 2 * GAP;
  if (y < 0) { h += y; y = 0; }
  set(y, Math.min(w, f.width - 40), h);
}
