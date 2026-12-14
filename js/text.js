// =========================================================
// TEXT — carrega, divide e desenha o texto com §
// =========================================================

import { el } from './util.js';

export async function loadStory(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Não consegui ler ${url}`);
  let raw = (await res.text()).replace(/\r\n?/g, '\n');

  const isPlaceholder = /^#PLACEHOLDER/m.test(raw);
  // linhas começadas por # são comentários
  raw = raw.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n').trim();

  // Se houver linhas em branco, são elas que separam parágrafos;
  // senão, cada quebra de linha é um parágrafo.
  const splitter = /\n\s*\n/.test(raw) ? /\n\s*\n/ : /\n/;
  let paras = raw
    .split(splitter)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  // O texto provisório é curto: repete-o para haver scroll suficiente.
  if (isPlaceholder && paras.length) {
    const base = paras.slice();
    while (countWords(paras) < 7000) paras = paras.concat(base);
  }
  return paras;
}

const countWords = (paras) => paras.join(' ').split(/\s+/).length;

export function splitSentences(paragraph) {
  const parts = paragraph.match(/[^.!?]+(?:[.!?]+['’"”)]*)+(?:\s+|$)|[^.!?]+$/g);
  return (parts || [paragraph]).map((s) => s.trim()).filter(Boolean);
}

/**
 * Estrutura gerada:
 * <div class="flow">
 *   <span class="para" data-p="0"><span class="s" data-o="0" data-p="0">…</span>…</span>
 *   <span class="para" data-p="1"><span class="sect" data-o=".." data-p="1">§</span><span class="s">…</span>…</span>
 * </div>
 * Cada .sect / .s é uma "unidade" que a fragmentação pode mover e devolver.
 */
export function renderStory(container, paras) {
  container.replaceChildren();
  const flow = el('div', 'flow');
  const paraEls = [];
  let order = 0;

  paras.forEach((text, p) => {
    const para = el('span', 'para');
    para.dataset.p = p;

    if (p > 0) {
      const sect = el('span', 'sect', '§');
      sect.dataset.o = order++;
      sect.dataset.p = p;
      para.append(sect);
    }

    splitSentences(text).forEach((sentence) => {
      const s = el('span', 's', sentence + ' ');
      s.dataset.o = order++;
      s.dataset.p = p;
      para.append(s);
    });

    flow.append(para);
    paraEls.push(para);
  });

  container.append(flow);
  return { flow, paraEls };
}
