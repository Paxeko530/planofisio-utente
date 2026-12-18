/* Plano de exercícios em casa por níveis (Apêndice C do projeto Respirar em Comunidade).
   Rascunho para teste: o conteúdo clínico deve ser revisto pelo fisioterapeuta antes de uso com utentes. */
(function (raiz, fabrica) {
  const m = fabrica();
  if (typeof module === "object" && module.exports) module.exports = m;
  else raiz.RPlano = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Cada exercício: bloco, ícone, figura (de figuras-dados.js, ou "respirar"), e a dose para os níveis 1, 2 e 3. */
  const EXERCICIOS = [
    { id: "aquecer", bloco: "Aquecimento", icone: "🔥", figura: "peso", min: 10,
      nome: "Aquecer",
      niveis: [
        "Marcha no lugar, rodar os ombros e os tornozelos, a respirar com os lábios semicerrados. 10 minutos.",
        "Marcha no lugar a levantar os joelhos, rodar os ombros e os tornozelos. 10 minutos.",
        "Como no nível 2, com marcha rápida no corredor ou na rua. 10 minutos.",
      ] },
    { id: "marcha", bloco: "Marcha", icone: "🚶", figura: "tandem", min: 20,
      nome: "Caminhar",
      niveis: [
        "3 a 4 blocos de 5 minutos, com 1 a 2 minutos de pausa entre eles. Percurso verde.",
        "2 blocos de 10 a 15 minutos. Percurso verde ou amarelo.",
        "20 a 30 minutos seguidos. Percurso amarelo ou vermelho.",
      ],
      dica: "Deve conseguir falar, mas não cantar (falta de ar 4 a 6). Se estiver abaixo de 3, ande um pouco mais depressa." },
    { id: "sentar", bloco: "Força", icone: "🪑", figura: "sentar",
      nome: "Sentar e levantar da cadeira",
      niveis: ["2 séries de 8, com apoio das mãos.", "3 séries de 10, sem apoio das mãos.", "3 séries de 12, com peso nas mãos."],
      dica: "Expire (sopre) ao levantar. Não prenda a respiração." },
    { id: "degrau", bloco: "Força", icone: "🪜", figura: "degrau",
      nome: "Subir o degrau",
      niveis: ["2 séries de 8 com cada perna, com a mão no corrimão.", "3 séries de 10 com cada perna.", "3 séries de 12 com cada perna, num degrau mais alto."] },
    { id: "remada", bloco: "Força", icone: "💪", figura: "saco",
      nome: "Braços: remada",
      niveis: ["2 séries de 8, banda leve ou garrafa de 0,5 L.", "3 séries de 10, banda média ou garrafa de 1 L.", "3 séries de 12, banda forte ou garrafa de 1,5 L."],
      dica: "Puxe o cotovelo para trás a soprar. Costas direitas." },
    { id: "lateral", bloco: "Força", icone: "🙆", figura: "bracos",
      nome: "Braços: elevação lateral e cotovelo",
      niveis: ["2 séries de 8, banda leve ou garrafa de 0,5 L.", "3 séries de 10, banda média ou garrafa de 1 L.", "3 séries de 12, banda forte ou garrafa de 1,5 L."],
      dica: "Levante os braços até à altura dos ombros e dobre os cotovelos. Sem prender a respiração." },
    { id: "equilibrio", bloco: "Equilíbrio", icone: "⚖️", figura: "unipodal",
      nome: "Equilíbrio",
      niveis: [
        "Apoio num pé, com as mãos na cadeira: 3 vezes 10 segundos em cada pé.",
        "Apoio num pé sem as mãos, 3 vezes 20 segundos; marcha em linha (calcanhar-ponta).",
        "Olhos fechados, com apoio perto; marcha em linha para trás.",
      ],
      dica: "Tenha sempre uma cadeira ou a bancada ao lado." },
    { id: "respirar", bloco: "Respiração", icone: "🌬️", figura: "respirar", min: 8,
      nome: "Exercícios respiratórios",
      niveis: [
        "Respiração diafragmática, deitado ou sentado, e lábios semicerrados. 5 a 10 minutos.",
        "Igual, sentado e de pé; expansão do peito. 5 a 10 minutos.",
        "Lábios semicerrados ao caminhar e ao subir escadas. 5 a 10 minutos.",
      ],
      dica: "Inspire pelo nariz em 2 tempos. Sopre devagar pelos lábios semicerrados em 4 tempos." },
    { id: "alongar", bloco: "Alongamentos", icone: "🧘", figura: "peito", min: 10,
      nome: "Alongar e relaxar",
      niveis: [
        "Peito, ombros, coxas e gémeos: 20 a 30 segundos cada, 2 a 4 vezes.",
        "Peito, ombros, coxas e gémeos: 20 a 30 segundos cada, 2 a 4 vezes.",
        "Peito, ombros, coxas e gémeos: 20 a 30 segundos cada, 2 a 4 vezes.",
      ],
      dica: "Deve sentir tensão confortável, nunca dor." },
  ];

  /* Cronómetro da sessão guiada: lista de etapas [texto, segundos] para cada nível. */
  const rep = (n, ...etapas) => Array.from({ length: n }, () => etapas).flat();
  const TEMPOS = {
    aquecer: [[["Aquecer", 600]], [["Aquecer", 600]], [["Aquecer", 600]]],
    marcha: [
      rep(4, ["Caminhe", 300], ["Pausa", 90]).slice(0, -1),
      rep(2, ["Caminhe", 720], ["Pausa", 120]).slice(0, -1),
      [["Caminhe", 1500]],
    ],
    equilibrio: [
      rep(3, ["Pé direito", 10], ["Descanse", 15], ["Pé esquerdo", 10], ["Descanse", 15]).slice(0, -1),
      rep(3, ["Pé direito", 20], ["Descanse", 15], ["Pé esquerdo", 20], ["Descanse", 15]).slice(0, -1),
      rep(3, ["Pé direito", 20], ["Descanse", 15], ["Pé esquerdo", 20], ["Descanse", 15]).slice(0, -1),
    ],
    respirar: [[["Respire", 420]], [["Respire", 420]], [["Respire", 420]]],
    alongar: [
      rep(2, ["Peito e ombros", 30], ["Coxa da frente", 30], ["Parte de trás da coxa", 30], ["Gémeos", 30]),
      rep(2, ["Peito e ombros", 30], ["Coxa da frente", 30], ["Parte de trás da coxa", 30], ["Gémeos", 30]),
      rep(2, ["Peito e ombros", 30], ["Coxa da frente", 30], ["Parte de trás da coxa", 30], ["Gémeos", 30]),
    ],
  };
  const temposDe = (id, nv) => (TEMPOS[id] ? TEMPOS[id][nv - 1] : null);

  /* Exercícios do plano de um utente, com a dose do seu nível (os que o fisioterapeuta tirou ficam de fora). */
  function exerciciosDoPlano(plano) {
    return EXERCICIOS.filter(e => !(plano.fora || []).includes(e.id)).map(e => ({ ...e, dose: e.niveis[plano.nv - 1], tempos: temposDe(e.id, plano.nv) }));
  }

  const QUANDO_PARAR = [
    "Dor ou aperto no peito",
    "Palpitações (coração aos saltos)",
    "Tonturas",
    "Cãibras",
    "Pieira ou falta de ar muito maior do que o habitual (7 ou mais) que não passa com repouso",
    "Lábios azulados",
    "Oxigénio (SpO₂) abaixo de 88%",
  ];

  return { EXERCICIOS, exerciciosDoPlano, QUANDO_PARAR, TEMPOS };
});
