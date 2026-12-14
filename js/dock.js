// =========================================================
// DOCK — o que a máquina come cai para o fundo da página
// Já não há caixa no canto. Cada palavra que a máquina corta ou troca
// solta-se do texto e cai: sai pelo fundo do ecrã e vai juntar-se ao
// monte de palavras que está no fim da página (js/heap.js).
// (O nome do ficheiro ficou; as funções antigas da caixa não fazem nada.)
// =========================================================

import { STATE, feed } from './state.js';
import { dropWords } from './heap.js';

export function initDock() {}
export function showDock() {}
export function shakeDock() {}
export const dockEl = () => null;
export function emerge() { return Promise.resolve(); }
export function retract() { return Promise.resolve(); }

const clean = (w) => w.replace(/^[^\p{L}\p{N}'’]+|[^\p{L}\p{N}'’]+$/gu, '');

// A máquina come as palavras de um texto, a partir do sítio onde estavam.
// As que se veem caem do sítio delas; todas vão para o monte.
export function swallow(text, rect, { animate = 14 } = {}) {
  const words = text.split(/\s+/).map(clean).filter(Boolean);
  if (!words.length) return;
  feed(words, rect ? words.length : 2);
  dropWords(words, rect, { animate });
}

export const wordsEaten = () => STATE.words.length;
