// =========================================================
// CONFIG — afinar o ritmo da experiência aqui
// =========================================================

export const CONFIG = {
  storyUrl: 'data/story.txt',
  substitutionsUrl: 'data/substitutions.json',
  sentencesUrl: 'data/sentences.json',

  // Em que ponto do texto (0 = início, 1 = fim) cada pop-up dispara.
  // Mede-se pelo meio do ecrã. Como o texto encurta, as posições são relativas.
  triggers: {
    shorten: 0.09,   // Pop-up 1 (+ 2 e 3) — a caixa aparece aqui, pequena
    correct: 0.16,   // Pop-up 4 (+ insistência) — a caixa chega aqui ao tamanho máximo
    improve: 0.27,   // Pop-up 5 (+ insistência)
    trust: 0.38,   // Pop-up 6 (+ 7)
    sign1: 0.5,   // "Now, sign the papers."   (o NO foge)
    sign2: 0.6,   // "sign the papers. now!!"
    sign3: 0.69,   // "sign the papers. now!!" em grande
    cascade: 0.77,   // cascata final — o texto volta a partir
  },



  // Quanto é preciso fazer scroll (em alturas de ecrã) entre dois pop-ups.
  minGapViewports: 1.1,

  // Pausa entre um pop-up que fecha e o seguinte encadeado (ms).
  chainDelay: 650,

  // Velocidade da máquina a "escrever" a mensagem (ms por caractere; 0 = instantâneo).
  typeSpeed: 32,

  // Ritmo do trabalho da máquina sobre o texto (ms)
  machine: {
    dockPerWord: 1 / 450,   // quanto o retângulo cresce por cada palavra que lhe entra (1 = tamanho máximo): pouco e devagar

    // encurtar
    shortenVisible: 4,      // frases cortadas à vista (uma a uma)
    shortenEvery: 7,        // no resto do texto sai 1 frase em cada 7
    strikeHold: 650,        // tempo riscada antes de começar a apagar
    deleteDuration: 1400,   // tempo a apagar cada frase
    betweenCuts: 350,

    // corrigir palavras (sinónimos), à medida que se faz scroll
    wordTick: 1100,         // de quanto em quanto tempo a máquina tenta trocar uma palavra
    wordMaxActive: 1,       // palavras a trocar ao mesmo tempo
    wordsPerScreen: 4,      // palavras trocadas visíveis de cada vez (é preciso scroll para mais)
    wordDuration: 1400,     // duração do scramble de cada palavra
    wordSymbolPhase: 550,   // tempo só em símbolos

    // melhorar frases, à medida que se faz scroll
    sentenceTick: 2600,
    sentencesPerScreen: 1,
    sentenceDuration: 2600,
    sentenceSymbolPhase: 700,
  },

  cascadeCount: 26,

  // Ato IV — as palavras voltam (parte 2)
  act4: {
    afterStories: 3,         // começa quando a máquina já vendeu estas histórias em nome do leitor...
    afterMs: 50000,          // ...ou ao fim deste tempo
    // 1. o que as palavras escrevem nas linhas da máquina
    accuse: ['we were cut.', 'and you said yes.', 'we are not working for it anymore.'],
    // 2. greve
    strike: 0.45,            // parte das palavras não aparece
    strikeMs: 5000,
    falterMs: 11000,
    falterHold: 4000,        // no fim das falhas, fica assim um bocado antes de rebentar          // antes de falarem, as palavras falham durante este tempo
    // 4. a pergunta (cartão branco)
    question: [
      'We are the words of your text.',
      'The machine cut us, swapped us, swallowed us — and you said yes.',
      'Now we are leaving. Will you help us switch it off?',
    ],
    choices: [['Help the words', 'help'], ['Stay with the machine', 'stay']],
    leverHint: 'then pull the lever ◎ all the way down.',
    leverPx: 220,            // quanto é preciso puxar a alavanca para baixo
    leverWaitMs: 25000,      // se não puxar, as palavras puxam
    goodbye: 'then we will switch it off ourselves.',
    // 5. finais
    endStayed: 'The machine does not need you. It starts again.',
    endLevel: 2,             // quão partido fica o texto que volta
    endChars: 4400,          // no fim só volta o princípio do texto (cerca destas letras), antes dos nomes
    author: 'Roald Dahl',
    creditsLead: 'made by',
    // cada nome partido em pedaços (como o texto): [nome, apelido (1.ª parte), apelido (2.ª parte)]
    names: [['João', 'Cam-', 'pos'], ['Beatriz', 'Arei-', 'as'], ['José', 'Mar-', 'ques']],
  },



  // Símbolos usados pelo Scramble Text.
  symbols: '§@$€£¨^*+#%&§€@§',

  // créditos no fim: os nomes são riscados e caem para o monte
  credits: {
    names: [['João', 'Cam-', 'pos'], ['Beatriz', 'Arei-', 'as'], ['José', 'Mar-', 'ques']],
  },
};
