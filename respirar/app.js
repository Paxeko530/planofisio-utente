/* Respirar em Comunidade — interface (utente e fisioterapeuta).
   Tudo fica guardado neste telemóvel (localStorage). Não há servidor: o plano chega por um link (#p=...)
   e os registos vão para o fisioterapeuta por mensagem, num link (#r=...) que o painel importa.
   O texto depois do # nunca é enviado ao servidor que aloja a página. */
(function () {
  "use strict";
  const L = window.RLogica, P = window.RPlano;
  const app = document.getElementById("app");
  const abas = document.getElementById("abas");

  /* ---------- utilitários ---------- */
  function h(tag, attrs, ...filhos) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (v === false || v == null) continue;
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const f of filhos.flat(Infinity)) if (f != null && f !== false) e.append(f.nodeType ? f : document.createTextNode(String(f)));
    return e;
  }
  const hoje = () => new Date().toLocaleDateString("sv-SE");
  const dataPT = s => { const [a, m, d] = s.split("-"); return `${d}/${m}/${a}`; };
  const diaPT = s => L.DIAS_NOMES[L.diaSemana(s)] + ", " + dataPT(s);
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const base = () => location.href.split("#")[0].split("?")[0];
  const poe = (...filhos) => app.replaceChildren(...filhos.flat(Infinity).filter(f => f != null && f !== false));
  const listaPT = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
  function toast(t) {
    const e = document.getElementById("toast");
    e.textContent = t; e.classList.add("ver");
    clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("ver"), 2600);
  }
  function le(k, def) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function grava(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast("Não foi possível guardar neste telemóvel."); return false; } }

  /* ---------- dados ---------- */
  const K_UT = "respirar-utente-v1", K_PREF = "respirar-prefs-v1";
  const ut = () => le(K_UT, { atual: null, planos: {} });
  const prefs = () => le(K_PREF, { letra: false, contraste: false, hora: "10:00" });
  function atual() { const u = ut(); return u.atual && u.planos[u.atual] ? { cod: u.atual, ...u.planos[u.atual] } : null; }
  function guardaRegisto(r) {
    const u = ut(); const p = u.planos[u.atual];
    p.registos = L.juntaRegistos(p.registos, [r]); grava(K_UT, u);
  }
  function aplicaPrefs() {
    const p = prefs();
    document.documentElement.classList.toggle("letra-grande", !!p.letra);
    document.documentElement.classList.toggle("contraste", !!p.contraste);
  }

  /* ---------- áudio: ler em voz alta e ditar ---------- */
  function fala(texto) {
    if (!("speechSynthesis" in window)) { toast("Este telemóvel não lê texto em voz alta."); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = "pt-PT"; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find(v => v.lang === "pt-PT") || speechSynthesis.getVoices().find(v => /^pt/.test(v.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  const botaoOuvir = (texto, rotulo) => h("button", { class: "btn sec", type: "button", onclick: () => fala(texto), "aria-label": rotulo || "Ouvir" }, h("span", { class: "icone", "aria-hidden": "true" }, "🔊"), "Ouvir");
  function botaoDitar(area) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return h("p", { class: "muted pequeno" }, "Para falar em vez de escrever, toque no microfone do teclado.");
    return h("button", { class: "btn sec", type: "button", onclick: ev => {
      const b = ev.currentTarget, r = new R(); r.lang = "pt-PT"; r.interimResults = false;
      b.disabled = true; b.lastChild.textContent = "A ouvir…";
      r.onresult = e => { area.value = (area.value ? area.value + " " : "") + e.results[0][0].transcript; };
      r.onend = () => { b.disabled = false; b.lastChild.textContent = "Falar"; };
      r.onerror = () => toast("Não foi possível usar o microfone.");
      r.start();
    } }, h("span", { class: "icone", "aria-hidden": "true" }, "🎤"), h("span", null, "Falar"));
  }

  /* ---------- figuras ---------- */
  function figuraRespirar() {
    const NS = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 240 170"); s.setAttribute("class", "fig"); s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Inspire pelo nariz em 2 tempos e sopre pelos lábios semicerrados em 4 tempos");
    s.innerHTML = `<circle cx="120" cy="80" r="40" fill="#4FA3E0" opacity=".35"><animate attributeName="r" values="34;56;56;34" keyTimes="0;.33;.4;1" dur="6s" repeatCount="indefinite"/></circle>
      <circle cx="120" cy="80" r="26" fill="#1565C0"><animate attributeName="r" values="22;36;36;22" keyTimes="0;.33;.4;1" dur="6s" repeatCount="indefinite"/></circle>
      <text x="120" y="160" text-anchor="middle" font-size="16" font-weight="700" fill="#0B3D73">
        <tspan>Inspire 2…<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.33;.34;1" dur="6s" repeatCount="indefinite"/></tspan></text>
      <text x="120" y="160" text-anchor="middle" font-size="16" font-weight="700" fill="#0B3D73" opacity="0">Sopre devagar 4…<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.39;.4;1" dur="6s" repeatCount="indefinite"/></text>`;
    return s;
  }
  function figura(e) {
    if (e.figura === "respirar") return h("div", { class: "figbox" }, figuraRespirar());
    if (typeof criaFigura === "function" && typeof FIGURAS !== "undefined" && FIGURAS[e.figura]) return h("div", { class: "figbox" }, criaFigura({ ...FIGURAS[e.figura], nome: e.nome }));
    return null;
  }

  /* ---------- peças comuns ---------- */
  const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#fff" opacity=".18"/><path d="M16 6v11M16 13c-2-3-7-3-8 3s0 9 3 9 4-3 4-7M16 13c2-3 7-3 8 3s0 9-3 9-4-3-4-7" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
  function topo(titulo, sub) {
    const m = h("div", { class: "marca" }); m.innerHTML = LOGO + "<span>Respirar em Comunidade</span>";
    return h("header", { class: "topo" }, m, h("h1", { tabindex: "-1" }, titulo), sub ? h("p", { class: "sub" }, sub) : null);
  }
  const avisoClinico = () => h("p", { class: "aviso-clinico" }, "Esta aplicação não substitui a avaliação clínica. Em caso de dúvida, fale com o seu fisioterapeuta ou ligue SNS 24 (808 24 24 24). Em emergência, ligue 112.");
  function poeAbas(lista, ativa) {
    abas.hidden = !lista; abas.textContent = "";
    if (!lista) return;
    for (const [rota, ic, nome] of lista) abas.append(h("a", { href: "#" + rota, "aria-current": rota === ativa ? "page" : false }, h("span", { class: "icone", "aria-hidden": "true" }, ic), nome));
  }
  const ABAS_UT = [["hoje", "🏠", "Hoje"], ["registar", "✍️", "Registar"], ["historico", "📈", "Histórico"], ["ajuda", "🆘", "Ajuda"]];

  function cartaoQuandoParar() {
    const txt = "Pare, sente-se e registe se tiver: " + P.QUANDO_PARAR.join("; ") + ". Se não melhorar, ligue SNS 24, 808 24 24 24, ou 112.";
    return h("div", { class: "card vermelho" },
      h("h2", { style: "color:#5c130e" }, "Quando parar e pedir ajuda"),
      h("ul", null, P.QUANDO_PARAR.map(t => h("li", null, t))),
      h("p", null, h("b", null, "Pare, sente-se e registe. Se não melhorar:")),
      botoesEmergencia(), h("p", { class: "pequeno", style: "margin-top:12px" }, P.NORMAL), h("div", { class: "linha" }, botaoOuvir(txt + " " + P.NORMAL, "Ouvir quando parar")));
  }
  function botoesEmergencia() {
    return h("div", { class: "linha" },
      h("a", { class: "btn prim tel", href: "tel:808242424" }, "📞 SNS 24 · 808 24 24 24"),
      h("a", { class: "btn perigo tel", href: "tel:112" }, "🚑 112"));
  }

  /* ---------- partilhar o resumo (para o fisioterapeuta rever nos contactos telefónicos) ---------- */
  function mensagemRegistos(a, motivo) {
    const ult = a.registos.slice(-8).map(L.textoRegisto);
    return [`Respirar em Comunidade — resumo das minhas sessões (nível ${a.plano.nv})`, motivo || "", ...ult].filter(Boolean).join("\n");
  }
  function enviaAoFisio(motivo) {
    const a = atual(); if (!a) return;
    const texto = mensagemRegistos(a, motivo);
    if (navigator.share) { navigator.share({ text: texto }).catch(() => mostraCopia(texto)); return; }
    mostraCopia(texto);
  }
  function mostraCopia(texto) {
    const area = h("textarea", { readonly: true, rows: 6, "aria-label": "Resumo" }, texto);
    const cx = h("div", { class: "card azul", id: "copia" }, h("p", null, h("b", null, "Copie este resumo e envie-o ao seu fisioterapeuta")), area,
      h("div", { class: "linha" }, h("button", { class: "btn prim", onclick: async () => {
        try { await navigator.clipboard.writeText(texto); toast("Resumo copiado."); } catch (e) { area.select(); }
      } }, "Copiar")));
    const v = document.getElementById("copia"); if (v) v.remove();
    app.prepend(cx); scrollTo(0, 0);
  }
  function botoesEnviar(a, motivo) {
    return h("div", { class: "linha" },
      h("button", { class: "btn prim grande", onclick: () => enviaAoFisio(motivo) }, h("span", { class: "icone", "aria-hidden": "true" }, "📤"), "Partilhar o resumo com o fisioterapeuta"));
  }

  /* =================================================================
     UTENTE
     ================================================================= */
  /* Primeira vez: escolher o nível do guião (Apêndice C) e começar. */
  function ecraInicio() {
    let nivel = 1, ox = false;
    const niveis = h("div", { class: "escolhas niveis", role: "group", "aria-label": "Nível" });
    [[1, "Nível 1 · inicial", "Comece aqui se não tem a certeza."], [2, "Nível 2 · intermédio", "Mais séries e sem apoio das mãos."], [3, "Nível 3 · avançado", "Marcha contínua e mais peso."]]
      .forEach(([v, t, d]) => niveis.append(h("button", { type: "button", class: "escolha", "aria-pressed": String(v === 1), onclick: ev => {
        nivel = v; niveis.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
        ev.currentTarget.setAttribute("aria-pressed", "true");
      } }, h("span", null, h("b", null, t), h("br"), h("span", { class: "muted" }, d)))));
    poeAbas(null);
    poe(
      topo("Bem-vindo", "Guião de exercícios em casa para quem tem doença respiratória crónica"),
      h("div", { class: "card azul" },
        h("p", null, h("b", null, "2 sessões por semana, em casa, durante 10 semanas."), " Cada sessão tem 40 a 60 minutos: aquecer, caminhar, força, equilíbrio, respiração e alongamentos."),
        h("p", null, "A aplicação guia-o passo a passo, com figuras, voz e cronómetro. Funciona sem internet.")),
      h("div", { class: "card" },
        h("h2", null, "Qual é o seu nível?"),
        h("p", { class: "muted" }, "O seu fisioterapeuta diz-lhe o nível. Pode mudá-lo mais tarde em Ajuda."),
        niveis,
        h("label", { class: "caixa", style: "margin-top:12px" }, h("input", { type: "checkbox", onchange: ev => { ox = ev.target.checked; } }), "Tenho oxímetro em casa"),
        h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: () => comecaGuiao(nivel, ox) }, h("span", { class: "icone", "aria-hidden": "true" }, "▶️"), "Começar"))),
      cartaoInstalar(),
      h("div", { class: "rodape" }, h("a", { href: "instalar.html" }, "Instalar a aplicação neste telemóvel")),
      avisoClinico());
  }

  function comecaGuiao(nv, ox) {
    const u = ut();
    const ant = u.planos.GUIAO;
    const plano = ant ? { ...ant.plano, nv, ox } : L.planoGuiao(nv, hoje(), ox);
    u.planos.GUIAO = { plano, registos: ant ? ant.registos : [] };
    u.atual = "GUIAO";
    grava(K_UT, u);
    history.replaceState(null, "", base() + "#hoje");
    toast(ant ? `Passou para o nível ${nv}.` : "Tudo pronto. Bom treino!");
    desenha(); scrollTo(0, 0);
  }

  function ecraHoje(a) {
    const pl = a.plano, d = hoje();
    const semG = L.semanaGuiao(pl, d), total = L.SEMANAS - L.SEMANA_INICIO_CASA + 1;
    const ad = L.adesao(pl, a.registos, d);
    const exs = P.exerciciosDoPlano(pl);
    const naSemana = L.feitasNaSemana(pl, a.registos, d);
    const hojeFeita = a.registos.some(r => r.data === d && r.tipo === "casa" && r.feita);
    const ontemFeita = a.registos.some(r => r.data === L.somaDias(d, -1) && r.tipo === "casa" && r.feita);
    const fim = semG > total;
    const comecar = (txt, prim) => h("a", { class: "btn grande" + (prim ? " prim" : ""), href: "#sessao" }, h("span", { class: "icone", "aria-hidden": "true" }, "▶️"), txt);
    const caminhada = semG >= 5 ? h("a", { class: "btn", href: "#registar?tipo=caminhada" }, "🚶 Registar uma caminhada") : null;

    const estado = fim ? h("div", { class: "card verde" }, h("h2", null, "Terminou as 10 semanas!"), h("p", null, "Continue ativo: caminhadas, aulas do município e os exercícios que aprendeu."), h("div", { class: "linha" }, comecar("Fazer uma sessão", false)))
      : hojeFeita ? h("div", { class: "card verde" }, h("h2", null, "✅ Sessão de hoje feita"), h("p", null, `Esta semana: ${naSemana} de ${L.META_SEMANA}. Descanse e beba água.`), h("div", { class: "linha" }, caminhada))
      : naSemana >= L.META_SEMANA ? h("div", { class: "card verde" }, h("h2", null, "✅ Meta da semana cumprida"), h("p", null, `Fez ${naSemana} sessões esta semana. Pode caminhar ou fazer mais uma sessão, se se sentir bem.`),
          h("div", { class: "linha" }, comecar("Fazer outra sessão", false), caminhada))
      : h("div", { class: "card azul" }, h("h2", null, `Esta semana: ${naSemana} de ${L.META_SEMANA} sessões`),
          h("p", null, ontemFeita ? "Ontem fez uma sessão. O ideal é descansar um dia entre sessões: hoje pode caminhar ou descansar." : "Cerca de 40 a 60 minutos. Tenha o broncodilatador de alívio por perto."),
          h("div", { class: "linha" }, comecar("Começar a sessão", !ontemFeita)), caminhada ? h("div", { class: "linha" }, caminhada) : null);

    poeAbas(ABAS_UT, "hoje");
    poe(
      topo("Olá!", fim ? "Programa concluído" : `Semana ${semG} de ${total} · Nível ${pl.nv}`),
      estado,
      cartaoInstalar(),
      h("div", { class: "card" },
        h("h2", null, "O seu progresso"),
        h("p", null, `${ad.feitas} de ${L.SESSOES_CASA} sessões em casa feitas`, ad.caminhadas ? ` · ${ad.caminhadas} caminhadas` : ""),
        h("div", { class: "barra-prog", role: "img", "aria-label": `${ad.feitas} de ${L.SESSOES_CASA} sessões` }, h("i", { style: `width:${Math.min(100, ad.feitas / L.SESSOES_CASA * 100)}%` })),
        !fim ? faixaSemana(a) : null),
      cartaoDica(d),
      h("h2", { style: "margin:18px 0 4px" }, `Guião do nível ${pl.nv}`),
      h("p", { class: "muted", style: "margin:0 0 10px" }, "Toque num exercício para ver como se faz."),
      exs.map(cartaoExercicio),
      cartaoQuandoParar(),
      avisoClinico());
  }

  /* Dica do dia (recomendações do projeto e do manual da DGS), muda todos os dias. */
  const DICAS = [
    "Sentado muito tempo? A cada 20 a 30 minutos, levante-se e mexa-se 3 a 5 minutos.",
    "Nas atividades do dia a dia, sopre pelos lábios semicerrados quando fizer esforço: subir escadas, carregar sacos, vestir.",
    "Com frio ou chuva, faça o plano em casa. O ar frio pode aumentar a falta de ar.",
    "Beba água antes e depois do exercício.",
    "Tenha sempre o broncodilatador de alívio por perto quando faz exercício ou caminha.",
    "Caminhar com alguém da família ou num grupo ajuda a manter o hábito.",
    "A meta é andar mais um pouco cada semana: 600 a 1100 passos por dia a mais do que no início já é uma grande conquista.",
    "Para ser fisicamente ativo, tente chegar aos 7500 passos por dia e, aos poucos, aos 10 000, a um ritmo de 80 a 99 passos por minuto.",
    "Procure fazer 150 a 300 minutos por semana de atividade moderada: as sessões em casa e as caminhadas contam.",
    "Não prenda a respiração ao fazer força. Sopre no momento do esforço.",
    "Um pouco de falta de ar durante o exercício é normal e seguro (4 a 6 em 10). Pare se chegar a 7.",
    "Se tiver uma crise, febre ou mais expetoração, não faça exercício e avise o seu fisioterapeuta.",
  ];
  function cartaoDica(d) {
    const t = DICAS[Math.floor(Date.parse(d + "T00:00:00Z") / 86400000) % DICAS.length];
    return h("div", { class: "card dica-dia" }, h("p", { class: "bloco" }, "💡 Dica do dia"), h("p", null, t), h("div", { class: "linha" }, botaoOuvir(t, "Ouvir a dica")));
  }

  /* Lista curta: toque num exercício para ver a figura e ouvir (a figura só é criada quando abre). */
  function cartaoExercicio(e) {
    const fala_ = `${e.nome}. ${e.dose} ${e.como || ""} ${e.dica || ""}`;
    const corpo = h("div", { class: "ex-corpo" });
    const det = h("details", { class: "card ex", ontoggle: () => {
      if (det.open && !corpo.firstChild) corpo.append(...[figura(e), e.como ? h("p", null, e.como) : null, e.dica ? h("p", { class: "dica" }, "💡 " + e.dica) : null, h("div", { class: "linha" }, botaoOuvir(fala_, "Ouvir: " + e.nome))].filter(Boolean));
    } },
      h("summary", null, h("span", { class: "icone", "aria-hidden": "true" }, e.icone),
        h("span", { class: "ex-txt" }, h("span", { class: "bloco" }, e.bloco), h("b", null, e.nome), h("span", { class: "ex-dose" }, e.dose))),
      corpo);
    return det;
  }

  /* Semana de segunda a domingo: ✓ feita, ○ prevista, ✗ não feita, 🚶 caminhada. */
  function faixaSemana(a) {
    const dias = L.semanaVista(a.plano, a.registos, hoje());
    const curto = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    return h("ol", { class: "semana", "aria-label": "Esta semana" }, dias.map(d => {
      if (a.plano.livre) d.sessao = false;
      const est = d.feita ? ["feita", "✓", "sessão feita"] : d.naoFeita ? ["nao", "✗", "sessão não feita"] : d.sessao ? [d.passado ? "falta" : "prevista", d.passado ? "!" : "●", d.passado ? "sessão sem registo" : "sessão prevista"] : d.caminhada ? ["cam", "🚶", "caminhada"] : ["livre", "", "sem sessão"];
      return h("li", { class: "dia " + est[0] + (d.hoje ? " hoje" : ""), "aria-label": `${L.DIAS_NOMES[d.dia]}: ${est[2]}${d.hoje ? " (hoje)" : ""}` },
        h("span", { class: "dia-n", "aria-hidden": "true" }, curto[d.dia]), h("span", { class: "dia-e", "aria-hidden": "true" }, est[1]));
    }));
  }

  /* ---------- instalar a app (Android: botão; iPhone: instruções) ---------- */
  let pedidoInstalar = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedidoInstalar = e; if (/^#?(hoje|inicio)?$/.test(location.hash)) desenha(); });
  const instalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  function cartaoInstalar() {
    if (instalada() || prefs().semInstalar) return null;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (!pedidoInstalar && !ios) return null;
    const fechar = h("button", { class: "btn sec", onclick: () => { const q = prefs(); q.semInstalar = true; grava(K_PREF, q); desenha(); } }, "Agora não");
    return h("div", { class: "card azul" }, h("h3", null, "📲 Instale a aplicação"),
      ios ? h("p", null, "Toque em Partilhar (quadrado com seta) e depois em «Adicionar ao ecrã principal». Depois, abra a aplicação pelo ícone azul.")
        : h("p", null, "Fica com um ícone no ecrã principal e abre sem internet."),
      h("div", { class: "linha" }, !ios ? h("button", { class: "btn prim", onclick: () => { pedidoInstalar.prompt(); pedidoInstalar.userChoice.finally(() => { pedidoInstalar = null; desenha(); }); } }, "Instalar") : null, fechar));
  }

  /* ---------- sessão guiada ---------- */
  let sessaoAtual = null;   // { inicio, passo, feitos:Set, antes:{spo2,fc} }
  function ecraSessao(a) {
    poeAbas(ABAS_UT, "hoje");
    if (!sessaoAtual) sessaoAtual = { inicio: Date.now(), passo: -1, feitos: new Set(), antes: {} };
    const exs = P.exerciciosDoPlano(a.plano);
    const s = sessaoAtual;
    if (s.passo === -1) return ecraAntes(a);
    if (s.passo >= exs.length) {
      const min = Math.max(1, Math.round((Date.now() - s.inicio) / 60000));
      rascunho = { tipo: "casa", feita: true, min, feitos: [...s.feitos], spo2: s.antes.spo2 || "", fc: s.antes.fc || "" };
      sessaoAtual = null;
      location.hash = "#registar";
      return;
    }
    if (s.verBorg) return ecraBorgMeio(a);
    mantemEcraLigado();
    const e = exs[s.passo];
    const seguinte = feito => {
      if (feito) s.feitos.add(e.id);
      if (feito && e.id === "marcha") s.verBorg = true;   // a meio da sessão: como está a falta de ar?
      s.passo++; desenha(); scrollTo(0, 0);
    };
    poe(
      topo(e.nome, `Passo ${s.passo + 1} de ${exs.length} · ${e.bloco}`),
      h("div", { class: "barra-prog fina", role: "img", "aria-label": `Passo ${s.passo + 1} de ${exs.length}` }, h("i", { style: `width:${(s.passo + 1) / exs.length * 100}%` })),
      h("div", { class: "card ex" }, figura(e), h("p", { class: "dose" }, e.dose), e.como ? h("p", null, e.como) : null, e.dica ? h("p", { class: "dica" }, "💡 " + e.dica) : null,
        h("div", { class: "linha" }, botaoOuvir(`${e.nome}. ${e.dose} ${e.como || ""} ${e.dica || ""}`, "Ouvir: " + e.nome))),
      e.tempos ? cronometro(e.tempos) : null,
      h("div", { class: "linha" },
        h("button", { class: "btn prim grande", onclick: () => seguinte(true) }, "✅ Feito, seguinte"),
        h("button", { class: "btn", onclick: () => seguinte(false) }, "Saltar este")),
      h("div", { class: "linha" },
        h("button", { class: "btn perigo", onclick: () => paraSessao(a) }, "⛔ Sinto-me mal, parar")),
      h("div", { class: "rodape" }, h("button", { onclick: () => { s.passo = Math.max(-1, s.passo - 1); desenha(); } }, "← Voltar ao passo anterior")));
  }

  function paraSessao() {
    const s = sessaoAtual;
    rascunho = { tipo: "casa", feita: true, min: Math.max(1, Math.round((Date.now() - s.inicio) / 60000)), feitos: [...s.feitos], parou: true, ba: s.baMeio ?? null };
    sessaoAtual = null; location.hash = "#registar";
  }

  /* Depois da marcha: a falta de ar deve estar entre 4 e 6. */
  function ecraBorgMeio(a) {
    const s = sessaoAtual;
    const resposta = h("div", { "aria-live": "polite" });
    const escolhe = n => {
      s.baMeio = n;
      if (n >= 7) {
        resposta.replaceChildren(h("div", { class: "alarme-ecra" }, h("h2", { style: "color:#fff" }, "Pare e descanse"),
          h("p", null, "Sente-se e respire com os lábios semicerrados até a falta de ar baixar para 4 ou menos. Se não passar com repouso, peça ajuda."),
          botoesEmergencia(),
          h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => { s.verBorg = false; desenha(); } }, "Já passou, continuar devagar"),
            h("button", { class: "btn", onclick: () => paraSessao(a) }, "Parar a sessão"))));
        fala("Pare e descanse. Sente-se e respire com os lábios semicerrados.");
        return;
      }
      const txt = n >= 4 ? "Está no esforço certo. Continue assim." : "Pode caminhar um pouco mais depressa da próxima vez.";
      resposta.replaceChildren(h("div", { class: "card " + (n >= 4 ? "verde" : "azul") }, h("p", null, h("b", null, txt))),
        h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: () => { s.verBorg = false; desenha(); scrollTo(0, 0); } }, "Continuar")));
    };
    const box = h("div", { class: "borg", role: "group", "aria-label": "Falta de ar agora" });
    for (const [n, t] of L.BORG) box.append(h("button", { type: "button", class: L.zonaBorg(n), "aria-label": `${n}: ${t}`, onclick: ev => {
      box.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); ev.currentTarget.setAttribute("aria-pressed", "true"); escolhe(n);
    } }, h("b", null, String(n)), h("span", null, t)));
    poe(topo("Como está a falta de ar?", "Agora, depois de caminhar"),
      h("div", { class: "card" }, h("p", { class: "muted" }, "0 = nada · 4 a 6 = o esforço certo · 7 ou mais = demasiado"), box), resposta);
  }

  /* Cronómetro com etapas (ex.: caminhar 5 min, pausa 90 s), com som e voz em cada mudança. */
  const mmss = n => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  function bip() {
    try { if (navigator.vibrate) navigator.vibrate(300); } catch (e) { /* sem vibração */ }
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const c = new C(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.2;
      o.start(); setTimeout(() => { o.stop(); c.close(); }, 400);
    } catch (e) { /* sem som */ }
  }
  function cronometro(etapas) {
    let i = 0, resta = etapas[0][1], relogio = null, fimEm = 0;
    const rot = h("div", { class: "crono-rot" }), tempo = h("div", { class: "crono-t" }), info = h("p", { class: "muted" });
    const botao = h("button", { class: "btn prim" });
    const total = etapas.reduce((t, x) => t + x[1], 0);
    const pinta = () => {
      rot.textContent = i < etapas.length ? etapas[i][0] : "Terminado ✅";
      tempo.textContent = mmss(Math.max(0, resta));
      info.textContent = i < etapas.length ? `Etapa ${i + 1} de ${etapas.length} · total ${Math.round(total / 60)} min` : "Muito bem!";
      botao.textContent = relogio ? "⏸ Pausa" : (i === 0 && resta === etapas[0][1] ? "▶ Iniciar cronómetro" : "▶ Continuar");
      botao.hidden = i >= etapas.length;
    };
    const muda = () => {
      i++; bip();
      if (i >= etapas.length) { clearInterval(relogio); relogio = null; resta = 0; fala("Terminado. Muito bem."); }
      else { resta = etapas[i][1]; fimEm = Date.now() + resta * 1000; fala(etapas[i][0]); }
      pinta();
    };
    const tique = () => {
      if (!botao.isConnected) { clearInterval(relogio); return; }
      resta = Math.round((fimEm - Date.now()) / 1000);
      if (resta <= 0) muda(); else pinta();
    };
    botao.addEventListener("click", () => {
      if (relogio) { clearInterval(relogio); relogio = null; }
      else { if (i === 0 && resta === etapas[0][1]) fala(etapas[0][0]); fimEm = Date.now() + resta * 1000; relogio = setInterval(tique, 250); }
      pinta();
    });
    pinta();
    return h("div", { class: "card crono" }, rot, tempo, info,
      h("div", { class: "linha" }, botao, h("button", { class: "btn sec", onclick: () => { if (i < etapas.length) { const corria = !!relogio; muda(); if (!corria) pinta(); } } }, "Saltar etapa")));
  }

  /* Mantém o ecrã ligado durante a sessão (quando o telemóvel deixa). */
  let trinco = null;
  async function mantemEcraLigado() {
    try { if (!trinco && navigator.wakeLock) { trinco = await navigator.wakeLock.request("screen"); trinco.addEventListener("release", () => { trinco = null; }); } } catch (e) { /* sem trinco */ }
  }

  function ecraAntes(a) {
    const s = sessaoAtual, pl = a.plano;
    const sintomas = new Set();
    const spo2 = h("input", { id: "a-spo2", type: "number", inputmode: "numeric", min: 70, max: 100, placeholder: "ex.: 95" });
    const fc = h("input", { id: "a-fc", type: "number", inputmode: "numeric", min: 30, max: 220, placeholder: "ex.: 80" });
    const sis = h("input", { id: "a-sis", type: "number", inputmode: "numeric", min: 60, max: 260, placeholder: "máxima, ex.: 130" });
    const dia = h("input", { id: "a-dia", type: "number", inputmode: "numeric", min: 30, max: 160, placeholder: "mínima, ex.: 80" });
    const saida = h("div", { "aria-live": "polite" });
    const ocIds = new Set(L.OCORRENCIAS.map(o => o.id));
    const verificar = () => {
      const v = L.verificaAntes({ spo2: spo2.value, fc: fc.value, sis: sis.value, dia: dia.value, sintomas: [...sintomas] });
      s.antes = { spo2: spo2.value, fc: fc.value };
      if (v.nivel === "parar") {
        saida.replaceChildren(h("div", { class: "alarme-ecra" }, h("h1", null, "⛔ Hoje não comece"), h("ul", null, v.msgs.map(m => h("li", null, m))), botoesEmergencia(),
          h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => {
            rascunho = { tipo: "casa", feita: false, mot: "Não me sentia bem", spo2: spo2.value, fc: fc.value, oc: [...sintomas].filter(x => ocIds.has(x)),
              nota: L.SINAIS.filter(x => sintomas.has(x.id)).map(x => x.nome).join(", ") };
            sessaoAtual = null; location.hash = "#registar";
          } }, "Registar que não fiz e avisar o fisioterapeuta"))));
        return;
      }
      if (v.nivel === "cuidado" && !saida.dataset.visto) {
        saida.dataset.visto = "1";
        saida.replaceChildren(h("div", { class: "card amarelo" }, v.msgs.map(m => h("p", null, m)), h("p", null, "Toque outra vez em «Começar» para continuar.")));
        return;
      }
      s.passo = 0; desenha(); scrollTo(0, 0);
    };
    poeAbas(ABAS_UT, "hoje");
    poe(
      topo("Antes de começar", "Verifique como se sente"),
      h("div", { class: "card" },
        h("p", { class: "rotulo" }, "Hoje tem algum destes sinais?"),
        h("div", { class: "escolhas" }, L.SINAIS.map(({ id, nome: t }) => h("button", { class: "escolha alarme", type: "button", "aria-pressed": "false",
          onclick: ev => { const b = ev.currentTarget; const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); on ? sintomas.add(id) : sintomas.delete(id); } }, t))),
        h("p", { class: "muted" }, "Se não tiver nenhum, avance.")),
      h("div", { class: "card" },
        h("h3", null, pl.ox ? "Oxímetro" : "Oxímetro (se tiver)"),
        h("label", { for: "a-spo2" }, "Oxigénio (SpO₂ %)"), spo2,
        h("label", { for: "a-fc" }, "Pulsação (batimentos por minuto)"), fc,
        h("p", { class: "muted" }, "Meça sentado, depois de 5 minutos de repouso. Se não tiver oxímetro, deixe em branco.")),
      h("details", { class: "card" }, h("summary", { class: "rotulo", style: "margin:0;cursor:pointer" }, "Tensão arterial (se tiver aparelho)"),
        h("label", { for: "a-sis" }, "Máxima (sistólica)"), sis, h("label", { for: "a-dia" }, "Mínima (diastólica)"), dia),
      h("div", { class: "card azul" }, h("p", { class: "rotulo", style: "margin-top:0" }, "Tenha à mão:"),
        h("ul", null, h("li", null, "Uma cadeira para descansar"), h("li", null, "Água"), h("li", null, "O broncodilatador de alívio"),
          h("li", null, "O oxigénio no débito que o médico receitou, se o usa (não o altere sozinho)"))),
      saida,
      h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: verificar }, "▶️ Começar")),
      h("div", { class: "rodape" }, h("a", { href: "#hoje", onclick: () => { sessaoAtual = null; } }, "Cancelar")));
  }

  /* ---------- registo ---------- */
  let rascunho = null;
  function ecraRegistar(a, params) {
    const r = Object.assign({ tipo: params.get("tipo") === "caminhada" ? "caminhada" : "casa", feita: null, min: "", feitos: [], ba: null, bp: null, spo2: "", fc: "", oc: [], nota: "", mot: "" }, rascunho || {});
    const parou = !!(rascunho && rascunho.parou);
    rascunho = null;
    const exs = P.exerciciosDoPlano(a.plano);
    const erro = h("p", { class: "erro", role: "alert" });

    const grupo = (opcoes, valor, aoMudar, cls) => {
      const box = h("div", { class: "escolhas " + (cls || "") });
      for (const [v, t] of opcoes) box.append(h("button", { class: "escolha", type: "button", "aria-pressed": String(valor === v), onclick: ev => {
        box.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); ev.currentTarget.setAttribute("aria-pressed", "true"); aoMudar(v);
      } }, t));
      return box;
    };
    const escalaBorg = (id, valor, aoMudar) => {
      const box = h("div", { class: "borg", role: "group", "aria-labelledby": id });
      for (const [n, t] of L.BORG) box.append(h("button", { type: "button", class: L.zonaBorg(n), "aria-pressed": String(valor === n), "aria-label": `${n}: ${t}`, onclick: ev => {
        box.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); ev.currentTarget.setAttribute("aria-pressed", "true"); aoMudar(n);
      } }, h("b", null, String(n)), h("span", null, t)));
      return box;
    };

    const zonaFeita = h("div");
    const zonaNao = h("div");
    const mostra = () => { zonaFeita.hidden = r.feita !== true; zonaNao.hidden = r.feita !== false; };

    const min = h("input", { id: "r-min", type: "number", inputmode: "numeric", min: 1, max: 240, value: r.min });
    const spo2 = h("input", { id: "r-spo2", type: "number", inputmode: "numeric", min: 70, max: 100, value: r.spo2 });
    const fc = h("input", { id: "r-fc", type: "number", inputmode: "numeric", min: 30, max: 220, value: r.fc });
    const nota = h("textarea", { id: "r-nota" }, r.nota || "");
    const outroMot = h("input", { id: "r-mot", type: "text", placeholder: "Escreva o motivo", value: r.mot || "" });
    const ocSel = new Set(r.oc || []);
    const feitos = new Set(r.feitos && r.feitos.length ? r.feitos : (r.tipo === "casa" ? [] : []));
    const passo = (n) => h("button", { type: "button", onclick: () => { min.value = Math.max(0, (Number(min.value) || 0) + n); } , "aria-label": (n > 0 ? "Mais " : "Menos ") + Math.abs(n) + " minutos" }, n > 0 ? "+" : "−");

    zonaFeita.append(
      h("div", { class: "card" },
        h("label", { for: "r-min" }, "Quantos minutos?"),
        h("div", { class: "num" }, passo(-5), min, passo(5)),
        r.tipo === "caminhada" ? [h("p", { class: "rotulo" }, "Que percurso fez?"),
          grupo([["verde", "🟢 Verde"], ["amarelo", "🟡 Amarelo"], ["vermelho", "🔴 Vermelho"], ["outro", "Outro caminho"]], r.per || null, v => { r.per = v; })] : null,
        r.tipo === "casa" ? [h("p", { class: "rotulo" }, "Que exercícios fez?"),
          exs.map(e => { const c = h("input", { type: "checkbox", value: e.id, checked: feitos.has(e.id), onchange: ev => ev.target.checked ? feitos.add(e.id) : feitos.delete(e.id) });
            return h("label", { class: "caixa" }, c, h("span", null, e.icone + " " + e.nome)); })] : null),
      h("div", { class: "card" },
        h("h3", { id: "t-ba" }, "Falta de ar no fim (0 a 10)"),
        h("p", { class: "muted" }, "0 = nada · 4 a 6 = o esforço certo · 7 ou mais = demasiado"),
        escalaBorg("t-ba", r.ba, v => { r.ba = v; })),
      h("div", { class: "card" },
        h("h3", { id: "t-bp" }, "Cansaço das pernas (0 a 10)"),
        escalaBorg("t-bp", r.bp, v => { r.bp = v; })),
      h("div", { class: "card" },
        h("h3", null, "Oxímetro (opcional)"),
        h("label", { for: "r-spo2" }, "Oxigénio (SpO₂ %)"), spo2,
        h("label", { for: "r-fc" }, "Pulsação"), fc));

    const motivos = ["Não me sentia bem", "Muita falta de ar", "Dores", "Sem tempo", "Frio ou chuva", "Outro"];
    zonaNao.append(h("div", { class: "card" }, h("p", { class: "rotulo" }, "Porquê?"),
      grupo(motivos.map(m => [m, m]), motivos.includes(r.mot) ? r.mot : (r.mot ? "Outro" : null), v => { r.mot = v; outroMot.hidden = v !== "Outro"; if (v === "Outro") outroMot.focus(); }), outroMot));
    outroMot.hidden = !(r.mot && !motivos.includes(r.mot));

    const guardar = () => {
      erro.textContent = "";
      if (r.feita == null) { erro.textContent = "Diga se fez a sessão."; return; }
      const reg = { id: novoId(), data: r.data || hoje(), tipo: r.tipo, feita: r.feita, oc: [...ocSel], nota: nota.value.trim() };
      if (r.feita) {
        if (r.ba == null || r.bp == null) { erro.textContent = "Escolha a falta de ar e o cansaço das pernas (0 a 10)."; return; }
        const s = spo2.value.trim(), f = fc.value.trim();
        if (s && (Number(s) < 50 || Number(s) > 100)) { erro.textContent = "O oxigénio tem de estar entre 50 e 100."; return; }
        if (f && (Number(f) < 30 || Number(f) > 230)) { erro.textContent = "A pulsação tem de estar entre 30 e 230."; return; }
        if (r.tipo === "caminhada" && r.per) reg.per = r.per;
        Object.assign(reg, { min: Number(min.value) || null, ba: r.ba, bp: r.bp, spo2: s ? Number(s) : null, fc: f ? Number(f) : null, fe: r.tipo === "casa" ? [...feitos] : null });
      } else {
        reg.mot = r.mot === "Outro" ? (outroMot.value.trim() || "Outro") : r.mot || "";
      }
      guardaRegisto(reg);
      depoisDeGuardar(reg);
    };

    poeAbas(ABAS_UT, "registar");
    poe(
      topo("Registar", r.tipo === "caminhada" ? "Caminhada" : "Sessão em casa"),
      parou ? h("div", { class: "card vermelho" }, h("p", null, h("b", null, "Parou a sessão. "), "Sente-se e descanse. Registe como se sente e as ocorrências.")) : null,
      h("div", { class: "card" },
        h("p", { class: "rotulo" }, "O que quer registar?"),
        grupo([["casa", "🏠 Sessão em casa"], ["caminhada", "🚶 Caminhada"]], r.tipo, v => { r.tipo = v; rascunho = { ...r, ba: r.ba, bp: r.bp }; desenhaRegisto(); }),
        h("p", { class: "rotulo" }, "Quando?"),
        grupo([[hoje(), "Hoje"], [L.somaDias(hoje(), -1), "Ontem"], [L.somaDias(hoje(), -2), "Anteontem"]], r.data || hoje(), v => { r.data = v; }),
        h("p", { class: "rotulo" }, "Fez a sessão?"),
        grupo([[true, "✅ Sim"], [false, "❌ Não"]], r.feita, v => { r.feita = v; mostra(); })),
      zonaFeita, zonaNao,
      h("div", { class: "card" },
        h("h3", null, "Ocorrências"),
        h("p", { class: "muted" }, "Toque nas que aconteceram. Se não houve nenhuma, avance."),
        h("div", { class: "escolhas" }, L.OCORRENCIAS.map(o => h("button", { type: "button", class: "escolha" + (o.alarme ? " alarme" : ""), "aria-pressed": String(ocSel.has(o.id)),
          onclick: ev => { const on = !ocSel.has(o.id); on ? ocSel.add(o.id) : ocSel.delete(o.id); ev.currentTarget.setAttribute("aria-pressed", on); } }, o.nome))),
        h("label", { for: "r-nota" }, "Nota (opcional)"), nota, h("div", { class: "linha" }, botaoDitar(nota))),
      erro,
      h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: guardar }, "💾 Guardar registo")),
      avisoClinico());
    mostra();
    function desenhaRegisto() { ecraRegistar(a, new URLSearchParams()); }
  }

  function depoisDeGuardar(reg) {
    const a = atual();
    const alertas = L.alertasDoRegisto(reg);
    const fisio = L.alertasFisio(a.plano, a.registos, hoje()).filter(x => x.tipo === "borg");
    const prog = reg.tipo === "casa" && reg.feita ? L.sugereProgressao(a.plano, a.registos) : null;
    const graves = alertas.filter(x => x.grave);
    poeAbas(ABAS_UT, "registar");
    if (graves.length || alertas.length) {
      poe(
        h("div", { class: "alarme-ecra", role: "alert" },
          h("h1", { tabindex: "-1" }, "⚠️ Atenção"),
          h("p", null, alertas.map(x => x.txt).join(" · ")),
          h("ol", null, h("li", null, "Pare o exercício e sente-se."), h("li", null, "Respire devagar com os lábios semicerrados."),
            h("li", null, "Use o broncodilatador de alívio, se o tiver."), h("li", null, "Se não melhorar em poucos minutos, ligue SNS 24 ou, se for grave, 112.")),
          botoesEmergencia()),
        h("div", { class: "card" }, h("h2", null, "Avise o seu fisioterapeuta"), h("p", null, "Ligue-lhe ou partilhe o resumo, para ele saber o que aconteceu."),
          botoesEnviar(a, "⚠️ ALERTA: " + alertas.map(x => x.txt).join("; "))),
        h("div", { class: "linha" }, h("a", { class: "btn", href: "#hoje" }, "Voltar ao início")), avisoClinico());
      fala("Atenção. Pare o exercício e sente-se. Se não melhorar, ligue SNS 24 ou 112.");
    } else {
      poe(
        topo("Registo guardado", dataPT(reg.data)),
        h("div", { class: "card verde" }, h("h2", null, "✅ Obrigado!"), h("p", null, reg.feita ? "Muito bem. Beba água e descanse." : "Fica registado. Na próxima sessão volte a tentar."),
          fisio.length ? h("p", null, h("b", null, "Teve muito esforço em duas sessões recentes. "), "Avise o seu fisioterapeuta.") : null),
        reg.tipo === "casa" && reg.feita ? h("div", { class: "card azul" }, h("p", null, h("b", null, `Esta semana: ${L.feitasNaSemana(a.plano, a.registos, reg.data)} de ${L.META_SEMANA} sessões.`))) : null,
        prog ? h("div", { class: "card verde" }, h("h3", null, "💪 Está a ficar mais forte"), h("p", null, prog.replace(/nível (\d)/, "nível $1 (fale com o seu fisioterapeuta)")),
          a.plano.nv < 3 ? h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => comecaGuiao(a.plano.nv + 1, a.plano.ox) }, `Passar ao nível ${a.plano.nv + 1}`)) : null) : null,
        fisio.length ? botoesEnviar(a, "Atenção: " + fisio[0].txt) : null,
        h("div", { class: "linha" }, h("a", { class: "btn", href: "#hoje" }, "Voltar ao início")), avisoClinico());
    }
    const t = app.querySelector("h1"); if (t) t.focus();
  }

  /* ---------- histórico ---------- */
  function grafico(registos) {
    const pts = registos.filter(r => r.feita && r.ba != null).slice(-20);
    if (pts.length < 2) return h("p", { class: "muted" }, "O gráfico aparece com 2 ou mais sessões registadas.");
    const W = 320, H = 150, px = 28, py = 12;
    const x = i => px + i * (W - px - 8) / (pts.length - 1), y = v => py + (10 - v) * (H - 2 * py) / 10;
    const linha = k => pts.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(Number(r[k])).toFixed(1)}`).join("");
    const d = h("div", { class: "grafico" });
    d.innerHTML = `<svg viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="Evolução da escala de Borg nas últimas ${pts.length} sessões">
      <rect x="${px}" y="${y(6)}" width="${W - px - 8}" height="${y(4) - y(6)}" fill="#FFF3CC"/>
      <rect x="${px}" y="${y(10)}" width="${W - px - 8}" height="${y(7) - y(10)}" fill="#FDE0DC"/>
      ${[0, 2, 4, 6, 8, 10].map(v => `<text x="${px - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#46607A">${v}</text><line x1="${px}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" stroke="#C9DBEE" stroke-width=".5"/>`).join("")}
      <path d="${linha("ba")}" fill="none" stroke="#1565C0" stroke-width="2.5"/>
      <path d="${linha("bp")}" fill="none" stroke="#E07B00" stroke-width="2.5" stroke-dasharray="5 3"/>
      ${pts.map((r, i) => `<circle cx="${x(i)}" cy="${y(Number(r.ba))}" r="3" fill="#1565C0"/>`).join("")}
      <text x="${px}" y="${H + 14}" font-size="11" fill="#1565C0">● Falta de ar</text><text x="${px + 100}" y="${H + 14}" font-size="11" fill="#E07B00">- - Pernas</text>
    </svg>`;
    return d;
  }
  function listaRegistos(registos) {
    if (!registos.length) return h("p", { class: "muted" }, "Ainda não há registos.");
    return h("ul", { class: "lista" }, registos.slice().reverse().map(r => h("li", null,
      h("b", null, diaPT(r.data)), " · ", r.tipo === "caminhada" ? "🚶 Caminhada" : "🏠 Sessão em casa", h("br"),
      r.feita ? [`${r.min ? r.min + " min · " : ""}Falta de ar `, h("span", { class: "etq " + ({ verde: "verd", amarelo: "amar", vermelho: "verm" })[L.zonaBorg(r.ba)] }, r.ba), " Pernas ",
        h("span", { class: "etq " + ({ verde: "verd", amarelo: "amar", vermelho: "verm" })[L.zonaBorg(r.bp)] }, r.bp), r.spo2 ? ` · SpO₂ ${r.spo2}%` : "", r.fc ? ` · FC ${r.fc}` : ""]
        : ["Não fez", r.mot ? `: ${r.mot}` : ""],
      (r.oc || []).length ? h("div", null, r.oc.map(o => h("span", { class: "etq " + (L.eAlarme(o) ? "verm" : "amar") }, L.nomeOcorrencia(o)))) : null,
      r.nota ? h("div", { class: "muted" }, "“" + r.nota + "”") : null)));
  }
  function ecraHistorico(a) {
    poeAbas(ABAS_UT, "historico");
    poe(topo("Histórico", "As suas sessões e o esforço"),
      h("div", { class: "card" }, h("h2", null, "Esforço (escala de Borg)"), grafico(a.registos)),
      h("div", { class: "card" }, h("h2", null, "Registos"), listaRegistos(a.registos),
        a.registos.length ? h("div", { class: "linha" }, h("button", { class: "btn prim", onclick: () => enviaAoFisio() }, "📤 Partilhar o resumo com o fisioterapeuta")) : null),
      avisoClinico());
  }

  /* ---------- ajuda e definições ---------- */
  function ecraAjuda(a) {
    const p = prefs();
    const muda = (k, v) => { const q = prefs(); q[k] = v; grava(K_PREF, q); aplicaPrefs(); };
    const hora = h("select", { id: "d-hora", onchange: ev => muda("hora", ev.target.value) },
      [["09:00", "De manhã (9:00)"], ["10:00", "A meio da manhã (10:00)"], ["15:00", "À tarde (15:00)"], ["18:00", "Ao fim do dia (18:00)"]].map(([v, t]) => h("option", { value: v, selected: v === p.hora }, t)));
    const diasL = p.diasLembrete || a.plano.d;
    const dias = h("div", { class: "escolhas" }, [1, 2, 3, 4, 5, 6, 0].map(i => h("label", { class: "caixa", style: "flex:1 1 120px" },
      h("input", { type: "checkbox", name: "dl", value: i, checked: diasL.includes(i), onchange: () => muda("diasLembrete", [...dias.querySelectorAll("input:checked")].map(x => Number(x.value))) }), L.DIAS_NOMES[i])));
    const niveis = h("div", { class: "escolhas" }, [1, 2, 3].map(v => h("button", { type: "button", class: "escolha", "aria-pressed": String(v === a.plano.nv), onclick: () => { if (v !== a.plano.nv) comecaGuiao(v, a.plano.ox); } }, "Nível " + v)));
    poeAbas(ABAS_UT, "ajuda");
    poe(topo("Ajuda", `Guião do nível ${a.plano.nv}`),
      cartaoQuandoParar(),
      h("div", { class: "card" }, h("h2", null, "O seu nível"),
        h("p", { class: "muted" }, "Mude de nível quando o fisioterapeuta disser. Regra do guião: quando a falta de ar e o cansaço ficam abaixo de 4 em duas sessões seguidas, aumente primeiro as repetições ou o tempo de marcha."),
        niveis,
        h("label", { class: "caixa", style: "margin-top:10px" }, h("input", { type: "checkbox", checked: !!a.plano.ox, onchange: ev => { const u = ut(); u.planos[u.atual].plano.ox = ev.target.checked; grava(K_UT, u); } }), "Tenho oxímetro em casa")),
      h("div", { class: "card" }, h("h2", null, "Ver e ouvir melhor"),
        h("label", { class: "caixa" }, h("input", { type: "checkbox", checked: !!p.letra, onchange: ev => muda("letra", ev.target.checked) }), "Letra maior"),
        h("label", { class: "caixa" }, h("input", { type: "checkbox", checked: !!p.contraste, onchange: ev => muda("contraste", ev.target.checked) }), "Mais contraste"),
        h("p", { class: "muted" }, "Em cada exercício, toque em «Ouvir» para ouvir as instruções. Um familiar pode ajudar a usar a aplicação.")),
      h("div", { class: "card" }, h("h2", null, "Lembretes"),
        h("p", { class: "muted" }, "Escolha 2 dias, não seguidos, e a hora. Os lembretes vão para o calendário do telemóvel, com aviso 15 minutos antes."),
        dias,
        h("label", { for: "d-hora" }, "A que horas?"), hora,
        h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => lembretes(a) }, "📅 Pôr lembretes no calendário"))),
      h("div", { class: "card" }, h("h2", null, "Guião e diário em papel"),
        h("p", { class: "muted" }, "Para imprimir e ter em casa, ou para quem não usa o telemóvel."),
        h("div", { class: "linha" }, h("a", { class: "btn", href: "#papel" }, "🖨️ Ver o guião para imprimir"),
          h("a", { class: "btn", href: "manual-respirar.pdf", target: "_blank", rel: "noopener" }, "📘 Manual em papel (PDF)"))),
      h("div", { class: "card" }, h("h2", null, "Privacidade"),
        h("ul", { class: "muted" },
          h("li", null, "Os seus registos ficam só neste telemóvel. Funciona sem internet."),
          h("li", null, "Só sai informação quando toca em «Partilhar o resumo» e escolhe a conversa."),
          h("li", null, "Pode apagar aqui os seus dados a qualquer momento.")),
        h("div", { class: "linha" }, h("button", { class: "btn perigo", onclick: () => {
          if (!confirm("Apagar todos os registos deste telemóvel e recomeçar? Não é possível desfazer.")) return;
          const u = ut(); delete u.planos[u.atual]; u.atual = null; grava(K_UT, u); location.hash = "#inicio"; desenha();
        } }, "Apagar os meus dados e recomeçar"))),
      h("div", { class: "rodape" }, h("a", { href: "instalar.html" }, "Instalar a aplicação / partilhar")),
      avisoClinico());
  }
  function lembretes(a) {
    const d = prefs().diasLembrete || a.plano.d;
    if (!d.length) { toast("Escolha pelo menos um dia."); return; }
    const ics = L.criaIcs({ plano: { ...a.plano, d }, hora: prefs().hora, agoraISO: new Date().toISOString(), url: base() });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) location.assign(url);
    else { const l = h("a", { href: url, download: "lembretes-respirar.ics" }); document.body.append(l); l.click(); l.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast("Abra o ficheiro guardado para pôr os lembretes no calendário.");
  }

  /* Folha para imprimir: plano do Apêndice C com figuras, quando parar, o ginásio em casa e o diário semanal. */
  function ecraPapel(a) {
    const pl = a.plano, exs = P.exerciciosDoPlano(pl);
    const fig = e => {
      if (typeof figuraSvgEstatica !== "function" || typeof FIGURAS === "undefined" || !FIGURAS[e.figura]) return null;
      const d = h("div", { class: "papel-fig" }); d.innerHTML = figuraSvgEstatica({ ...FIGURAS[e.figura], nome: e.nome }, 1); return d;
    };
    const linhasDiario = [];
    for (let sem = L.SEMANA_INICIO_CASA; sem <= L.SEMANAS; sem++) {
      const tipos = ["Sessão em casa", "Sessão em casa"].concat(L.mesDoPrograma(sem) >= 2 ? ["Caminhada"] : []);
      tipos.forEach((t, i) => linhasDiario.push(h("tr", null, i === 0 ? h("td", { rowspan: tipos.length }, h("b", null, "Semana " + (sem - L.SEMANA_INICIO_CASA + 1))) : null,
        h("td", null, t), h("td", null, "☐ Sim ☐ Não"), h("td"), h("td"), h("td"), h("td"))));
    }
    poeAbas(null);
    poe(h("div", { class: "nao-imprimir linha" }, h("button", { class: "btn prim", onclick: () => print() }, "🖨️ Imprimir"), h("a", { class: "btn", href: "#ajuda" }, "← Voltar")),
      topo("O meu guião de exercícios em casa", `Nível ${pl.nv} · 2 sessões por semana, durante 10 semanas`),
      h("div", { class: "card" }, h("p", null, "2 sessões por semana em casa (40 a 60 minutos), com um dia de descanso entre elas. A falta de ar deve ficar entre 4 e 6 (escala de 0 a 10). Tenha o broncodilatador de alívio por perto."),
        pl.o2 ? h("p", null, h("b", null, "Oxigénio: "), pl.o2) : null, pl.nota ? h("p", null, h("b", null, "Nota: "), pl.nota) : null),
      h("div", { class: "papel-ex" }, exs.map(e => h("div", { class: "card" }, h("div", { class: "bloco" }, e.bloco), h("h3", null, e.icone + " " + e.nome), fig(e), h("p", null, h("b", null, e.dose)), e.como ? h("p", { class: "muted" }, e.como) : null))),
      h("div", { class: "card vermelho" }, h("h3", null, "Quando parar e pedir ajuda"), h("p", null, P.QUANDO_PARAR.join(" · ") + "."),
        h("p", null, h("b", null, "Pare, sente-se e registe. Se não melhorar, ligue SNS 24 (808 24 24 24) ou 112."))),
      h("div", { class: "card" }, h("h3", null, "O seu ginásio em casa"), h("p", null, "Cadeira firme sem braços e sem rodas, bancada ou lava-loiça, um degrau com corrimão, parede, garrafas de água de 0,5 L, 1 L e 1,5 L, meia grossa com 1 kg de arroz. A banda elástica é oferecida pelo projeto.")),
      h("div", { class: "card papel-diario" }, h("h2", null, "Diário semanal"),
        h("p", { class: "muted" }, "Falta de ar e cansaço das pernas de 0 a 10. Tenha o diário consigo nos contactos telefónicos. No fim de cada semana: teve alguma exacerbação, queda ou ida à urgência?"),
        h("table", null, h("thead", null, h("tr", null, ["Semana", "Tipo", "Fiz?", "Minutos", "Falta de ar", "Pernas", "Ocorrências"].map(t => h("th", null, t)))), h("tbody", null, linhasDiario))),
      avisoClinico());
  }

  /* =================================================================
     ROTAS
     ================================================================= */
  function desenha() {
    aplicaPrefs();
    const hash = location.hash.slice(1);
    const [rota, query] = hash.split("?");
    const params = new URLSearchParams(query || "");
    const partes = rota.split("/").map(decodeURIComponent);
    const a = atual();
    if (!a || partes[0] === "inicio") return ecraInicio();
    if (partes[0] === "sessao") return ecraSessao(a);
    if (partes[0] === "registar") return ecraRegistar(a, params);
    if (partes[0] === "historico") return ecraHistorico(a);
    if (partes[0] === "ajuda") return ecraAjuda(a);
    if (partes[0] === "papel") return ecraPapel(a);
    return ecraHoje(a);
  }
  addEventListener("hashchange", () => { desenha(); scrollTo(0, 0); });
  desenha();

  /* Funciona sem rede depois da primeira visita. */
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
