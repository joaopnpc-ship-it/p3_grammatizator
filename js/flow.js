// =========================================================
// FLOW — a árvore de decisão dos pop-ups, ligada ao scroll
// =========================================================

import { CONFIG } from './config.js';
import { showPopup, rage, NO, YES, OK, NO_FLEE } from './popup.js';
import { shorten, startCorrections, startImprovements } from './effects.js';
import { setFracture, getLevel } from './fracture.js';
import { runCascade } from './cascade.js';
import { STATE } from './state.js';
import { crumble, restoreAll } from './crumble.js';
import { wait, lockScroll, unlockScroll } from './util.js';

const T = CONFIG.triggers;

export function startFlow({ story, substitutions, sentences }) {
  const between = () => wait(CONFIG.chainDelay);

  // O texto só parte (e só caem palavras) quando a pessoa é obrigada a
  // aceitar: pop-ups com um único botão (OK), ou com um NO que foge.
  // Parte depois do clique, não quando o pop-up aparece.
  const forced = (opts) => {
    const b = opts.buttons;
    return b && (b.length === 1 || b.some((x) => x.flee));
  };
  const ask = async (opts) => {
    const a = await showPopup(opts);
    if (forced(opts)) crumble(story);
    return a;
  };

  // A máquina chateia-se: o pop-up treme, o ecrã pisca, a página racha mais.
  // Aqui o texto parte mesmo, em fragmentos espalhados (como antes), e fica partido.
  async function breakInAnger() {
    const fury = rage();
    await wait(80);
    setFracture(Math.max(getLevel(), 6));
    crumble(story, { words: 14 });
    await fury;
  }

  // Regra geral: dizer NO nunca evita um efeito. Ou a máquina insiste,
  // ou faz na mesma, sem pedir. Assim todos os caminhos passam por tudo:
  // encurtar · corrigir palavras · melhorar frases · partir o texto.
  //
  // Cada passo devolve { chain: true } quando o seguinte deve abrir já,
  // sem esperar por mais scroll.
  // efeitos que correm enquanto se lê e param no pop-up seguinte
  let corrections = null;
  let improvements = null;

  const steps = [
    {
      // Pop-up 1 → 2 → 3 : o texto acaba sempre encurtado
      at: T.shorten,
      run: async () => {
        const cut = () => shorten(story);
        const a1 = await ask({ text: 'This text is too long...\nLet the machine shorten it for you!' });
        if (a1 === 'yes') { await cut(); return; }

        await between();
        const a2 = await ask({ text: 'Are you sure???' });
        if (a2 === 'no') { await cut(); return; }

        await between();
        await ask({ text: 'Think again', buttons: [OK] });
        await cut();
      },
    },
    {
      // Pop-up 4 — sinónimos. NO não chega: a máquina insiste até já não dar para recusar.
      // Depois troca palavras à medida que se faz scroll, até ao pop-up seguinte.
      at: T.correct,
      run: async () => {
        const a1 = await ask({ text: 'Let the machine choose better words.' });
        if (a1 === 'no') {
          await between();
          const a2 = await ask({ text: 'So many weak words...\nLet the machine replace just a few?' });
          if (a2 === 'no') {
            await between();
            await ask({ text: 'The machine knows better.', buttons: [OK] });
          }
        }
        corrections = startCorrections(story, substitutions);
      },
    },
    {
      // Pop-up 5 — frases. A mesma insistência; corre até ao pop-up seguinte.
      at: T.improve,
      run: async () => {
        corrections?.stop();
        const a1 = await ask({ text: 'Do you want to improve your text?\nThe machine can do that for you!' });
        if (a1 === 'no') {
          await between();
          const a2 = await ask({ text: 'Readers prefer the improved version.\nAre you sure you want to keep yours?' });
          if (a2 === 'yes') {
            await between();
            await ask({ text: 'Your version has been archived.', buttons: [OK] });
          }
        }
        improvements = startImprovements(story, sentences);
      },
    },
    {
      // Pop-up 6 — NO: a máquina chateia-se e parte a página. E fica partida.
      at: T.trust,
      run: async () => {
        improvements?.stop();
        const a6 = await ask({ text: "Don't you trust the machine?", angryOn: 'no' });
        if (a6 === 'yes') return;
        await breakInAnger();
      },
    },
    // Os últimos pedidos. YES: assinou — o texto volta ao normal, em letra de
    // máquina, e continua até ao fim. NO: a cena continua mais abaixo, e o
    // texto parte-se mais a cada pedido.
    {
      at: T.sign1,
      run: async () => {
        const a = await ask({ text: 'Now, sign the papers.', buttons: [NO_FLEE, YES] });
        if (a === 'yes') { await signed(); return { end: true }; }
      },
    },
    {
      at: T.sign2,
      run: async () => {
        const a = await ask({ text: 'sign the papers. Now!!', buttons: [NO, YES], variant: 'big' });
        if (a === 'yes') { await signed(); return { end: true }; }
      },
    },
    {
      at: T.sign3,
      run: async () => {
        const a = await ask({ text: 'sign the papers. Now!!', buttons: [NO, YES], variant: 'huge', typeSpeed: 14 });
        if (a === 'yes') { await signed(); return { end: true }; }
      },
    },
    {
      // Cascata: a página volta a partir, os pop-ups aparecem um a um até
      // encherem o ecrã todo, e só no fim se pode responder (YES).
      at: T.cascade,
      run: async () => {
        const cascade = runCascade();
        await wait(300);
        const fury = rage();
        await wait(80);
        setFracture(Math.max(getLevel(), 8));
        crumble(story, { extraLevels: 1, words: 30 });
        await fury;
        await cascade;                               // YES
        await signed({ cascade: true });
        return { end: true };
      },
    },
  ];

  // Assinou: o texto volta ao normal — mas já é da máquina: passa a letra
  // de máquina. Continua até ao fim, sem mais pedidos.
  // Primeiro os pop-ups saem e o texto volta, ainda serifado — vê-se;
  // depois, frase a frase, de cima para baixo, passa a letra de máquina.
  async function signed() {
    STATE.signedAt = new Date();
    lockScroll();
    await wait(500);
    restoreAll(story);
    dispatchEvent(new Event('gz-signed'));          // o fundo fica logo um pouco mais cinzento
    await wait(1100);
    await toMachineType(story);
    story.classList.add('mech');
    document.documentElement.classList.add('signed');
    unlockScroll();
  }

  async function toMachineType(story) {
    const units = [...story.querySelectorAll('.para > .s, .para > .sect, .para > .scar')];
    const h = innerHeight;
    const visible = units.filter((u) => { const r = u.getBoundingClientRect(); return r.bottom > -h * 0.2 && r.top < h * 1.2; });
    for (const u of visible) {
      u.classList.add('to-mech');
      await wait(70);
    }
    await wait(300);
  }

  // ---------- motor ----------

  let index = 0;
  let busy = false;
  let lastY = null;

  const progress = () => {
    const r = story.getBoundingClientRect();
    return (window.innerHeight * 0.5 - r.top) / r.height;
  };

  const atBottom = () =>
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;

  // posição de scroll em que o meio do ecrã fica no ponto `p` do texto
  const scrollFor = (p) => {
    const r = story.getBoundingClientRect();
    const top = r.top + window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(max, top + p * r.height - window.innerHeight * 0.5));
  };

  async function tick() {
    if (busy || index >= steps.length) return;
    // nada acontece antes de a pessoa começar a ler (o texto ainda não entrou no ecrã)
    // e a primeira pergunta só vem depois de se ler um pouco (o início é calmo)
    if (!story.classList.contains('in') || window.scrollY < window.innerHeight * 1.6) return;
    // No fundo da página (o texto partido em colunas fica mais curto),
    // a máquina não espera: continua sozinha.
    const bottom = atBottom();
    if (!bottom && progress() < steps[index].at) return;
    if (!bottom && lastY !== null && Math.abs(window.scrollY - lastY) < window.innerHeight * CONFIG.minGapViewports) return;
    if (bottom && lastY !== null && performance.now() - lastClose < 900) return;

    busy = true;

    // Quem rolou depressa e passou à frente é puxado de volta pela máquina
    // até ao sítio do pop-up — assim há sempre texto à volta.
    const target = scrollFor(steps[index].at);
    if (window.scrollY - target > window.innerHeight * 0.6) {
      lockScroll();
      window.scrollTo({ top: target, behavior: 'smooth' });
      await wait(900);
      unlockScroll();
    }

    let result = await steps[index++].run();
    while (result?.chain && index < steps.length) {
      await between();
      result = await steps[index++].run();
    }
    if (result?.end) { index = steps.length; return; }   // assinou: a parte 1 acabou
    lastY = window.scrollY;
    lastClose = performance.now();
    busy = false;
  }

  let lastClose = 0;
  setInterval(tick, 400);

  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; tick(); });
  }, { passive: true });
}
