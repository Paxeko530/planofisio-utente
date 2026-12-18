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
  const K_UT = "respirar-utente-v1", K_FI = "respirar-fisio-v1", K_PREF = "respirar-prefs-v1";
  const ut = () => le(K_UT, { atual: null, planos: {} });
  const fi = () => le(K_FI, { utentes: {}, fisio: { nome: "", tel: "" } });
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

  /* ---------- QR ---------- */
  function qrSvg(texto) {
    const q = qrcode(0, "M"); q.addData(texto, "Byte"); q.make();
    const d = h("div", { class: "qr" }); d.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: "Código QR" }); return d;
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
  const ABAS_FI = [["fisio", "👥", "Utentes"], ["fisio/novo", "➕", "Novo plano"], ["fisio/importar", "📥", "Importar"], ["fisio/definicoes", "⚙️", "Definições"]];

  function cartaoQuandoParar() {
    const txt = "Pare, sente-se e registe se tiver: " + P.QUANDO_PARAR.join("; ") + ". Se não melhorar, ligue SNS 24, 808 24 24 24, ou 112.";
    return h("div", { class: "card vermelho" },
      h("h2", { style: "color:#5c130e" }, "Quando parar e pedir ajuda"),
      h("ul", null, P.QUANDO_PARAR.map(t => h("li", null, t))),
      h("p", null, h("b", null, "Pare, sente-se e registe. Se não melhorar:")),
      botoesEmergencia(), h("div", { class: "linha" }, botaoOuvir(txt, "Ouvir quando parar")));
  }
  function botoesEmergencia() {
    return h("div", { class: "linha" },
      h("a", { class: "btn prim tel", href: "tel:808242424" }, "📞 SNS 24 · 808 24 24 24"),
      h("a", { class: "btn perigo tel", href: "tel:112" }, "🚑 112"));
  }

  /* ---------- enviar registos ao fisioterapeuta ---------- */
  function linkRegistos(a) { return base() + "#r=" + L.codifica(L.compactaRegistos(a.cod, a.registos)); }
  function mensagemRegistos(a, motivo) {
    const ult = a.registos.slice(-6).map(L.textoRegisto);
    return [`Respirar em Comunidade — ${a.plano.n || "utente"} (${a.cod})`, motivo || "", ...ult, "", "Abrir no painel do fisioterapeuta:", linkRegistos(a)].filter((x, i) => x !== "" || i > 1).join("\n");
  }
  function enviaAoFisio(motivo) {
    const a = atual(); if (!a) return;
    const texto = mensagemRegistos(a, motivo);
    const u = ut(); if (u.planos[a.cod]) { u.planos[a.cod].enviados = a.registos.length; grava(K_UT, u); }
    if (a.plano.tel) { window.open("https://wa.me/" + a.plano.tel + "?text=" + encodeURIComponent(texto), "_blank", "noopener"); return; }
    if (navigator.share) { navigator.share({ text: texto }).catch(() => {}); return; }
    mostraCopia(texto);
  }
  function mostraCopia(texto) {
    const area = h("textarea", { readonly: true, rows: 6, "aria-label": "Mensagem" }, texto);
    const cx = h("div", { class: "card azul", id: "copia" }, h("p", null, h("b", null, "Copie esta mensagem e envie-a ao seu fisioterapeuta")), area,
      h("div", { class: "linha" }, h("button", { class: "btn prim", onclick: async () => {
        try { await navigator.clipboard.writeText(texto); toast("Mensagem copiada."); } catch (e) { area.select(); }
      } }, "Copiar")));
    const v = document.getElementById("copia"); if (v) v.remove();
    app.prepend(cx); scrollTo(0, 0);
  }
  function botoesEnviar(a, motivo) {
    const tel = a.plano.tel;
    return h("div", { class: "linha" },
      h("button", { class: "btn prim grande", onclick: () => enviaAoFisio(motivo) }, h("span", { class: "icone", "aria-hidden": "true" }, "📤"),
        tel ? "Enviar por WhatsApp ao fisioterapeuta" : "Enviar ao fisioterapeuta"),
      tel ? h("a", { class: "btn", href: "sms:+" + tel + "?body=" + encodeURIComponent(mensagemRegistos(a, motivo)) }, "Enviar por SMS") : null,
      tel ? h("a", { class: "btn", href: "tel:+" + tel }, "📞 Ligar ao fisioterapeuta") : null);
  }

  /* =================================================================
     UTENTE
     ================================================================= */
  function ecraInicio() {
    poeAbas(null);
    poe(
      topo("Bem-vindo", "Programa de exercício em casa para quem tem doença respiratória crónica"),
      h("div", { class: "card azul" },
        h("h2", null, "Sou utente"),
        h("p", null, "O seu fisioterapeuta dá-lhe um código QR ou um link com o seu plano. O plano fica guardado neste telemóvel e funciona sem internet."),
        h("div", { class: "linha" }, h("a", { class: "btn prim grande", href: "#abrir-plano" }, h("span", { class: "icone", "aria-hidden": "true" }, "📷"), "Abrir o meu plano")),
        h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => { importaPlano(planoDemo(), true); } }, "Experimentar com um plano de demonstração"))),
      cartaoInstalar(),
      h("div", { class: "card" },
        h("h2", null, "Sou fisioterapeuta"),
        h("p", null, "Crie o plano de cada utente, envie-o por link ou QR e acompanhe os registos."),
        h("div", { class: "linha" }, h("a", { class: "btn prim", href: "#fisio" }, "Abrir o painel do fisioterapeuta"))),
      h("div", { class: "rodape" }, h("a", { href: "instalar.html" }, "Instalar a aplicação neste telemóvel")),
      avisoClinico());
  }

  function planoDemo() {
    return L.validaPlano({ c: "DEMO-01", n: "Maria", nv: 1, ini: L.somaDias(hoje(), -16), d: [L.diaSemana(hoje()), (L.diaSemana(hoje()) + 3) % 7], cam: true, ox: true, nf: "Sofia", nota: "Plano de demonstração." });
  }

  function importaPlano(plano, demo) {
    const u = ut();
    const ant = u.planos[plano.c];
    u.planos[plano.c] = { plano, registos: ant ? ant.registos : [], recebido: new Date().toISOString() };
    u.atual = plano.c;
    grava(K_UT, u);
    history.replaceState(null, "", base() + "#hoje");
    toast(ant ? "Plano atualizado pelo fisioterapeuta." : demo ? "Plano de demonstração aberto." : "Plano guardado neste telemóvel.");
    desenha();
  }

  function ecraHoje(a) {
    const pl = a.plano, d = hoje();
    const sem = L.semanaDoPrograma(pl.ini, d);
    const ad = L.adesao(pl, a.registos, d);
    const exs = P.exerciciosDoPlano(pl);
    const inicioCasa = L.somaDias(pl.ini, (L.SEMANA_INICIO_CASA - 1) * 7);
    const diaSessao = L.eDiaDeSessao(pl, d);
    const jaRegistou = a.registos.some(r => r.data === d && r.tipo === "casa");
    let proxima = null;
    for (let i = 1; i <= 7; i++) { const s = L.somaDias(d, i); if (L.eDiaDeSessao(pl, s)) { proxima = s; break; } }
    const fim = sem > L.SEMANAS;

    const estado = fim ? h("div", { class: "card verde" }, h("h2", null, "Terminou as 12 semanas!"), h("p", null, "Continue ativo: caminhadas, aulas do município e os exercícios que aprendeu."))
      : sem < L.SEMANA_INICIO_CASA ? h("div", { class: "card azul" }, h("p", null, `As sessões em casa começam na semana 3 (${diaPT(inicioCasa)}). Até lá, faça as sessões no centro de saúde. Pode ir vendo os exercícios.`))
      : jaRegistou ? h("div", { class: "card verde" }, h("h2", null, "✅ Sessão de hoje registada"), h("p", null, "Muito bem! Descanse e beba água."))
      : diaSessao ? h("div", { class: "card azul" }, h("h2", null, "Hoje é dia de exercício"), h("p", null, "Cerca de 40 a 60 minutos. Tenha o broncodilatador de alívio por perto."),
          h("div", { class: "linha" }, h("a", { class: "btn prim grande", href: "#sessao" }, h("span", { class: "icone", "aria-hidden": "true" }, "▶️"), "Começar a sessão")))
      : h("div", { class: "card" }, h("p", null, "Hoje não tem sessão em casa marcada.", proxima ? ` Próxima: ${diaPT(proxima)}.` : ""),
          L.mesDoPrograma(sem) >= 2 && pl.cam ? h("p", null, "Pode fazer uma caminhada e registá-la.") : null,
          h("div", { class: "linha" }, h("a", { class: "btn", href: "#sessao" }, "Fazer uma sessão mesmo assim"), h("a", { class: "btn", href: "#registar?tipo=caminhada" }, "Registar caminhada")));

    poeAbas(ABAS_UT, "hoje");
    poe(
      topo(`Olá${pl.n ? ", " + pl.n : ""}!`, fim ? "Programa concluído" : sem >= 1 ? `Semana ${sem} de 12 · Nível ${pl.nv}` : `O programa começa a ${dataPT(pl.ini)}`),
      estado,
      cartaoInstalar(),
      h("div", { class: "card" },
        h("h2", null, "O seu progresso"),
        h("p", null, `${ad.feitas} de ${L.SESSOES_CASA} sessões em casa feitas`, ad.caminhadas ? ` · ${ad.caminhadas} caminhadas` : ""),
        h("div", { class: "barra-prog", role: "img", "aria-label": `${ad.feitas} de ${L.SESSOES_CASA} sessões` }, h("i", { style: `width:${Math.min(100, ad.feitas / L.SESSOES_CASA * 100)}%` })),
        sem >= L.SEMANA_INICIO_CASA && !fim ? faixaSemana(a) : null,
        h("p", { class: "muted" }, "Dias das sessões: " + listaPT(pl.d.map(i => L.DIAS_NOMES[i])) + "."),
        a.registos.length > (a.enviados || 0) ? h("div", { class: "card amarelo", style: "margin:12px 0 0" },
          h("p", null, h("b", null, `${a.registos.length - (a.enviados || 0)} registo(s) por enviar ao fisioterapeuta.`)),
          h("div", { class: "linha" }, h("button", { class: "btn prim", onclick: () => { enviaAoFisio(); setTimeout(desenha, 500); } }, "📤 Enviar agora")))
          : a.registos.length ? h("p", { class: "muted" }, "✓ Registos enviados ao fisioterapeuta.") : null),
      pl.nota ? h("div", { class: "card amarelo" }, h("b", null, "Nota do fisioterapeuta: "), pl.nota) : null,
      cartaoDica(d),
      pl.o2 ? h("div", { class: "card amarelo" }, h("b", null, "Oxigénio: "), pl.o2) : null,
      h("h2", { style: "margin:18px 0 4px" }, "Os seus exercícios"),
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
    const fala_ = `${e.nome}. ${e.dose} ${e.dica || ""}`;
    const corpo = h("div", { class: "ex-corpo" });
    const det = h("details", { class: "card ex", ontoggle: () => {
      if (det.open && !corpo.firstChild) corpo.append(...[figura(e), e.dica ? h("p", { class: "dica" }, "💡 " + e.dica) : null, h("div", { class: "linha" }, botaoOuvir(fala_, "Ouvir: " + e.nome))].filter(Boolean));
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
      ios ? h("p", null, "Toque em Partilhar (quadrado com seta) e depois em «Adicionar ao ecrã principal». Depois de instalar, abra a aplicação e leia outra vez o código QR do seu plano.")
        : h("p", null, "Fica com um ícone no ecrã principal e abre sem internet."),
      h("div", { class: "linha" }, !ios ? h("button", { class: "btn prim", onclick: () => { pedidoInstalar.prompt(); pedidoInstalar.userChoice.finally(() => { pedidoInstalar = null; desenha(); }); } }, "Instalar") : null, fechar));
  }

  /* ---------- abrir o plano: ler o QR com a câmara ou colar o link ---------- */
  let camara = null;
  function paraCamara() { if (camara) { camara.getTracks().forEach(t => t.stop()); camara = null; } }
  addEventListener("hashchange", paraCamara);
  function carregaJsQR() {
    if (window.jsQR) return Promise.resolve();
    return new Promise((ok, falha) => { const s = h("script", { src: "jsqr.js" }); s.onload = ok; s.onerror = falha; document.head.append(s); });
  }
  function recebeTexto(texto, erro) {
    const l = L.leLinkColado(texto);
    const pl = l && l.tipo === "p" ? L.validaPlano(l.dados) : null;
    if (!pl) { erro.textContent = "Este código não é um plano do Respirar em Comunidade. Peça outro ao seu fisioterapeuta."; return false; }
    paraCamara(); importaPlano(pl); return true;
  }
  function ecraAbrirPlano() {
    const erro = h("p", { class: "erro", role: "alert" });
    const video = h("video", { class: "leitor", playsinline: true, muted: true, hidden: true, "aria-label": "Imagem da câmara" });
    const campo = h("input", { id: "ap-link", type: "url", placeholder: "Cole aqui o link do plano", autocomplete: "off" });
    const ler = async () => {
      erro.textContent = "";
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { erro.textContent = "Este telemóvel não deixa usar a câmara aqui. Use a câmara normal do telemóvel ou cole o link."; return; }
      try {
        await carregaJsQR();
        camara = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      } catch (e) { erro.textContent = "Não foi possível abrir a câmara. Autorize o acesso à câmara ou cole o link."; return; }
      video.srcObject = camara; video.hidden = false; await video.play().catch(() => {});
      const tela = document.createElement("canvas"), cx = tela.getContext("2d", { willReadFrequently: true });
      const passo = () => {
        if (!camara || !video.isConnected) return paraCamara();
        if (video.readyState >= 2 && video.videoWidth) {
          tela.width = video.videoWidth; tela.height = video.videoHeight; cx.drawImage(video, 0, 0);
          const c = window.jsQR(cx.getImageData(0, 0, tela.width, tela.height).data, tela.width, tela.height, { inversionAttempts: "dontInvert" });
          if (c && c.data && recebeTexto(c.data, erro)) return;
        }
        requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    };
    poeAbas(atual() ? ABAS_UT : null, "ajuda");
    poe(topo("Abrir o meu plano", "Leia o código QR que o fisioterapeuta lhe deu"),
      h("div", { class: "card" },
        h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: ler }, h("span", { class: "icone", "aria-hidden": "true" }, "📷"), "Ler o código QR")),
        video,
        h("p", { class: "muted" }, "Aponte a câmara para o código. Quando o ler, o plano abre sozinho.")),
      h("div", { class: "card" },
        h("label", { for: "ap-link" }, "Ou cole o link do plano"), campo,
        h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => recebeTexto(campo.value, erro) }, "Abrir"))),
      erro,
      h("div", { class: "rodape" }, h("a", { href: atual() ? "#hoje" : "#inicio" }, "← Voltar")));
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
      h("div", { class: "card ex" }, figura(e), h("p", { class: "dose" }, e.dose), e.dica ? h("p", { class: "dica" }, "💡 " + e.dica) : null,
        h("div", { class: "linha" }, botaoOuvir(`${e.nome}. ${e.dose} ${e.dica || ""}`, "Ouvir: " + e.nome))),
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
    const saida = h("div", { "aria-live": "polite" });
    const sint = [["febre", "Febre"], ["peito", "Dor ou aperto no peito"], ["ar", "Falta de ar maior do que o habitual"], ["tont", "Tonturas ou palpitações"]];
    const verificar = () => {
      const v = L.verificaAntes({ spo2: spo2.value, fc: fc.value, sintomas: [...sintomas] });
      s.antes = { spo2: spo2.value, fc: fc.value };
      if (v.nivel === "parar") {
        saida.replaceChildren(h("div", { class: "alarme-ecra" }, h("h1", null, "⛔ Hoje não comece"), h("ul", null, v.msgs.map(m => h("li", null, m))), botoesEmergencia(),
          h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => {
            rascunho = { tipo: "casa", feita: false, mot: "Não me sentia bem", spo2: spo2.value, fc: fc.value, oc: [...sintomas] };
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
        h("div", { class: "escolhas" }, sint.map(([id, t]) => h("button", { class: "escolha alarme", type: "button", "aria-pressed": "false",
          onclick: ev => { const b = ev.currentTarget; const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); on ? sintomas.add(id) : sintomas.delete(id); } }, t))),
        h("p", { class: "muted" }, "Se não tiver nenhum, avance.")),
      h("div", { class: "card" },
        h("h3", null, pl.ox ? "Oxímetro" : "Oxímetro (se tiver)"),
        h("label", { for: "a-spo2" }, "Oxigénio (SpO₂ %)"), spo2,
        h("label", { for: "a-fc" }, "Pulsação (batimentos por minuto)"), fc,
        h("p", { class: "muted" }, "Meça sentado, depois de 5 minutos de repouso. Se não tiver oxímetro, deixe em branco.")),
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
        h("div", { class: "card" }, h("h2", null, "Avise o seu fisioterapeuta"), h("p", null, "Envie já os seus registos para o fisioterapeuta saber o que aconteceu."),
          botoesEnviar(a, "⚠️ ALERTA: " + alertas.map(x => x.txt).join("; "))),
        h("div", { class: "linha" }, h("a", { class: "btn", href: "#hoje" }, "Voltar ao início")), avisoClinico());
      fala("Atenção. Pare o exercício e sente-se. Se não melhorar, ligue SNS 24 ou 112.");
    } else {
      poe(
        topo("Registo guardado", dataPT(reg.data)),
        h("div", { class: "card verde" }, h("h2", null, "✅ Obrigado!"), h("p", null, reg.feita ? "Muito bem. Beba água e descanse." : "Fica registado. Na próxima sessão volte a tentar."),
          fisio.length ? h("p", null, h("b", null, "Teve muito esforço em duas sessões recentes. "), "Avise o seu fisioterapeuta.") : null),
        h("div", { class: "card" }, h("h3", null, "Enviar ao fisioterapeuta"), h("p", { class: "muted" }, "Os registos ficam neste telemóvel até os enviar."),
          botoesEnviar(a, fisio.length ? "Atenção: " + fisio[0].txt : "")),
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
        a.registos.length ? h("div", { class: "linha" }, h("button", { class: "btn prim", onclick: () => enviaAoFisio() }, "📤 Enviar ao fisioterapeuta")) : null),
      avisoClinico());
  }

  /* ---------- ajuda e definições ---------- */
  function ecraAjuda(a) {
    const p = prefs();
    const muda = (k, v) => { const q = prefs(); q[k] = v; grava(K_PREF, q); aplicaPrefs(); };
    const hora = h("select", { id: "d-hora", onchange: ev => muda("hora", ev.target.value) },
      [["09:00", "De manhã (9:00)"], ["10:00", "A meio da manhã (10:00)"], ["15:00", "À tarde (15:00)"], ["18:00", "Ao fim do dia (18:00)"]].map(([v, t]) => h("option", { value: v, selected: v === p.hora }, t)));
    poeAbas(ABAS_UT, "ajuda");
    poe(topo("Ajuda", a.plano.nf ? "Fisioterapeuta: " + a.plano.nf : ""),
      cartaoQuandoParar(),
      a.plano.tel ? h("div", { class: "card" }, h("h2", null, "O seu fisioterapeuta"), h("div", { class: "linha" }, h("a", { class: "btn prim", href: "tel:+" + a.plano.tel }, "📞 Ligar"), h("a", { class: "btn", href: "https://wa.me/" + a.plano.tel, target: "_blank", rel: "noopener" }, "WhatsApp"))) : null,
      h("div", { class: "card" }, h("h2", null, "Ver e ouvir melhor"),
        h("label", { class: "caixa" }, h("input", { type: "checkbox", checked: !!p.letra, onchange: ev => muda("letra", ev.target.checked) }), "Letra maior"),
        h("label", { class: "caixa" }, h("input", { type: "checkbox", checked: !!p.contraste, onchange: ev => muda("contraste", ev.target.checked) }), "Mais contraste"),
        h("p", { class: "muted" }, "Em cada exercício, toque em «Ouvir» para ouvir as instruções. Um familiar pode ajudar a usar a aplicação.")),
      h("div", { class: "card" }, h("h2", null, "Lembretes"),
        h("p", { class: "muted" }, "Põe as sessões no calendário do telemóvel, com aviso 15 minutos antes."),
        h("label", { for: "d-hora" }, "A que horas?"), hora,
        h("div", { class: "linha" }, h("button", { class: "btn", onclick: () => lembretes(a) }, "📅 Pôr lembretes no calendário"))),
      h("div", { class: "card" }, h("h2", null, "Privacidade"),
        h("ul", { class: "muted" },
          h("li", null, "O plano e os seus registos ficam só neste telemóvel. Funciona sem internet."),
          h("li", null, "Só envia informação quando toca em «Enviar ao fisioterapeuta» e escolhe a conversa."),
          h("li", null, "Pode apagar aqui os seus dados a qualquer momento.")),
        h("div", { class: "linha" }, h("button", { class: "btn perigo", onclick: () => {
          if (!confirm("Apagar o plano e todos os registos deste telemóvel? Não é possível desfazer.")) return;
          const u = ut(); delete u.planos[u.atual]; u.atual = Object.keys(u.planos)[0] || null; grava(K_UT, u); location.hash = "#inicio"; desenha();
        } }, "Apagar os meus dados"))),
      h("div", { class: "rodape" }, h("a", { href: "instalar.html" }, "Instalar a aplicação / partilhar"), " · ", h("a", { href: "#fisio" }, "Área do fisioterapeuta")),
      avisoClinico());
  }
  function lembretes(a) {
    const ics = L.criaIcs({ plano: a.plano, hora: prefs().hora, agoraISO: new Date().toISOString(), url: base() });
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) location.assign(url);
    else { const l = h("a", { href: url, download: "lembretes-respirar.ics" }); document.body.append(l); l.click(); l.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast("Abra o ficheiro guardado para pôr os lembretes no calendário.");
  }

  /* =================================================================
     FISIOTERAPEUTA
     ================================================================= */
  /* Link curto: deixa de fora os campos vazios ou por omissão (o QR fica mais fácil de ler). */
  function linkPlano(pl) {
    const c = {};
    for (const [k, v] of Object.entries(pl)) {
      if (v === "" || v === false || (Array.isArray(v) && !v.length) || (k === "v") || (k === "ver" && v === 1) || (k === "cam" && v === true)) continue;
      c[k] = v;
    }
    if (pl.cam === false) c.cam = false;
    return base() + "#p=" + L.codifica(c);
  }

  /* Utentes de exemplo, para experimentar o painel sem dados reais. */
  function carregaExemplos() {
    const d = hoje(), f = fi();
    const dSem = n => L.somaDias(d, n);
    const mk = (c, n, nv, diasAtras, dias, regs) => {
      const plano = L.validaPlano({ c, n, nv, ini: dSem(-diasAtras), d: dias, cam: true, ox: true, nf: f.fisio.nome || "Fisioterapeuta", nota: "Utente de exemplo." });
      f.utentes[c] = { plano, registos: L.juntaRegistos([], regs.map((r, i) => ({ id: c + i, tipo: "casa", feita: true, ...r }))), exemplo: true };
    };
    mk("EX-01", "Maria", 1, 40, [1, 4], [
      { data: dSem(-24), min: 40, ba: 5, bp: 4, spo2: 93 }, { data: dSem(-21), min: 42, ba: 5, bp: 5, spo2: 92 },
      { data: dSem(-17), min: 45, ba: 7, bp: 6, spo2: 90, oc: ["ar"], nota: "Muita falta de ar a subir o degrau." },
      { data: dSem(-14), feita: false, mot: "Muita falta de ar" }, { data: dSem(-10), min: 35, ba: 8, bp: 6, spo2: 87, oc: ["tont"] }]);
    mk("EX-02", "António", 2, 55, [2, 5], Array.from({ length: 10 }, (_, i) => ({ data: dSem(-41 + i * 4), min: 45 + i, ba: Math.max(2, 6 - Math.floor(i / 2)), bp: Math.max(2, 5 - Math.floor(i / 3)), spo2: 94 + (i % 3) }))
      .concat([{ data: dSem(-6), tipo: "caminhada", min: 25, ba: 4, bp: 3, per: "amarelo" }]));
    mk("EX-03", "Rosa", 1, 30, [1, 3], [{ data: dSem(-16), min: 30, ba: 4, bp: 5, oc: ["musc"] }]);
    grava(K_FI, f); toast("3 utentes de exemplo carregados."); desenha();
  }

  function ecraFisio() {
    const f = fi(), d = hoje();
    const info = Object.entries(f.utentes).map(([cod, u]) => {
      const al = u.plano ? L.alertasFisio(u.plano, u.registos, d) : [];
      const ult = u.registos.length ? u.registos[u.registos.length - 1].data : null;
      return { cod, u, al, graves: al.filter(x => x.grave).length, ult };
    }).sort((x, y) => (y.graves - x.graves) || (x.cod < y.cod ? -1 : 1));
    const comAlerta = info.filter(x => x.graves).length;
    poeAbas(ABAS_FI, "fisio");
    poe(topo("Painel do fisioterapeuta", "Utentes em programa domiciliário de 12 semanas"),
      info.length ? h("div", { class: "tiles" },
        h("div", { class: "tile" }, h("b", null, String(info.length)), h("span", null, "Utentes")),
        h("div", { class: "tile" + (comAlerta ? " tile-alerta" : "") }, h("b", null, String(comAlerta)), h("span", null, "Com alertas para contactar"))) : null,
      info.length ? h("div", { class: "card" }, h("ul", { class: "lista" }, info.map(({ cod, u, al, graves, ult }) => {
        const ad = u.plano ? L.adesao(u.plano, u.registos, d) : null;
        const sem = u.plano ? L.semanaDoPrograma(u.plano.ini, d) : 0;
        return h("li", null, h("a", { class: "item", href: "#fisio/u/" + encodeURIComponent(cod) },
          h("div", null, h("b", null, cod), u.plano && u.plano.n ? " · " + u.plano.n : "", u.exemplo ? h("span", { class: "etq" }, "exemplo") : null, h("br"),
            h("span", { class: "muted" }, u.plano ? `Semana ${Math.max(0, Math.min(sem, 12))} · Nível ${u.plano.nv} · ${ad.feitas}/${ad.previstas} sessões` : "Sem plano"), h("br"),
            h("span", { class: "muted pequeno" }, ult ? `Último registo: ${L.diasEntre(ult, d) === 0 ? "hoje" : "há " + L.diasEntre(ult, d) + " dia(s)"}` : "Ainda sem registos recebidos"), h("br"),
            graves ? h("span", { class: "etq verm" }, `⚠️ ${graves} alerta(s)`) : null,
            al.some(x => x.tipo === "falta") ? h("span", { class: "etq amar" }, "Registos em falta") : null,
            u.plano && L.sugereProgressao(u.plano, u.registos) ? h("span", { class: "etq verd" }, "Pode progredir") : null),
          h("span", { "aria-hidden": "true" }, "›")));
      }))) : h("div", { class: "card azul" },
        h("h2", null, "Como começar"),
        h("ol", null, h("li", null, "Toque em «Novo plano». O código do utente é inventado por si (ex.: PAN-01); não há nenhum código para saber."),
          h("li", null, "Mostre o QR ao utente, ou envie o link por WhatsApp."),
          h("li", null, "O utente regista as sessões e envia-lhe os registos; toque no link que recebe para os ver aqui.")),
        h("div", { class: "linha" }, h("button", { class: "btn", onclick: carregaExemplos }, "Ver o painel com 3 utentes de exemplo"))),
      h("div", { class: "linha" }, h("a", { class: "btn prim grande", href: "#fisio/novo" }, "➕ Novo plano")),
      info.some(x => x.u.exemplo) ? h("div", { class: "linha" }, h("button", { class: "btn sec", onclick: () => { const f2 = fi(); for (const c in f2.utentes) if (f2.utentes[c].exemplo) delete f2.utentes[c]; grava(K_FI, f2); desenha(); } }, "Retirar os utentes de exemplo")) : null,
      h("div", { class: "card" }, h("p", { class: "muted" }, "Os dados ficam só neste dispositivo. Use um telemóvel ou computador com bloqueio de ecrã. Para o programa real, os registos devem ficar no servidor da ULS, com o consentimento do utente.")),
      h("div", { class: "rodape" }, h("a", { href: atual() ? "#hoje" : "#inicio" }, "← Sair do painel"), " · ", h("a", { href: "instalar.html" }, "Instalar / QR da aplicação")),
      avisoClinico());
  }

  function ecraEditar(cod) {
    const f = fi();
    const ex = cod ? f.utentes[cod] : null;
    const proximo = () => { let n = 1; while (f.utentes["PAN-" + String(n).padStart(2, "0")]) n++; return "PAN-" + String(n).padStart(2, "0"); };
    const pl = (ex && ex.plano) || { c: cod || proximo(), n: "", nv: 1, ini: hoje(), d: [2, 5], cam: true, ox: false, o2: "", fora: [], nota: "", nf: f.fisio.nome, tel: f.fisio.tel };
    const erro = h("p", { class: "erro", role: "alert" });
    const campo = (id, rot, attrs, ajuda) => [h("label", { for: id }, rot), h("input", { id, ...attrs }), ajuda ? h("p", { class: "muted pequeno" }, ajuda) : null];
    const nv = h("div", { class: "escolhas", role: "radiogroup", "aria-label": "Nível" });
    let nivel = pl.nv;
    [[1, "Nível 1 · inicial"], [2, "Nível 2 · intermédio"], [3, "Nível 3 · avançado"]].forEach(([v, t]) => nv.append(h("button", { type: "button", class: "escolha", "aria-pressed": String(v === nivel), onclick: ev => {
      nivel = v; nv.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); ev.currentTarget.setAttribute("aria-pressed", "true"); } }, t)));
    const dias = h("div", null, [1, 2, 3, 4, 5, 6, 0].map(i => h("label", { class: "caixa" }, h("input", { type: "checkbox", name: "dia", value: i, checked: pl.d.includes(i) }), L.DIAS_NOMES[i])));
    const fora = h("div", null, P.EXERCICIOS.map(e => h("label", { class: "caixa" }, h("input", { type: "checkbox", name: "ex", value: e.id, checked: !(pl.fora || []).includes(e.id) }), e.icone + " " + e.nome)));
    const g = id => document.getElementById(id);

    const guardar = () => {
      erro.textContent = "";
      const c = g("f-cod").value.trim().toUpperCase();
      if (!c) { erro.textContent = "Escreva o código do utente."; g("f-cod").focus(); return; }
      if (!cod && f.utentes[c] && f.utentes[c].plano) { erro.textContent = "Já existe um utente com esse código."; return; }
      const d = [...dias.querySelectorAll("input:checked")].map(i => Number(i.value));
      if (!d.length) { erro.textContent = "Escolha pelo menos um dia para as sessões em casa."; return; }
      const novo = L.validaPlano({
        c, n: g("f-nome").value.trim(), nv: nivel, ini: g("f-ini").value, d, cam: g("f-cam").checked, ox: g("f-ox").checked, o2: g("f-o2").value.trim(),
        fora: [...fora.querySelectorAll("input:not(:checked)")].map(i => i.value), nota: g("f-nota").value.trim(),
        nf: g("f-nf").value.trim(), tel: g("f-tel").value, ver: ex && ex.plano ? (ex.plano.ver || 1) + 1 : 1,
      });
      if (!novo) { erro.textContent = "Verifique a data de início."; return; }
      const f2 = fi();
      if (cod && cod !== c) delete f2.utentes[cod];
      f2.utentes[c] = { plano: novo, registos: (ex && ex.registos) || (f2.utentes[c] && f2.utentes[c].registos) || [] };
      f2.fisio = { nome: novo.nf, tel: novo.tel };
      grava(K_FI, f2);
      location.hash = "#fisio/u/" + encodeURIComponent(c) + "/enviar";
    };

    poeAbas(ABAS_FI, cod ? "fisio" : "fisio/novo");
    poe(topo(ex && ex.plano ? "Ajustar o plano" : "Novo plano", ex && ex.plano ? `${cod} · o utente recebe um link novo` : "Plano de exercícios em casa (Apêndice C)"),
      h("div", { class: "card" },
        campo("f-cod", "Código do utente", { value: pl.c, autocomplete: "off", placeholder: "ex.: PAN-01" }, "Já vem preenchido; pode mudá-lo. É inventado por si para identificar o utente sem usar o nome completo nem o número de utente."),
        campo("f-nome", "Primeiro nome (opcional)", { value: pl.n, autocomplete: "off" }, "Aparece na saudação da aplicação do utente."),
        h("p", { class: "rotulo" }, "Nível de exercício"), nv,
        campo("f-ini", "Início do programa (semana 1)", { type: "date", value: pl.ini }, "As sessões em casa começam na semana 3."),
        h("p", { class: "rotulo" }, "Dias das sessões em casa (2 por semana, não seguidos)"), dias),
      h("div", { class: "card" },
        h("label", { class: "caixa" }, h("input", { id: "f-cam", type: "checkbox", checked: pl.cam }), "Caminhadas complementares a partir do mês 2"),
        h("label", { class: "caixa" }, h("input", { id: "f-ox", type: "checkbox", checked: pl.ox }), "Tem oxímetro em casa"),
        campo("f-o2", "Oxigénio prescrito durante o exercício (opcional)", { value: pl.o2, placeholder: "ex.: 2 L/min durante a marcha" })),
      h("div", { class: "card" }, h("p", { class: "rotulo" }, "Exercícios incluídos"), fora),
      h("div", { class: "card" },
        h("label", { for: "f-nota" }, "Nota para o utente (opcional)"), h("textarea", { id: "f-nota" }, pl.nota || ""),
        campo("f-nf", "Nome do fisioterapeuta", { value: pl.nf || "", autocomplete: "name" }),
        campo("f-tel", "Telemóvel do fisioterapeuta (para receber os registos por WhatsApp)", { value: pl.tel || "", inputmode: "tel", placeholder: "351912345678" }, "Com o indicativo, sem espaços. Opcional.")),
      erro,
      h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: guardar }, "Guardar e criar o link")),
      h("div", { class: "rodape" }, h("a", { href: cod ? "#fisio/u/" + encodeURIComponent(cod) : "#fisio" }, "Cancelar")));
  }

  function ecraEnviarPlano(cod) {
    const u = fi().utentes[cod];
    if (!u || !u.plano) { location.hash = "#fisio"; return; }
    const link = linkPlano(u.plano);
    const texto = `Olá${u.plano.n ? " " + u.plano.n : ""}! Este é o seu plano de exercícios em casa do programa Respirar em Comunidade. Abra o link no seu telemóvel:\n${link}`;
    poeAbas(ABAS_FI, "fisio");
    poe(topo("Enviar o plano", `${cod} · nível ${u.plano.nv}${u.plano.ver > 1 ? " · versão " + u.plano.ver : ""}`),
      h("div", { class: "card azul" },
        h("p", null, h("b", null, "Peça ao utente para ler este código QR com a câmara do telemóvel."), " O plano abre e fica guardado no telemóvel dele."),
        qrSvg(link),
        h("p", { class: "link-texto" }, link),
        h("div", { class: "linha" },
          h("button", { class: "btn prim", onclick: async () => { try { await navigator.clipboard.writeText(link); toast("Link copiado."); } catch (e) { toast("Selecione e copie o link."); } } }, "Copiar link"),
          h("a", { class: "btn", href: "https://wa.me/?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener" }, "Enviar por WhatsApp"),
          navigator.share ? h("button", { class: "btn", onclick: () => navigator.share({ text: texto }).catch(() => {}) }, "Partilhar…") : null)),
      h("p", { class: "muted" }, "Depois de ajustar o plano, envie o link novo: os registos do utente mantêm-se. Se o utente instalou a app no iPhone, deve abrir a app e tocar em «Abrir o meu plano» para ler o QR lá dentro."),
      h("div", { class: "linha" }, h("a", { class: "btn", href: "#fisio/u/" + encodeURIComponent(cod) + "/papel" }, "🖨️ Plano e diário em papel (para quem não usa telemóvel)")),
      h("div", { class: "linha" }, h("a", { class: "btn", href: "#fisio/u/" + encodeURIComponent(cod) }, "Ver o utente"), h("a", { class: "btn", href: "#fisio" }, "Lista de utentes")));
  }

  /* Folha para imprimir: plano do Apêndice C com figuras, quando parar, o ginásio em casa e o diário semanal. */
  function ecraPapel(cod) {
    const u = fi().utentes[cod];
    if (!u || !u.plano) { location.hash = "#fisio"; return; }
    const pl = u.plano, exs = P.exerciciosDoPlano(pl);
    const fig = e => {
      if (typeof figuraSvgEstatica !== "function" || typeof FIGURAS === "undefined" || !FIGURAS[e.figura]) return null;
      const d = h("div", { class: "papel-fig" }); d.innerHTML = figuraSvgEstatica({ ...FIGURAS[e.figura], nome: e.nome }, 1); return d;
    };
    const linhasDiario = [];
    for (let sem = L.SEMANA_INICIO_CASA; sem <= L.SEMANAS; sem++) {
      const tipos = ["Sessão em casa", "Sessão em casa"].concat(pl.cam && L.mesDoPrograma(sem) >= 2 ? ["Caminhada"] : []);
      tipos.forEach((t, i) => linhasDiario.push(h("tr", null, i === 0 ? h("td", { rowspan: tipos.length }, h("b", null, "Sem. " + sem), h("br"), dataPT(L.somaDias(pl.ini, (sem - 1) * 7))) : null,
        h("td", null, t), h("td", null, "☐ Sim ☐ Não"), h("td"), h("td"), h("td"), h("td"))));
    }
    poeAbas(null);
    poe(h("div", { class: "nao-imprimir linha" }, h("button", { class: "btn prim", onclick: () => print() }, "🖨️ Imprimir"), h("a", { class: "btn", href: "#fisio/u/" + encodeURIComponent(cod) }, "← Voltar")),
      topo(`O meu plano de exercícios em casa`, `${pl.n ? pl.n + " · " : ""}${cod} · Nível ${pl.nv} · Sessões: ${listaPT(pl.d.map(i => L.DIAS_NOMES[i]))}`),
      h("div", { class: "card" }, h("p", null, "2 sessões por semana em casa (40 a 60 minutos), da semana 3 à 12. A falta de ar deve ficar entre 4 e 6 (escala de 0 a 10). Tenha o broncodilatador de alívio por perto."),
        pl.o2 ? h("p", null, h("b", null, "Oxigénio: "), pl.o2) : null, pl.nota ? h("p", null, h("b", null, "Nota: "), pl.nota) : null),
      h("div", { class: "papel-ex" }, exs.map(e => h("div", { class: "card" }, h("div", { class: "bloco" }, e.bloco), h("h3", null, e.icone + " " + e.nome), fig(e), h("p", null, e.dose), e.dica ? h("p", { class: "muted" }, e.dica) : null))),
      h("div", { class: "card vermelho" }, h("h3", null, "Quando parar e pedir ajuda"), h("p", null, P.QUANDO_PARAR.join(" · ") + "."),
        h("p", null, h("b", null, "Pare, sente-se e registe. Se não melhorar, ligue SNS 24 (808 24 24 24) ou 112."))),
      h("div", { class: "card" }, h("h3", null, "O seu ginásio em casa"), h("p", null, "Cadeira firme sem braços e sem rodas, bancada ou lava-loiça, um degrau com corrimão, parede, garrafas de água de 0,5 L, 1 L e 1,5 L, meia grossa com 1 kg de arroz. A banda elástica é oferecida pelo projeto.")),
      h("div", { class: "card papel-diario" }, h("h2", null, "Diário semanal"),
        h("p", { class: "muted" }, "Falta de ar e cansaço das pernas de 0 a 10. Tenha o diário consigo nos contactos telefónicos. No fim de cada semana: teve alguma exacerbação, queda ou ida à urgência?"),
        h("table", null, h("thead", null, h("tr", null, ["Semana", "Tipo", "Fiz?", "Minutos", "Falta de ar", "Pernas", "Ocorrências"].map(t => h("th", null, t)))), h("tbody", null, linhasDiario))),
      avisoClinico());
  }

  function ecraUtente(cod) {
    const f = fi(), u = f.utentes[cod], d = hoje();
    if (!u) { location.hash = "#fisio"; return; }
    const pl = u.plano;
    poeAbas(ABAS_FI, "fisio");
    if (!pl) {
      poe(topo(cod, "Registos importados, sem plano neste painel"),
        h("div", { class: "card amarelo" }, h("p", null, "Crie o plano com este código para ver a adesão e os alertas."), h("div", { class: "linha" }, h("a", { class: "btn prim", href: "#fisio/u/" + encodeURIComponent(cod) + "/editar" }, "Criar plano"))),
        h("div", { class: "card" }, h("h2", null, "Registos"), listaRegistos(u.registos)));
      return;
    }
    const al = L.alertasFisio(pl, u.registos, d), ad = L.adesao(pl, u.registos, d), prog = L.sugereProgressao(pl, u.registos);
    const sem = L.semanaDoPrograma(pl.ini, d);
    const ocorr = u.registos.filter(r => (r.oc || []).length || r.nota);
    const baixa = (nome, conteudo, tipo) => { const url = URL.createObjectURL(new Blob([conteudo], { type: tipo })); const l = h("a", { href: url, download: nome }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
    poe(topo(`${cod}${pl.n ? " · " + pl.n : ""}`, `Semana ${Math.max(0, Math.min(sem, 12))} de 12 · Nível ${pl.nv} · início ${dataPT(pl.ini)}`),
      h("div", { class: "tiles" },
        h("div", { class: "tile" }, h("b", null, ad.pct == null ? "—" : ad.pct + "%"), h("span", null, "Adesão às sessões previstas")),
        h("div", { class: "tile" }, h("b", null, `${ad.feitas}/${L.SESSOES_CASA}`), h("span", null, "Sessões em casa feitas")),
        h("div", { class: "tile" }, h("b", null, String(ad.caminhadas)), h("span", null, "Caminhadas")),
        h("div", { class: "tile" }, h("b", null, String(u.registos.length)), h("span", null, "Registos recebidos"))),
      al.length ? h("div", { class: "card vermelho" }, h("h2", { style: "color:#5c130e" }, "Alertas"), h("ul", null, al.map(x => h("li", null, (x.grave ? "⚠️ " : "") + x.txt))),
        h("p", { class: "pequeno" }, "Contacte o utente. Regras: Borg > 6 em duas sessões (14 dias), SpO₂ < 88%, ocorrência de alarme, semana sem as sessões previstas.")) : h("div", { class: "card verde" }, h("p", null, "Sem alertas.")),
      prog ? h("div", { class: "card azul" }, h("h3", null, "Progressão"), h("p", null, prog)) : null,
      h("div", { class: "card" }, h("h2", null, "Evolução do Borg"), grafico(u.registos)),
      h("div", { class: "card" }, h("h2", null, "Ocorrências e notas"), ocorr.length ? listaRegistos(ocorr) : h("p", { class: "muted" }, "Nenhuma.")),
      h("div", { class: "card" }, h("h2", null, "Todos os registos"),
        u.registos.length ? h("div", { class: "tabela" }, h("table", null,
          h("thead", null, h("tr", null, ["Data", "Tipo", "Feita", "Min", "Ar", "Pernas", "SpO₂", "FC", "Ocorrências"].map(t => h("th", null, t)))),
          h("tbody", null, u.registos.map(r => h("tr", null, h("td", null, dataPT(r.data)), h("td", null, r.tipo === "caminhada" ? "Caminhada" : "Casa"), h("td", null, r.feita ? "Sim" : "Não" + (r.mot ? " (" + r.mot + ")" : "")),
            h("td", null, r.min || ""), h("td", null, r.ba ?? ""), h("td", null, r.bp ?? ""), h("td", null, r.spo2 || ""), h("td", null, r.fc || ""), h("td", null, (r.oc || []).map(L.nomeOcorrencia).join(", "))))))) : h("p", { class: "muted" }, "Ainda sem registos. Peça ao utente para tocar em «Enviar ao fisioterapeuta».")),
      h("div", { class: "card nao-imprimir" }, h("h2", null, "Plano e relatório"),
        h("div", { class: "linha" },
          h("a", { class: "btn prim", href: "#fisio/u/" + encodeURIComponent(cod) + "/editar" }, "Ajustar o plano"),
          h("a", { class: "btn", href: "#fisio/u/" + encodeURIComponent(cod) + "/enviar" }, "Link e QR do plano"),
          h("a", { class: "btn", href: "#fisio/u/" + encodeURIComponent(cod) + "/papel" }, "Plano e diário em papel")),
        h("div", { class: "linha" },
          h("button", { class: "btn", onclick: () => baixa(`respirar-${cod}-${d}.csv`, L.csv(pl, u.registos), "text/csv;charset=utf-8") }, "Exportar CSV"),
          h("button", { class: "btn", onclick: () => print() }, "Imprimir relatório")),
        h("div", { class: "linha" }, h("button", { class: "btn perigo", onclick: () => {
          if (!confirm(`Apagar ${cod} e todos os registos deste dispositivo?`)) return;
          const f2 = fi(); delete f2.utentes[cod]; grava(K_FI, f2); location.hash = "#fisio";
        } }, "Apagar utente"))),
      avisoClinico());
  }

  function importaRegistos(dados) {
    const e = L.expandeRegistos(dados);
    if (!e) return null;
    const f = fi(), cod = e.codigo.toUpperCase();
    const u = f.utentes[cod] || { plano: null, registos: [] };
    const antes = u.registos.length;
    u.registos = L.juntaRegistos(u.registos, e.registos);
    f.utentes[cod] = u; grava(K_FI, f);
    return { cod, novos: u.registos.length - antes };
  }

  function ecraImportar() {
    const area = h("textarea", { id: "i-texto", placeholder: "Cole aqui a mensagem ou o link que o utente enviou" });
    const erro = h("p", { class: "erro", role: "alert" });
    poeAbas(ABAS_FI, "fisio/importar");
    poe(topo("Importar registos", "Mensagem enviada pelo utente"),
      h("div", { class: "card" },
        h("p", null, "Quando o utente envia os registos, a mensagem traz um link. Toque nesse link neste dispositivo, ou cole aqui a mensagem."),
        h("label", { for: "i-texto" }, "Mensagem ou link"), area, erro,
        h("div", { class: "linha" }, h("button", { class: "btn prim grande", onclick: () => {
          const l = L.leLinkColado(area.value);
          if (!l || l.tipo !== "r") { erro.textContent = "Não encontrei registos nesta mensagem. Cole a mensagem inteira, com o link."; return; }
          const r = importaRegistos(l.dados);
          if (!r) { erro.textContent = "Os registos não são válidos."; return; }
          toast(`${r.novos} registo(s) novo(s) de ${r.cod}.`); location.hash = "#fisio/u/" + encodeURIComponent(r.cod);
        } }, "Importar"))));
  }

  function ecraDefFisio() {
    const f = fi();
    poeAbas(ABAS_FI, "fisio/definicoes");
    poe(topo("Definições", "Painel do fisioterapeuta"),
      h("div", { class: "card" }, h("h2", null, "Cópia de segurança"),
        h("p", { class: "muted" }, "Guarde um ficheiro com todos os utentes deste painel, para passar para outro dispositivo. Contém dados de saúde: guarde-o num local protegido."),
        h("div", { class: "linha" },
          h("button", { class: "btn", onclick: () => { const url = URL.createObjectURL(new Blob([JSON.stringify(fi())], { type: "application/json" })); const l = h("a", { href: url, download: `respirar-painel-${hoje()}.json` }); document.body.append(l); l.click(); l.remove(); } }, "Guardar cópia"),
          h("label", { class: "btn", style: "margin:0" }, "Repor cópia", h("input", { type: "file", accept: "application/json", class: "sr", onchange: async ev => {
            try { const d = JSON.parse(await ev.target.files[0].text()); if (!d || typeof d.utentes !== "object") throw 0;
              const f2 = fi(); for (const [c, u] of Object.entries(d.utentes)) { const a = f2.utentes[c] || { plano: null, registos: [] }; f2.utentes[c] = { plano: u.plano ? L.validaPlano(u.plano) : a.plano, registos: L.juntaRegistos(a.registos, u.registos || []) }; }
              grava(K_FI, f2); toast("Cópia reposta."); location.hash = "#fisio";
            } catch (e) { toast("Ficheiro inválido."); } } })))),
      h("div", { class: "card" }, h("p", null, `${Object.keys(f.utentes).length} utente(s) neste dispositivo.`)),
      h("div", { class: "rodape" }, h("a", { href: "instalar.html" }, "Instalar / QR da aplicação")), avisoClinico());
  }

  /* =================================================================
     ROTAS
     ================================================================= */
  function desenha() {
    aplicaPrefs();
    const hash = location.hash.slice(1);
    // Links recebidos: plano (#p=) para o utente, registos (#r=) para o painel.
    const m = hash.match(/^(p|r)=([A-Za-z0-9_-]+)/);
    if (m) {
      const dados = L.descodifica(m[2]);
      if (m[1] === "p") {
        const pl = L.validaPlano(dados);
        if (pl) return importaPlano(pl);
        poeAbas(null);
        return poe(topo("Link inválido"), h("div", { class: "card vermelho" }, h("p", null, "Este link de plano está incompleto. Peça ao seu fisioterapeuta para o enviar outra vez.")));
      }
      const r = importaRegistos(dados);
      history.replaceState(null, "", base() + (r ? "#fisio/u/" + encodeURIComponent(r.cod) : "#fisio"));
      toast(r ? `${r.novos} registo(s) novo(s) de ${r.cod}.` : "Os registos deste link não são válidos.");
      return desenha();
    }
    const [rota, query] = hash.split("?");
    const params = new URLSearchParams(query || "");
    const partes = rota.split("/").map(decodeURIComponent);
    if (partes[0] === "fisio") {
      if (partes[1] === "novo") return ecraEditar(null);
      if (partes[1] === "importar") return ecraImportar();
      if (partes[1] === "definicoes") return ecraDefFisio();
      if (partes[1] === "u" && partes[2]) {
        if (partes[3] === "editar") return ecraEditar(partes[2]);
        if (partes[3] === "enviar") return ecraEnviarPlano(partes[2]);
        if (partes[3] === "papel") return ecraPapel(partes[2]);
        return ecraUtente(partes[2]);
      }
      return ecraFisio();
    }
    const a = atual();
    if (partes[0] === "abrir-plano") return ecraAbrirPlano();
    if (!a || partes[0] === "inicio") return ecraInicio();
    if (partes[0] === "sessao") return ecraSessao(a);
    if (partes[0] === "registar") return ecraRegistar(a, params);
    if (partes[0] === "historico") return ecraHistorico(a);
    if (partes[0] === "ajuda") return ecraAjuda(a);
    return ecraHoje(a);
  }
  addEventListener("hashchange", () => { desenha(); scrollTo(0, 0); });
  desenha();

  /* Funciona sem rede depois da primeira visita. */
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
