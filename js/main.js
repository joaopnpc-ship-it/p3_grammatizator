// =========================================================
// MAIN — arranque
// =========================================================

import { CONFIG } from './config.js';
import { loadStory, renderStory } from './text.js';
import { initFracture } from './fracture.js';
import { startFlow } from './flow.js';
import { initDock } from './dock.js';
import { initWrap } from './wrap.js';
import { initHeap, initWall, initCredits, setFiller, darkness } from './heap.js';

async function fetchJSON(url, fallback) {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : fallback;
  } catch {
    return fallback;
  }
}

// abre sempre no início (o navegador não repõe a posição de scroll da última visita)
// (também dentro de um iframe, com o Live Server ou ao voltar atrás no histórico)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
const toTop = () => {
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  window.scrollTo(0, 0);
};
let touched = false;                       // se a pessoa já começou a ler, não a puxamos para cima
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) =>
  addEventListener(t, () => { touched = true; }, { once: true, passive: true }));
const resetTop = () => { if (!touched) toTop(); };
toTop();
addEventListener('DOMContentLoaded', resetTop);
addEventListener('load', () => { resetTop(); setTimeout(resetTop, 60); setTimeout(resetTop, 400); });
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); else resetTop(); });
// Nos primeiros segundos, qualquer scroll que não venha da pessoa (o navegador ou o
// visualizador a repor a posição antiga) é desfeito: abre sempre no título.
const openedAt = performance.now();
addEventListener('scroll', () => {
  if (!touched && performance.now() - openedAt < 3500 && window.scrollY > 0) toTop();
}, { passive: true });

// O fundo muda com o scroll: papel bege muito suave no início,
// cinzento muito claro a meio do texto, cinzento no monte, e depois do
// monte escurece até ficar tudo preto (aí aparece o título e o autor).
const BEIGE = [243, 238, 226], LIGHT = [236, 236, 233], GREY = [205, 205, 201], HEAP = [150, 150, 146], BLACK = [0, 0, 0];
const SIGNED = [166, 166, 162];                       // o cinzento a que o fundo vai quando se assina
const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * Math.max(0, Math.min(1, t))));
const docTop = (id) => { const e = document.getElementById(id) || document.querySelector(id); return e ? e.getBoundingClientRect().top + scrollY : Infinity; };
function paperNow() {
  const y = scrollY, vh = innerHeight;
  const credits = docTop('credits'), heap = docTop('heap');
  if (y < credits - vh) {
    const t = y / Math.max(1, credits - vh);
    return t < 0.6 ? mix(BEIGE, LIGHT, t / 0.6) : mix(LIGHT, GREY, (t - 0.6) / 0.4);
  }
  if (y < heap) return mix(GREY, HEAP, (y - (credits - vh)) / Math.max(1, heap - (credits - vh)));
  return mix(HEAP, BLACK, darkness(y, heap, vh));
}
// quando se assina, o fundo passa logo (devagar) a um cinzento mais carregado
let signedT = 0;
addEventListener('gz-signed', () => {
  const t0 = performance.now();
  const tick = (now) => {
    signedT = Math.min(1, (now - t0) / 2200);
    updatePaper();
    if (signedT < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
let paperQueued = false;
function updatePaper() {
  paperQueued = false;
  let [r, g, b] = paperNow();
  if (signedT > 0) {                                  // a máquina ganhou: o fundo fica mesmo mais cinzento
    const k = signedT * signedT * (3 - 2 * signedT);
    [r, g, b] = [r, g, b].map((v, i) => (v > SIGNED[i] ? Math.round(v + (SIGNED[i] - v) * k) : v));
  }
  document.documentElement.style.setProperty('--paper', `rgb(${r}, ${g}, ${b})`);
}
addEventListener('scroll', () => { if (!paperQueued) { paperQueued = true; requestAnimationFrame(updatePaper); } }, { passive: true });
addEventListener('resize', updatePaper);
updatePaper();

async function boot() {
  const story = document.getElementById('story');
  initDock();

  // o texto entra quando se faz scroll a partir do ecrã inicial
  new IntersectionObserver((entries, obs) => {
    if (entries.some((e) => e.isIntersecting)) {
      story.classList.add('in');
      obs.disconnect();
    }
  }, { threshold: 0.02 }).observe(story);

  try {
    const [paras, substitutions, sentences] = await Promise.all([
      loadStory(CONFIG.storyUrl),
      fetchJSON(CONFIG.substitutionsUrl, {}),
      fetchJSON(CONFIG.sentencesUrl, []),
    ]);

    const { flow, paraEls } = renderStory(story, paras);
    initFracture(story, flow, paraEls);
    initWrap(flow);
    setFiller(paras.join(' '));          // restos do texto, para o monte
    initCredits(document.getElementById('credits'));
    initHeap(document.getElementById('heap'));
    initWall(document.getElementById('wall'));
    // o título e o autor aparecem no preto, no fim
    new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { document.getElementById('endtitle').classList.add('on'); o.disconnect(); } }, { threshold: 0.6 })
      .observe(document.getElementById('endtitle'));
    resetTop();                          // o texto já está desenhado: começar mesmo no início
    startFlow({ story, substitutions, sentences });
  } catch (err) {
    console.error(err);
    story.innerHTML =
      '<p class="load-error">Não foi possível carregar data/story.txt.<br>' +
      'Abre o projeto com o Live Server (VS Code) em vez de abrir o index.html diretamente.</p>';
    story.classList.add('in');
  }
}

boot();
