// =========================================================
// STATE — a memória da peça
// words : as palavras que a máquina comeu, pela ordem em que as comeu.
//         Vivem dentro da caixa preta, fazem-na engordar e, no fim,
//         rebentam com ela.
// =========================================================

export const STATE = {
  signedAt: null,     // a hora a que a pessoa assinou (aparece no contrato da parte 2)
  words: [],
  weight: 0,          // o peso que faz a caixa crescer (os cortes fora de vista pesam menos)
  helped: null,       // no fim: a pessoa foi com as palavras?
};

// A caixa preta engorda: fica maior e ganha volume (uma extrusão em degraus,
// como um bloco visto em perspetiva). Tudo vive em variáveis CSS.
export function feed(words, weight = words.length) {
  STATE.words.push(...words);
  STATE.weight += weight;
}

// O tamanho da caixa (0 = pequena, 1 = máximo). Só cresce quando lhe entram palavras.
export function grow(t) {
  t = Math.max(0, Math.min(1, t));
  const vw = window.innerWidth;
  const narrow = vw < 760;
  // um retângulo que cresce pouco: nota-se, mas não toma conta do ecrã
  const w0 = narrow ? 96 : 120, h0 = narrow ? 64 : 78;
  const w1 = narrow ? Math.min(190, 0.5 * vw) : 250, h1 = narrow ? 120 : 160;
  const root = document.documentElement.style;
  root.setProperty('--dock-w', `${Math.round(w0 + t * (w1 - w0))}px`);
  root.setProperty('--dock-h', `${Math.round(h0 + t * (h1 - h0))}px`);
  root.setProperty('--girth', '1');
}

// o texto que a máquina tem lá dentro (as últimas palavras ficam à vista)
export const belly = (max = 1400) => STATE.words.slice(-max).join(' ');
