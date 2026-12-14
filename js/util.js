// =========================================================
// UTIL — pequenas ferramentas partilhadas
// =========================================================

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function el(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// Aleatório com semente (mulberry32): o mesmo nível de fragmentação
// produz sempre o mesmo desenho.
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = (min, max) => min + Math.random() * (max - min);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function inView(node, from = 0, to = window.innerHeight) {
  const r = node.getBoundingClientRect();
  return r.bottom > from && r.top < to && (r.width > 0 || r.height > 0);
}

// ---------- bloqueio de scroll enquanto a máquina fala ----------

let locks = 0;
const block = (e) => { if (locks > 0) e.preventDefault(); };
const blockKeys = (e) => {
  if (locks > 0 && [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
    if (!(e.target instanceof HTMLButtonElement && e.key === ' ')) e.preventDefault();
  }
};
window.addEventListener('wheel', block, { passive: false });
window.addEventListener('touchmove', block, { passive: false });
window.addEventListener('keydown', blockKeys);

export const isLocked = () => locks > 0;
export const isOver = () => {
  const c = document.documentElement.classList;
  return c.contains('void') || c.contains('p2');
};

// Entre a parte 1 e a parte 2: tudo o que estava bloqueado é libertado.
export function resetLocks() {
  locks = 0;
  document.documentElement.classList.remove('locked');
}

export function lockScroll() {
  locks++;
  document.documentElement.classList.add('locked');
}

export function unlockScroll() {
  locks = Math.max(0, locks - 1);
  if (locks === 0 && !document.documentElement.classList.contains('void')) {
    document.documentElement.classList.remove('locked');
  }
}
