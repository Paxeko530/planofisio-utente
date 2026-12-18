/* Conteúdo do manual em papel «O meu guião de exercícios em casa», para quem não usa a aplicação
   (ou para o familiar que ajuda). Gerado a partir dos mesmos dados da aplicação: plano.js (Apêndice C) e logica.js.
   Usado por manual.html (página e PDF) e por tools/respirar-manual-docx.py (Word). */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica;
  else raiz.RManual = fabrica;
})(typeof self !== "undefined" ? self : this, function (P, L) {
  "use strict";
  const p = (txt, forte) => ({ t: "p", txt, forte: !!forte });
  const lista = (itens, marca) => ({ t: "lista", itens, marca: marca || "•" });
  const caixa = (cor, titulo, blocos) => ({ t: "caixa", cor, titulo, blocos });
  const tabela = (cab, linhas, extra) => ({ t: "tabela", cab, linhas, ...(extra || {}) });

  const TELEFONES = { t: "telefones", itens: [["SNS 24", "808 24 24 24"], ["Emergência", "112"]] };
  const paginas = [];

  /* 1. Capa e contactos */
  paginas.push({ id: "capa", titulo: "O meu guião de exercícios em casa", sub: "Respirar em Comunidade · para pessoas com doença respiratória crónica", blocos: [
    { t: "campos", itens: ["O meu nome"] },
    p("O meu nível (o fisioterapeuta assinala):", true),
    lista(["Nível 1 · inicial", "Nível 2 · intermédio", "Nível 3 · avançado"], "☐"),
    caixa("azul", "Os meus contactos", [{ t: "campos", itens: ["Fisioterapeuta", "Telefone do fisioterapeuta", "Médico de família", "Centro de saúde", "Familiar que me ajuda"] }]),
    TELEFONES,
  ] });

  /* 2. Como usar */
  paginas.push({ id: "como", titulo: "Como usar este guião", blocos: [
    lista([
      "Faça 2 sessões de exercício por semana, em casa.",
      "Deixe pelo menos 1 dia de descanso entre as sessões.",
      "Cada sessão demora 40 a 60 minutos.",
      "O programa dura 10 semanas (20 sessões).",
      "A partir do mês 2, junte caminhadas noutros dias.",
      "Faça os exercícios do seu nível, pela ordem das páginas.",
      "No fim de cada sessão, escreva no diário (no fim deste guião).",
      "Tenha o diário consigo quando o fisioterapeuta lhe telefonar.",
    ]),
    caixa("verde", "Para o familiar que ajuda", [
      p("Leia as instruções em voz alta, devagar. Fique por perto nos exercícios de equilíbrio. Ajude a preencher o diário. Se vir algum dos sinais da página «Quando parar», faça-o parar e sentar."),
    ]),
  ] });

  /* 3. Antes de cada sessão (2 páginas) */
  paginas.push({ id: "antes", titulo: "Antes de cada sessão", sub: "Passo 1 · Como me sinto hoje?", blocos: [
    p("Hoje tem algum destes sinais?", true),
    lista(L.SINAIS.filter(s => !s.leve).map(s => s.nome), "☐"),
    caixa("vermelho", "Se tiver algum: NÃO faça exercício hoje.", [
      p("Dor no peito, palpitações, falta de ar excessiva ou febre: contacte já o médico ou ligue SNS 24. Nos outros sinais, avise o fisioterapeuta."),
    ]),
    caixa("verde", "Se não tiver nenhum", [p("Pode continuar para o passo 2, na página seguinte.")]),
  ] });
  paginas.push({ id: "medir", titulo: "Antes de cada sessão", sub: "Passo 2 · Medir e preparar", blocos: [
    p("Se tiver oxímetro, meça sentado, depois de 5 minutos de repouso:", true),
    tabela(["Oxigénio (SpO₂)", "O que fazer"], [
      ["95% ou mais", "Pode fazer o exercício."],
      ["88% a 94%", "Faça só o que aguentar. Volte a medir durante a sessão."],
      ["Abaixo de 88%", "NÃO faça exercício. Sente-se e descanse."],
    ], { cores: ["verde", "amarelo", "vermelho"], grande: true }),
    p("Pulsação em repouso acima de 125 por minuto: não comece sem falar com o médico."),
    p("Tenha à mão:", true),
    lista(["Uma cadeira firme.", "Água.", "O broncodilatador de alívio (a «bomba»).", "Se usa oxigénio: no débito que o médico receitou. Não o altere sozinho."], "☐"),
  ] });

  /* 4. Escala de Borg */
  paginas.push({ id: "borg", titulo: "Quanto esforço? A escala de 0 a 10", blocos: [
    p("Pergunte a si mesmo: «Quanta falta de ar sinto agora?» e «Quanto cansaço sinto nas pernas?». Escolha um número."),
    tabela(["Número", "Como me sinto"], L.BORG.map(([n, t]) => [String(n), t]), { cores: L.BORG.map(([n]) => L.zonaBorg(n)), grande: true }),
    caixa("amarelo", "O esforço certo é 4 a 6", [p("Consegue falar, mas não consegue cantar. Abaixo de 3: pode esforçar-se um pouco mais. 7 ou mais: PARE, sente-se e descanse.")]),
  ] });

  /* 5. Quando parar */
  paginas.push({ id: "parar", titulo: "Quando parar e pedir ajuda", cor: "vermelho", blocos: [
    p("Pare logo o exercício se tiver:", true),
    lista(P.QUANDO_PARAR),
    caixa("vermelho", "O que fazer", [lista(["Pare e sente-se.", "Respire devagar com os lábios semicerrados.", "Use o broncodilatador de alívio.", "Escreva no diário o que aconteceu.", "Se não melhorar em poucos minutos, ligue:"])]),
    TELEFONES,
    p(P.NORMAL),
  ] });

  /* 6. Um exercício por página */
  for (const e of P.EXERCICIOS) {
    const tempos = P.TEMPOS[e.id];
    paginas.push({ id: "ex-" + e.id, titulo: e.nome, sub: e.bloco, icone: e.icone, blocos: [
      e.figura && e.figura !== "respirar" ? { t: "figura", ex: e.figura, nome: e.nome } : { t: "figura-respirar" },
      p(e.como),
      tabela(["Nível", "O que fazer"], e.niveis.map((d, i) => ["☐ " + (i + 1), d]), { grande: true }),
      e.dica ? caixa("amarelo", "Atenção", [p(e.dica)]) : null,
      tempos && tempos[0].length > 1 ? p("Pode usar um relógio: " + tempos[0].slice(0, 4).map(([t, s]) => `${t} ${s >= 60 ? Math.round(s / 60) + " min" : s + " s"}`).join(" → ") + (tempos[0].length > 4 ? " → …" : ".")) : null,
    ].filter(Boolean) });
  }

  /* 7. Subir de nível e dicas */
  paginas.push({ id: "progredir", titulo: "Quando ficar mais fácil", blocos: [
    caixa("verde", "Está a ficar mais forte!", [p("Quando a falta de ar e o cansaço das pernas ficam abaixo de 4 em duas sessões seguidas: aumente primeiro as repetições ou o tempo de marcha. Só depois aumente o peso ou a subida. Fale com o fisioterapeuta antes de mudar de nível.")]),
    p("Dicas para o dia a dia", true),
    lista([
      "A cada 20 a 30 minutos sentado, levante-se e mexa-se 3 a 5 minutos.",
      "Sopre com os lábios semicerrados quando faz força: escadas, sacos, vestir.",
      "Com frio ou chuva, faça os exercícios em casa.",
      "Beba água antes e depois do exercício.",
      "Caminhe com alguém da família ou num grupo.",
      "Tente andar um pouco mais cada semana. A meta é chegar aos 7500 passos por dia.",
    ]),
    caixa("azul", "O seu ginásio em casa", [p("Cadeira firme sem braços e sem rodas · bancada ou lava-loiça · um degrau com corrimão · parede · garrafas de água de 0,5 L, 1 L e 1,5 L · meia grossa com 1 kg de arroz · banda elástica (oferecida pelo projeto).")]),
  ] });

  /* 8. Diário: 2 semanas por página */
  const COLS = ["", "Dia", "Fiz?", "Minutos", "Falta de ar 0–10", "Pernas 0–10", "Queixas"];
  for (let s = 1; s <= 10; s += 2) {
    const blocos = [];
    for (const sem of [s, s + 1]) {
      const linhas = [["Sessão 1", "", "Sim / Não", "", "", "", ""], ["Sessão 2", "", "Sim / Não", "", "", "", ""]];
      if (sem >= 3) linhas.push(["Caminhada", "", "Sim / Não", "", "", "", ""]);
      blocos.push(p(`Semana ${sem}`, true), tabela(COLS, linhas, { escrever: true }),
        p("No fim da semana: tive alguma crise, queda ou ida à urgência?  ☐ Não  ☐ Sim"));
    }
    if (s === 1) blocos.unshift(p("Em «Fiz?», faça um círculo à volta de Sim ou Não. Nas colunas 0–10, escreva o número da escala de esforço."));
    paginas.push({ id: "diario-" + s, titulo: "O meu diário", sub: `Semanas ${s} e ${s + 1}`, blocos });
  }

  /* 9. Notas */
  paginas.push({ id: "notas", titulo: "Notas e perguntas para o fisioterapeuta", blocos: [
    { t: "linhas", n: 14 },
    p("Este guião não substitui a avaliação clínica. Em caso de dúvida, fale com o seu fisioterapeuta ou ligue SNS 24 (808 24 24 24). Em emergência, ligue 112."),
  ] });

  return paginas;
});
