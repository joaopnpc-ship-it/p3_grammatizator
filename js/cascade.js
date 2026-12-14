// =========================================================
// CASCADE — os pop-ups multiplicam-se até cobrir o ecrã,
// depois o último YES apaga tudo.
// =========================================================

import { CONFIG } from './config.js';
import { el, lockScroll, unlockScroll, pick, rand, wait } from './util.js';

const MESSAGES = ['sign the papers', 'sign the papers, Now!!', 'sign the papers, Now!!'];

export function runCascade() {
  return new Promise(async (resolve) => {
    lockScroll();
    const layer = el('div', 'cascade-layer');
    document.getElementById('machine-root').append(layer);

    let ready = false;
    let done = false;

    // grelha 4 x 8 baralhada (células compridas: os pop-ups são retângulos
    // deitados, como os outros); cada pop-up é maior do que a sua célula,
    // por isso quando aparecem todos o ecrã fica mesmo todo coberto
    const cols = 4, rows = 8;
    let cells = [];
    // a partir do centro para fora (com algum acaso): os pop-ups rebentam do meio
    const refill = () => {
      cells = [];
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) cells.push([c, r]);
      const d = ([c, r]) => Math.hypot((c + 0.5) / cols - 0.5, ((r + 0.5) / rows - 0.5) * 0.6) + Math.random() * 0.18;
      cells.sort((a, b) => d(b) - d(a));               // pop() tira primeiro os do centro
    };
    refill();

    // Só se pode responder depois de os pop-ups aparecerem todos, um a um.
    // O YES fecha a cascata; quem chama trata da passagem para o preto.
    // Ao YES, os pop-ups desaparecem (depressa, um a um) e o scroll volta.
    const onYes = async () => {
      if (done || !ready) return;
      done = true;
      // rebentam para fora: cada um voa a partir do centro e desaparece
      const vw = innerWidth, vh = innerHeight;
      const anims = [...layer.querySelectorAll('.machine-popup')].map((b) => {
        const r = b.getBoundingClientRect();
        const dx = r.left + r.width / 2 - vw / 2, dy = r.top + r.height / 2 - vh / 2;
        const dist = Math.hypot(dx, dy) / Math.hypot(vw / 2, vh / 2);
        return b.animate([
          { opacity: 1, translate: '0px 0px', rotate: '0deg' },
          { opacity: 0, translate: `${(dx * 0.7).toFixed(0)}px ${(dy * 0.7).toFixed(0)}px`, rotate: `${((Math.random() - 0.5) * 14).toFixed(1)}deg` },
        ], { duration: 700, delay: dist * 260, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' }).finished;
      });
      await Promise.all(anims);
      layer.remove();
      unlockScroll();
      resolve();
    };

    function spawn(final = false) {
      if (!cells.length) refill();
      const vw = window.innerWidth, vh = window.innerHeight;
      const box = el('div', 'machine-popup cascade');

      const msg = el('p', 'machine-msg', final ? 'sign the papers, Now!!' : pick(MESSAGES));
      const actions = el('div', 'machine-actions');
      const yes = el('button', 'machine-btn', 'YES');
      yes.type = 'button';
      yes.addEventListener('click', onYes);
      actions.append(yes);               // já não há NO
      box.append(msg, actions);

      if (final) {
        box.classList.add('final', 'huge');
        box.style.left = '50%';
        box.style.top = '50%';
        box.style.setProperty('--fs', 'clamp(30px, 3.6vw, 46px)');
      } else {
        const [c, r] = cells.pop();
        const cw = vw / cols, ch = vh / rows;
        const w = cw * rand(1.45, 1.9), h = ch * rand(1.4, 1.7);
        const cx = (c + 0.5) * cw + rand(-cw * 0.2, cw * 0.2);
        const cy = (r + 0.5) * ch + rand(-ch * 0.2, ch * 0.2);
        box.style.width = `${w}px`;
        box.style.minHeight = `${h}px`;
        box.style.left = `${cx - w / 2}px`;
        box.style.top = `${cy - h / 2}px`;
        box.style.setProperty('--fs', `${Math.round(rand(17, 24))}px`);
      }

      layer.append(box);
      // aparece num impulso curto, a sair do centro do ecrã para o seu sítio
      const r = box.getBoundingClientRect();
      const dx = (vw / 2 - (r.left + r.width / 2)) * 0.12, dy = (vh / 2 - (r.top + r.height / 2)) * 0.12;
      box.animate([
        { opacity: 0, scale: final ? 0.9 : 0.82, translate: final ? '0px 0px' : `${dx.toFixed(0)}px ${dy.toFixed(0)}px` },
        { opacity: 1, scale: 1, translate: '0px 0px' },
      ], { duration: final ? 420 : 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }

    // um a um, a acelerar suavemente (curva, não degraus)
    const count = Math.max(CONFIG.cascadeCount, cols * rows + 6);   // todas as células e mais algumas
    for (let i = 0; i < count; i++) {
      spawn();
      await wait(55 + 430 * Math.pow(1 - i / count, 1.8));
    }
    await wait(250);
    spawn(true);
    await wait(700);
    // agora sim: os botões aparecem em todos
    layer.querySelectorAll('.machine-popup').forEach((b) => b.classList.add('ready'));
    ready = true;
    layer.querySelector('.final .machine-btn')?.focus({ preventScroll: true });
  });
}

export function blackout() {
  const root = document.getElementById('machine-root');
  root.replaceChildren(el('div', 'blackout'));
  document.documentElement.classList.add('void', 'locked');
}

// ---------------------------------------------------------
// A passagem para o preto: um véu preto sobe devagar por cima de tudo
// (ease-in-out, sem cortes), depois o resto apaga-se por baixo.
// ---------------------------------------------------------
export function fadeToBlack(duration = 2400) {
  const veil = el('div', 'fade-black');
  document.body.append(veil);
  return veil.animate([{ opacity: 0 }, { opacity: 1 }],
    { duration, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).finished
    .then(() => { document.body.style.background = '#000'; setTimeout(() => veil.remove(), 250); });
}
