// =========================================================
// SCRAMBLE TEXT
// 1) todas as letras viram símbolos (§@$€@€@^*)
// 2) assentam uma a uma, da esquerda para a direita, já na palavra nova,
//    com um cursor fino a marcar a posição (como no PDF, página 4)
// =========================================================

import { CONFIG } from './config.js';
import { el } from './util.js';

const SYM = CONFIG.symbols;
const randSym = () => SYM[Math.floor(Math.random() * SYM.length)];

function noise(length, template, offset = 0) {
  let out = '';
  for (let i = 0; i < length; i++) {
    const ch = template[offset + i];
    out += ch === ' ' ? ' ' : randSym();   // mantém espaços para o texto continuar a quebrar linha
  }
  return out;
}

export function scramble(node, newText, opts = {}) {
  const {
    duration = 900,       // tempo total (ms)
    symbolPhase = 300,    // tempo só em símbolos antes de começar a assentar
    delay = 0,
    refresh = 55,         // de quanto em quanto tempo os símbolos mudam (ms)
  } = opts;

  const oldText = node.textContent;
  const before = document.createTextNode('');
  const caret = el('span', 'caret');
  const after = document.createTextNode('');

  return new Promise((resolve) => {
    let start = null;
    let lastRefresh = -Infinity;
    let tail = '';

    function frame(t) {
      if (start === null) start = t;
      const e = t - start - delay;
      if (e < 0) return requestAnimationFrame(frame);

      if (!node.classList.contains('scrambling')) {
        node.classList.add('scrambling');
        node.replaceChildren(before, after);
      }

      if (e < symbolPhase) {
        // Fase 1: palavra antiga inteira em símbolos
        if (t - lastRefresh > refresh) {
          after.data = noise(oldText.length, oldText);
          lastRefresh = t;
        }
      } else {
        // Fase 2: as letras novas assentam uma a uma
        const p = Math.min(1, (e - symbolPhase) / (duration - symbolPhase));
        const revealed = Math.floor(p * newText.length);
        const len = Math.round(oldText.length + (newText.length - oldText.length) * p);
        const tailLen = Math.max(0, len - revealed);

        if (t - lastRefresh > refresh || tail.length !== tailLen) {
          tail = noise(tailLen, newText.length >= len ? newText : oldText, revealed);
          lastRefresh = t;
        }

        before.data = newText.slice(0, revealed);
        if (caret.parentNode !== node) node.insertBefore(caret, after);
        after.data = tail;

        if (p >= 1) {
          node.textContent = newText;
          node.classList.remove('scrambling');
          node.classList.add('machined');
          return resolve();
        }
      }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  });
}
