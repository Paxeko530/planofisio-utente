/* Plano de exercícios em casa por níveis (Apêndice C do projeto Respirar em Comunidade).
   Rascunho para teste: o conteúdo clínico deve ser revisto pelo fisioterapeuta antes de uso com utentes. */
(function (raiz, fabrica) {
  const m = fabrica();
  if (typeof module === "object" && module.exports) module.exports = m;
  else raiz.RPlano = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Cada exercício: bloco, ícone, figura (de figuras-dados.js, ou "respirar"), e a dose para os níveis 1, 2 e 3. */
  /* Os 8 blocos e as doses dos níveis 1, 2 e 3 são os da tabela do Apêndice C, à letra («Igual» = como no nível anterior).
     «como» explica o exercício em linguagem simples; «dica» junta as precauções do manual da DGS (Tabelas 2 a 5). */
  const EXERCICIOS = [
    { id: "aquecer", bloco: "Aquecimento (10 min)", icone: "🔥", figura: "peso",
      nome: "Aquecimento",
      niveis: [
        "Marcha no lugar, rotações dos ombros e tornozelos, respiração com lábios semicerrados.",
        "Igual, com elevação dos joelhos: marcha no lugar a levantar os joelhos, rotações dos ombros e tornozelos, respiração com lábios semicerrados.",
        "Igual, com marcha rápida no corredor ou na rua, rotações dos ombros e tornozelos, respiração com lábios semicerrados.",
      ],
      como: "10 minutos, devagar. A falta de ar deve ficar baixa (3 ou menos).",
      dica: "Tenha uma cadeira por perto, água e o broncodilatador de alívio." },
    { id: "marcha", bloco: "Marcha", icone: "🚶", figura: "tandem",
      nome: "Marcha",
      niveis: [
        "3–4 blocos de 5 min com 1–2 min de pausa; percurso verde.",
        "2 blocos de 10–15 min; percurso verde ou amarelo.",
        "20–30 min contínuos; percurso amarelo ou vermelho.",
      ],
      como: "Caminhe em casa, no corredor ou nos percursos da sua terra.",
      dica: "A falta de ar deve ficar entre 4 e 6: consegue falar, mas não cantar. Abaixo de 3, ande um pouco mais depressa. Se usa oxigénio, use o débito que o médico receitou." },
    { id: "sentar", bloco: "Força", icone: "🪑", figura: "sentar",
      nome: "Sentar e levantar da cadeira",
      niveis: ["2 séries × 8, com apoio das mãos.", "3 séries × 10, sem apoio.", "3 séries × 12, com peso nas mãos (garrafas de água)."],
      como: "Cadeira firme, sem braços e sem rodas, encostada à parede. Levante-se e sente-se devagar.",
      dica: "Sopre ao levantar. Nunca prenda a respiração (sem manobra de Valsalva). Descanse 1 a 2 minutos entre séries." },
    { id: "degrau", bloco: "Força", icone: "🪜", figura: "degrau",
      nome: "Subir degrau",
      niveis: ["2 séries × 8 cada perna, com corrimão.", "3 séries × 10 cada perna.", "3 séries × 12 cada perna, degrau mais alto."],
      como: "De frente para o degrau, suba com uma perna e depois com a outra; desça pela mesma ordem.",
      dica: "Use sempre o corrimão ou a parede para se equilibrar. Sopre ao subir." },
    { id: "bracos", bloco: "Força", icone: "💪", figura: "saco",
      nome: "Braços com banda elástica ou garrafas de água",
      niveis: ["2 séries × 8, banda leve ou garrafa de 0,5 L.", "3 séries × 10, banda média ou 1 L.", "3 séries × 12, banda forte ou 1,5 L."],
      como: "Três movimentos: remada (puxar os cotovelos para trás), elevação lateral (levantar os braços para os lados até aos ombros) e flexão do cotovelo (dobrar os cotovelos).",
      dica: "Sopre no momento da força e não prenda a respiração. Costas direitas." },
    { id: "equilibrio", bloco: "Equilíbrio", icone: "⚖️", figura: "unipodal",
      nome: "Equilíbrio",
      niveis: [
        "Apoio num pé com as mãos na cadeira, 3 × 10 s.",
        "Sem mãos, 3 × 20 s; marcha em linha.",
        "Olhos fechados com apoio próximo; marcha em linha para trás.",
      ],
      como: "Apoio num pé: fique só num pé, depois no outro. Marcha em linha: ande pondo o calcanhar encostado à ponta do outro pé.",
      dica: "Tenha sempre a cadeira ou a bancada ao lado. A dificuldade aumenta tirando o apoio, nunca correndo riscos." },
    { id: "respirar", bloco: "Respiração (5–10 min)", icone: "🌬️", figura: "respirar",
      nome: "Respiração",
      niveis: [
        "Respiração diafragmática deitado ou sentado; lábios semicerrados.",
        "Igual, sentado e de pé (respiração diafragmática e lábios semicerrados); expansão torácica.",
        "Coordenar lábios semicerrados com a marcha e as escadas.",
      ],
      como: "Lábios semicerrados: inspire pelo nariz em 2 tempos e sopre devagar, com os lábios quase fechados, em 4 tempos. Diafragmática: mão na barriga, deixe a barriga subir ao inspirar.",
      dica: "Expansão torácica: mãos nas costelas, encha o peito devagar contra as mãos." },
    { id: "alongar", bloco: "Alongamentos e relaxamento (10 min)", icone: "🧘", figura: "peito",
      nome: "Alongamentos e relaxamento",
      niveis: [
        "Peito, ombros, coxas e gémeos, 20–30 s cada.",
        "Igual: peito, ombros, coxas e gémeos, 20–30 s cada.",
        "Igual: peito, ombros, coxas e gémeos, 20–30 s cada.",
      ],
      como: "Estique devagar até sentir uma tensão confortável e mantenha. No fim, sente-se e relaxe a respirar devagar.",
      dica: "Nunca deve doer. Não dê balanços." },
  ];

  /* Cronómetro da sessão guiada: lista de etapas [texto, segundos] para cada nível. */
  const rep = (n, ...etapas) => Array.from({ length: n }, () => etapas).flat();
  const TEMPOS = {
    aquecer: [
      [["Marcha no lugar", 240], ["Rodar os ombros", 120], ["Rodar os tornozelos", 120], ["Respirar com lábios semicerrados", 120]],
      [["Marcha no lugar a levantar os joelhos", 240], ["Rodar os ombros", 120], ["Rodar os tornozelos", 120], ["Respirar com lábios semicerrados", 120]],
      [["Marcha rápida no corredor ou na rua", 300], ["Rodar os ombros", 90], ["Rodar os tornozelos", 90], ["Respirar com lábios semicerrados", 120]],
    ],
    marcha: [
      rep(4, ["Caminhe", 300], ["Pausa", 90]).slice(0, -1),
      rep(2, ["Caminhe", 720], ["Pausa", 120]).slice(0, -1),
      [["Caminhe", 1500]],
    ],
    equilibrio: [
      rep(3, ["Pé direito", 10], ["Descanse", 15], ["Pé esquerdo", 10], ["Descanse", 15]).slice(0, -1),
      rep(3, ["Pé direito, sem mãos", 20], ["Descanse", 15], ["Pé esquerdo, sem mãos", 20], ["Descanse", 15]).concat([["Marcha em linha", 60]]),
      [["Olhos fechados, com a cadeira ao lado", 20], ["Descanse", 15], ["Olhos fechados, com a cadeira ao lado", 20], ["Descanse", 15], ["Olhos fechados, com a cadeira ao lado", 20], ["Descanse", 15], ["Marcha em linha para trás", 60]],
    ],
    respirar: [[["Respiração diafragmática", 240], ["Lábios semicerrados", 240]], [["Sentado: diafragmática e lábios semicerrados", 180], ["De pé: diafragmática e lábios semicerrados", 180], ["Expansão torácica", 120]], [["Lábios semicerrados a caminhar", 240], ["Lábios semicerrados nas escadas", 180]]],
    alongar: [0, 1, 2].map(() => rep(2, ["Peito", 30], ["Ombros", 30], ["Coxa direita", 30], ["Coxa esquerda", 30], ["Gémeo direito", 30], ["Gémeo esquerdo", 30]).concat([["Relaxe sentado, a respirar devagar", 180]])),
  };
  const temposDe = (id, nv) => (TEMPOS[id] ? TEMPOS[id][nv - 1] : null);

  /* Exercícios do plano de um utente, com a dose do seu nível (os que o fisioterapeuta tirou ficam de fora). */
  function exerciciosDoPlano(plano) {
    return EXERCICIOS.filter(e => !(plano.fora || []).includes(e.id)).map(e => ({ ...e, dose: e.niveis[plano.nv - 1], tempos: temposDe(e.id, plano.nv) }));
  }

  /* Apêndice C («Quando parar e pedir ajuda») e sinais de alarme do manual da DGS (Tabela 4). */
  const QUANDO_PARAR = [
    "Dor ou aperto no peito",
    "Palpitações (coração aos saltos)",
    "Tonturas",
    "Cãibras",
    "Pieira (gatinhos) ou falta de ar muito maior do que o habitual (7 ou mais) que não passa com repouso",
    "Lábios azulados",
    "Oxigénio (SpO₂) abaixo de 88%",
    "Dor muscular ou articular intensa",
    "Náuseas, vómitos ou diarreia",
  ];
  /* Manual da DGS (4.2): sintomas leves que podem surgir e devem passar com alguns minutos de repouso. */
  const NORMAL = "Um pouco de falta de ar, suor, cansaço, formigueiro nas pernas ou uma ligeira dor muscular podem surgir durante o exercício. É normal se passar após alguns minutos de repouso.";

  return { EXERCICIOS, exerciciosDoPlano, QUANDO_PARAR, NORMAL, TEMPOS };
});
