# The Great Automatic Grammatizator — versão contínua

Peça web interativa a partir do conto de Roald Dahl (1954). Um só scroll, do título ao monte de palavras.
HTML/CSS/JS sem bibliotecas; abre-se com o Live Server (VS Code).

## O percurso

1. **Título** centrado, em baixo, sobre papel bege muito suave. O fundo muda com o scroll: bege → cinzento muito claro → cinzento mais escuro no fim (`STOPS` em `js/main.js`).
2. **O texto** (serifado; quando se assina, a máquina ganha e o fundo fica logo bem mais cinzento) é editado pelos pop-ups pretos da máquina: encurtar, trocar palavras, comprimir frases, "Don't you trust the machine?", "sign the papers".
3. **Os pop-ups em que se é obrigado a aceitar** (só OK, ou com um NO que foge, e a cascata) **partem o texto um pouco mais, só nas pontas**, depois do clique (`js/crumble.js`): o texto fica na coluna e lê-se sempre; as margens vão sendo roídas (mordidas aos degraus nas pontas das linhas, cada vez mais e um pouco mais fundas) e algumas palavras soltam-se e caem pelo ecrã abaixo, deixando o espaço vazio.
4. **Don't you trust the machine?** — NO: o texto parte mesmo, em fragmentos espalhados, e fica partido.
5. **Sign the papers**: os pedidos estão espalhados pelo texto (`triggers` em `js/config.js`); cada NO parte mais. A cascata final rebenta a partir do centro, a acelerar, e ao YES os pop-ups voam para fora. YES → os pop-ups saem, o texto **volta ao normal** (ainda serifado, vê-se) e depois, frase a frase, passa a **letra de máquina** (mono). O texto continua até ao fim.
6. **Créditos**: "made by João Campos, Beatriz Areias, José Marques" — os nomes são riscados devagar, um a um, e caem palavra a palavra. Bem mais abaixo aparece "made by: The Great Automatic Grammatizator".
7. **O monte** (`js/heap.js`): tudo o que caiu forma um monte de areia feito de **palavras** (física de areia: cada palavra escorrega até ao ângulo de repouso e deita-se na encosta). Depois de riscados, cada nome parte-se ao meio (o nome vai para a esquerda, o apelido para a direita) e depois cai e ficam metidos no monte, deitados na encosta, a negrito e sem contorno. Continuam a cair palavras: soltam-se do fim do texto e caem pela página abaixo até ao monte (quem está no monte vê-as chegar de cima; quem sobe vê-as sair do texto).
8. **Fim**: depois do monte, ao descer, há cada vez mais texto (`initWall`, em `js/heap.js`; o chão do monte ondula e o texto vai-se fechando e escurecendo devagar, sem arestas) e o fundo escurece até o texto ocupar o ecrã todo; só então aparece, em letra normal (sem itálico), "The Great Automatic Grammatizator — Roald Dahl".

## Ficheiros

- `js/flow.js` — a sequência de pop-ups (cada `ask` parte o texto um pouco mais)
- `js/crumble.js` — partir aos poucos e fazer cair palavras; `restoreAll` quando se assina
- `js/heap.js` — palavras a cair, créditos, monte de areia
- `js/effects.js`, `js/scramble.js`, `js/popup.js`, `js/cascade.js` — os efeitos e os pop-ups da máquina
- `js/dock.js` — o que a máquina come cai para o monte (já não há caixa)
- `css/acts.css` — estilos (no fim: versão contínua, créditos, monte)
