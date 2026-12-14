// =========================================================
// EFFECTS — o que a máquina faz ao texto
//
// shorten           corta frases: riscadas e apagadas letra a letra
// startCorrections  troca palavras, UMA de cada vez, e continua a
//                   trocar enquanto a pessoa lê
// startImprovements reescreve frases inteiras, uma de cada vez, e
//                   continua enquanto a pessoa lê
// =========================================================

import { CONFIG } from './config.js';
import { scramble } from './scramble.js';
import { el, isLocked, isOver, lockScroll, unlockScroll, wait } from './util.js';
import { swallow } from './dock.js';

// No sítio de uma frase cortada fica uma cicatriz: uma costura curta.
// A cicatriz guarda o que lá estava (para as palavras poderem voltar no fim).
function scarFor(node, orig) {
  const scar = el('span', 'scar');
  scar.dataset.orig = orig;
  scar.setAttribute('aria-hidden', 'true');
  scar.dataset.o = node.dataset.o;
  scar.dataset.p = node.dataset.p;
  return scar;
}

const C = CONFIG.machine;

// zona de leitura: a parte central do ecrã, onde a pessoa está a olhar
function inZone(node) {
  const r = node.getBoundingClientRect();
  const h = window.innerHeight;
  return r.height > 0 && r.top > h * 0.1 && r.bottom < h * 0.9;
}

// o texto de uma frase como o autor o escreveu (desfaz as palavras já trocadas)
export function originalOf(node) {
  if (node.dataset.orig) return node.dataset.orig;
  const copy = node.cloneNode(true);
  copy.querySelectorAll('.w[data-orig]').forEach((w) => w.replaceWith(w.dataset.orig));
  copy.querySelectorAll('.caret').forEach((c) => c.remove());
  return copy.textContent;
}

const busyNode = (n) => n.classList.contains('scrambling') || n.querySelector('.scrambling');

// =========================================================
// Pop-up 1/2 — encurtar
// =========================================================

