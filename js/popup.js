// =========================================================
// POPUP — as caixas pretas da máquina
// =========================================================

import { CONFIG } from './config.js';
import { el, lockScroll, unlockScroll, wait } from './util.js';

const root = () => document.getElementById('machine-root');

// Atalhos para os botões
export const NO = { label: 'NO', value: 'no' };
export const YES = { label: 'YES', value: 'yes' };
export const NO_FADED = { ...NO, style: 'faded' };
export const OK = { label: 'OK', value: 'yes' };
export const NO_FLEE = { ...NO, flee: true };       // foge um pouco do rato, mas deixa-se apanhar
export const NO_FAINT = { ...NO, style: 'faint' };
export const NO_WHISPER = { ...NO, style: 'whisper' };
export const NO_GHOST = { ...NO, style: 'ghost' };

function typewrite(node, text, speed) {
  if (!speed) { node.textContent = text; return Promise.resolve(); }
  return new Promise((resolve) => {
    let start = null;
    function frame(t) {
      if (start === null) start = t;
      const n = Math.min(text.length, Math.floor((t - start) / speed) + 1);
      node.textContent = text.slice(0, n);
      if (n >= text.length) return resolve();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}

/**
 * Mostra um pop-up e devolve uma Promise com o valor do botão clicado ('yes' | 'no').
 * @param {object} o
 * @param {string} o.text      mensagem (\n para mudar de linha)
 * @param {Array}  o.buttons   [NO, YES] por defeito
 * @param {string} o.variant   '' | 'big' | 'huge'
 */
export function showPopup({ text, buttons = [NO, YES], variant = '', typeSpeed = CONFIG.typeSpeed, angryOn = null } = {}) {
  return new Promise((resolve) => {
    lockScroll();

    const veil = el('div', 'machine-veil');
    const box = el('div', `machine-popup ${variant}`.trim());
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', text.replace(/\n/g, ' '));

    const msg = el('p', 'machine-msg');
    const actions = el('div', 'machine-actions');

    buttons.forEach((b) => {
      const btn = el('button', `machine-btn ${b.style || ''}`.trim(), b.label);
      btn.type = 'button';
      if (b.style === 'ghost') {
        btn.tabIndex = -1;
        btn.setAttribute('aria-hidden', 'true');
      }
      if (b.flee) {
        // foge sempre que o rato lhe chega, mas pouco (menos do que a largura do botão):
        // o cursor continua em cima dele, por isso dá sempre para clicar
        let ox = 0, oy = 0;
        btn.style.transition = 'transform .22s ease-out';
        btn.addEventListener('mouseenter', () => {
          if (!box.classList.contains('ready')) return;
          ox = Math.max(-150, Math.min(20, ox - (12 + Math.random() * 16) * (Math.random() < 0.8 ? 1 : -1)));
          oy = Math.max(-10, Math.min(10, oy + (Math.random() - 0.5) * 12));
          btn.style.transform = `translate(${ox.toFixed(0)}px, ${oy.toFixed(0)}px)`;
        });
      }
      btn.addEventListener('click', async () => {
        if (!box.classList.contains('ready') || box.classList.contains('closing')) return;
        box.classList.add('closing');
        // a máquina não gostou da resposta: o pop-up treme antes de fechar
        if (angryOn === b.value) {
          box.classList.add('angry');
          await wait(520);
        }
        veil.remove();                               // desaparece, sem animação
        box.remove();
        unlockScroll();
        resolve(b.value);
      });
      actions.append(btn);
    });

    box.append(msg, actions);
    root().append(veil, box);

    // o pop-up aparece, simplesmente
    typewrite(msg, text, typeSpeed).then(() => {
      box.classList.add('ready');
      const live = [...actions.querySelectorAll('.machine-btn:not(.ghost)')];
      live[live.length - 1]?.focus({ preventScroll: true });
    });
  });
}

// O ecrã pisca a preto duas vezes e tudo abana: a máquina está chateada.
export async function rage() {
  const flash = el('div', 'rage-flash');
  document.getElementById('machine-root').append(flash);
  document.body.classList.add('rage');
  for (let i = 0; i < 2; i++) {
    flash.classList.add('on'); await wait(70);
    flash.classList.remove('on'); await wait(90);
  }
  flash.remove();
  setTimeout(() => document.body.classList.remove('rage'), 700);
}