function backspace(node, msPerChar) {
  const text = node.textContent;
  const orig = originalOf(node);
  const before = document.createTextNode(text);
  const caret = el('span', 'caret');
  node.replaceChildren(before, caret);
  node.classList.add('deleting');

  return new Promise((resolve) => {
    let start = null;
    function frame(t) {
      if (start === null) start = t;
      const left = Math.max(0, text.length - Math.floor((t - start) / msPerChar));
      before.data = text.slice(0, left);
      if (left === 0) { node.replaceWith(scarFor(node, orig)); return resolve(); }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

export async function shorten(story) {
  // posição de cada frase dentro do seu parágrafo (a 1.ª nunca é cortada)
  const pos = new Map();
  const all = [...story.querySelectorAll('.s')].map((s) => {
    const i = pos.get(s.dataset.p) || 0;
    pos.set(s.dataset.p, i + 1);
    return { s, i };
  });

  const h = window.innerHeight;
  const visible = all.filter(({ s, i }) => i > 0 && inZone(s)).filter((_, k) => k % 2 === 0).slice(0, C.shortenVisible);
  const below = all.filter(({ s, i }) => i > 0 && i % C.shortenEvery === 3 && s.getBoundingClientRect().top > h);

  // a pessoa vê a máquina a cortar, frase a frase
  lockScroll();
  for (const { s } of visible) {
    s.classList.add('striking');
    await wait(C.strikeHold);
    const ms = Math.max(8, Math.min(28, C.deleteDuration / s.textContent.length));
    // a máquina engole as palavras da frase enquanto as letras se apagam
    swallow(s.textContent, s.getBoundingClientRect());
    await backspace(s, ms);
    await wait(C.betweenCuts);
  }
  unlockScroll();

  // o resto do texto fica mais curto sem alarido (uma frase em cada `shortenEvery`)
  below.forEach(({ s }) => {
    swallow(s.textContent, null);              // fora de vista: vai para dentro, mas pesa pouco
    s.replaceWith(scarFor(s, originalOf(s)));
  });
}

// =========================================================
// Pop-up 4 — corrigir palavras, uma a uma
// =========================================================

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matchCase(original, replacement) {
  if (original.length > 1 && original === original.toUpperCase()) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

function findWord(story, re, subs) {
  const found = [];
  for (const s of story.querySelectorAll('.s')) {
    if (!inZone(s) || s.classList.contains('machined') || s.classList.contains('scrambling')) continue;
    const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('.w, .caret, .scrambling') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let node;
    while ((node = walker.nextNode())) {
      const m = re.exec(node.data);
      if (m) { found.push({ node, index: m.index, word: m[0] }); break; }
    }
    if (found.length >= 10) break;
  }
  if (!found.length) return null;

  // escolhe uma das primeiras ocorrências, para não ser sempre a de cima
  const f = found[Math.floor(Math.random() * found.length)];
  const wordNode = f.node.splitText(f.index);
  wordNode.splitText(f.word.length);
  const span = el('span', 'w', f.word);
  span.dataset.orig = f.word;
  wordNode.replaceWith(span);
  return { span, to: matchCase(f.word, subs[f.word.toLowerCase()]) };
}

// Corre enquanto a pessoa lê: troca uma palavra de cada vez, e só quando
// há texto novo no ecrã (no máximo `wordsPerScreen` palavras trocadas à
// vista). Continua até à chamada de stop() — o pop-up seguinte.
export function startCorrections(story, subs) {
  const keys = Object.keys(subs).sort((a, b) => b.length - a.length);
  let stopped = !keys.length;
  const re = keys.length ? new RegExp(`\\b(${keys.map(escapeRe).join('|')})\\b`, 'i') : null;
  let active = 0;

  const machinedInView = () =>
    [...story.querySelectorAll('.w.machined, .w.scrambling')].filter(inZone).length;

  (async function loop() {
    await wait(400);
    while (!stopped && !isOver()) {
      if (!isLocked() && active < C.wordMaxActive && machinedInView() < C.wordsPerScreen) {
        const t = findWord(story, re, subs);
        if (t) {
          active++;
          swallow(t.span.textContent, t.span.getBoundingClientRect());   // a máquina come a palavra original
          scramble(t.span, t.to, { duration: C.wordDuration, symbolPhase: C.wordSymbolPhase })
            .then(() => { active--; });
        }
      }
      await wait(C.wordTick * (0.75 + Math.random() * 0.5));
    }
  })();

  return { stop: () => { stopped = true; } };
}

// =========================================================
// Pop-up 5 — "melhorar" frases inteiras, uma a uma
// =========================================================

function findSentence(story) {
  const list = [...story.querySelectorAll('.s')].filter((s) => {
    const len = s.textContent.length;
    return len > 30 && len < 260 && !s.classList.contains('machined') && !busyNode(s) && inZone(s);
  });
  return list.length ? list[Math.floor(Math.random() * Math.min(list.length, 4))] : null;
}

// O mesmo para frases inteiras: uma de cada vez, à medida que se lê,
// até à chamada de stop().
// Comprimir uma frase: ficam a primeira e a última palavra, e as do meio
// que "contam" (as compridas e com maiúscula); as curtas e as que sobram
// saem, até a frase perder cerca de um terço. A pontuação final fica.
function compress(text) {
  const trail = text.match(/\s*$/)[0];
  const ws = text.trim().split(/\s+/);
  if (ws.length < 5) return { kept: text, cut: [] };
  const target = Math.max(1, Math.round(ws.length * 0.35));
  const inner = ws.map((w, i) => ({ w, i })).slice(1, -1)
    .filter(({ w }) => !/^[A-Z‘'“"]/.test(w))
    .sort((a, b) => a.w.replace(/\W/g, '').length - b.w.replace(/\W/g, '').length + (Math.random() - 0.5) * 3);
  const drop = new Set(inner.slice(0, target).map(({ i }) => i));
  const kept = ws.filter((_, i) => !drop.has(i)).join(' ');
  return { kept: kept + (trail || ' '), cut: ws.filter((_, i) => drop.has(i)) };
}

export function startImprovements(story) {
  let stopped = false;
  let active = 0;

  const improvedInView = () =>
    [...story.querySelectorAll('.s.machined, .s.scrambling')].filter(inZone).length;

  (async function loop() {
    await wait(500);
    while (!stopped && !isOver()) {
      if (!isLocked() && active === 0 && improvedInView() < C.sentencesPerScreen) {
        const s = findSentence(story);
        if (s) {
          active++;
          s.dataset.orig = originalOf(s);
          // a frase fica mais curta: a máquina tira-lhe palavras e come-as
          const { kept, cut } = compress(s.textContent);
          if (cut.length) swallow(cut.join(' '), s.getBoundingClientRect(), { animate: 10 });
          scramble(s, kept, {
            duration: C.sentenceDuration,
            symbolPhase: C.sentenceSymbolPhase,
          }).then(() => { active--; });
        }
      }
      await wait(C.sentenceTick * (0.75 + Math.random() * 0.5));
    }
  })();

  return { stop: () => { stopped = true; } };
}
