/* Respirar em Comunidade — lógica sem interface (testada em tests/respirar.test.js).
   Plano, registos, alertas, adesão e progressão, segundo o documento do projeto
   (Tabela 6, Apêndice C e critérios de segurança). Corre no navegador e no Node. */
(function (raiz, fabrica) {
  const m = fabrica();
  if (typeof module === "object" && module.exports) module.exports = m;
  else raiz.RLogica = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SEMANAS = 12;
  const SESSOES_CASA = 20;          // 2 por semana, da semana 3 à 12
  const SEMANA_INICIO_CASA = 3;
  const DIA = 86400000;

  /* ---------- datas (AAAA-MM-DD, sem horas) ---------- */
  const paraDia = s => Date.parse(s + "T00:00:00Z");
  const deDia = n => new Date(n).toISOString().slice(0, 10);
  const somaDias = (s, n) => deDia(paraDia(s) + n * DIA);
  const diasEntre = (a, b) => Math.round((paraDia(b) - paraDia(a)) / DIA);
  const diaSemana = s => new Date(paraDia(s)).getUTCDay();   // 0 = domingo
  const dataPT = s => s.split("-").reverse().join("/");

  /* Semana do programa (1..12) para uma data, contando a partir do início do programa. */
  function semanaDoPrograma(inicio, data) {
    const d = diasEntre(inicio, data);
    if (d < 0) return 0;
    return Math.floor(d / 7) + 1;
  }

  /* Mês do programa (1..3): define a progressão da marcha e das séries. */
  const mesDoPrograma = sem => sem <= 4 ? 1 : sem <= 8 ? 2 : 3;

  /* ---------- codificação dos links (plano e registos vão depois do #) ---------- */
  function b64url(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    const b = typeof btoa === "function" ? btoa(s) : Buffer.from(s, "binary").toString("base64");
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deB64url(t) {
    const b = t.replace(/-/g, "+").replace(/_/g, "/");
    const s = typeof atob === "function" ? atob(b) : Buffer.from(b, "base64").toString("binary");
    const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  const codifica = obj => b64url(new TextEncoder().encode(JSON.stringify(obj)));
  function descodifica(t) {
    try { return JSON.parse(new TextDecoder().decode(deB64url(String(t || "").trim()))); }
    catch (e) { return null; }
  }

  /* ---------- plano ---------- */
  const NIVEIS = [1, 2, 3];
  const DIAS_NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  /* Valida e normaliza um plano vindo de um link. Devolve null se não servir. */
  function validaPlano(p) {
    if (!p || typeof p !== "object") return null;
    const nv = Number(p.nv);
    if (!NIVEIS.includes(nv)) return null;
    if (typeof p.c !== "string" || !p.c.trim()) return null;
    if (typeof p.ini !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(p.ini)) return null;
    const d = Array.isArray(p.d) ? [...new Set(p.d.map(Number).filter(x => x >= 0 && x <= 6))].sort() : [];
    if (d.length === 0) return null;
    return {
      v: 1, c: p.c.trim().slice(0, 30), n: String(p.n || "").slice(0, 30), nv, ini: p.ini, d,
      cam: p.cam !== false, ox: !!p.ox, o2: String(p.o2 || "").slice(0, 120),
      tel: String(p.tel || "").replace(/\D/g, "").slice(0, 15), nf: String(p.nf || "").slice(0, 40),
      fora: Array.isArray(p.fora) ? p.fora.filter(x => typeof x === "string").slice(0, 20) : [],
      nota: String(p.nota || "").slice(0, 400), ver: Number(p.ver) || 1, livre: !!p.livre,
    };
  }

  /* Guião pré-definido (sem dias marcados): meta de 2 sessões em casa por semana, da semana 3 à 12.
     Cria o «plano» do guião para o nível escolhido; o programa em casa começa hoje (= semana 3). */
  function planoGuiao(nv, hojeS, ox) {
    const segunda = somaDias(hojeS, -((diaSemana(hojeS) + 6) % 7));   // as semanas vão de segunda a domingo
    return validaPlano({ c: "GUIAO", nv, ini: somaDias(segunda, -(SEMANA_INICIO_CASA - 1) * 7), d: [2, 5], cam: true, ox: !!ox, livre: true });
  }
  const META_SEMANA = 2;

  /* Dias previstos de sessão em casa até (e incluindo) uma data.
     No guião livre conta 2 por cada semana já terminada (a data é o 1.º dia dessa semana). */
  function sessoesPrevistasAte(plano, ate) {
    if (plano.livre) {
      const out = [];
      for (let sem = SEMANA_INICIO_CASA; sem <= SEMANAS; sem++) {
        const a = somaDias(plano.ini, (sem - 1) * 7);
        if (somaDias(a, 6) <= ate) for (let i = 0; i < META_SEMANA; i++) out.push(a);
      }
      return out;
    }
    const inicioCasa = somaDias(plano.ini, (SEMANA_INICIO_CASA - 1) * 7);
    const fim = somaDias(plano.ini, SEMANAS * 7 - 1);
    const lim = ate < fim ? ate : fim;
    const dias = [];
    for (let s = inicioCasa; s <= lim; s = somaDias(s, 1)) if (plano.d.includes(diaSemana(s))) dias.push(s);
    return dias;
  }

  const eDiaDeSessao = (plano, data) => {
    const sem = semanaDoPrograma(plano.ini, data);
    return sem >= SEMANA_INICIO_CASA && sem <= SEMANAS && (plano.livre || plano.d.includes(diaSemana(data)));
  };

  /* Semana do guião (1 a 10) e sessões em casa feitas nessa semana do programa. */
  const semanaGuiao = (plano, data) => semanaDoPrograma(plano.ini, data) - (SEMANA_INICIO_CASA - 1);
  function feitasNaSemana(plano, registos, data) {
    const sem = semanaDoPrograma(plano.ini, data);
    const a = somaDias(plano.ini, (sem - 1) * 7), b = somaDias(a, 6);
    return registos.filter(r => r.tipo === "casa" && r.feita && r.data >= a && r.data <= b).length;
  }

  /* ---------- escala de Borg modificada (0–10) ---------- */
  const BORG = [
    [0, "Nada"], [1, "Muito, muito ligeira"], [2, "Ligeira"], [3, "Moderada"], [4, "Um pouco intensa"],
    [5, "Intensa"], [6, "Intensa +"], [7, "Muito intensa"], [8, "Muito intensa +"], [9, "Muito, muito intensa"], [10, "Máxima"],
  ];
  /* Cor de cada número: verde (0–3), amarelo (4–6, a zona de treino), vermelho (7–10). */
  const zonaBorg = n => n <= 3 ? "verde" : n <= 6 ? "amarelo" : "vermelho";

  /* ---------- ocorrências ---------- */
  const OCORRENCIAS = [
    { id: "ar", nome: "Falta de ar invulgar", alarme: true },
    { id: "tont", nome: "Tonturas", alarme: true },
    { id: "peito", nome: "Dor ou aperto no peito", alarme: true },
    { id: "palp", nome: "Palpitações", alarme: true },
    { id: "queda", nome: "Queda", alarme: true },
    { id: "musc", nome: "Dor muscular ou articular", alarme: false },
    { id: "febre", nome: "Mais expetoração ou febre", alarme: false },
    { id: "urg", nome: "Ida à urgência ou internamento", alarme: true },
  ];
  const nomeOcorrencia = id => (OCORRENCIAS.find(o => o.id === id) || { nome: id }).nome;
  const eAlarme = id => !!(OCORRENCIAS.find(o => o.id === id) || {}).alarme;

  /* ---------- segurança antes de começar (manual da DGS, Tabelas 4 e 5) ---------- */
  /* Sinais de alarme: todos «não treinar»; «urgente» = referenciar com urgência. Cefaleias: ajustar e vigiar. */
  const SINAIS = [
    { id: "peito", nome: "Dor ou aperto no peito", urgente: true },
    { id: "palp", nome: "Palpitações (coração aos saltos)", urgente: true },
    { id: "ar", nome: "Falta de ar excessiva", urgente: true },
    { id: "febre", nome: "Febre", urgente: true },
    { id: "tont", nome: "Tonturas" },
    { id: "pieira", nome: "Pieira (gatinhos) excessiva" },
    { id: "caibras", nome: "Cãibras nas pernas ou pés" },
    { id: "nauseas", nome: "Vómitos, náuseas ou diarreia" },
    { id: "dorint", nome: "Dor muscular ou articular intensa" },
    { id: "cabeca", nome: "Dor de cabeça", leve: true },
  ];
  /* Devolve { nivel: "ok" | "cuidado" | "parar", msgs: [...] } */
  function verificaAntes({ spo2, fc, sis, dia, sintomas }) {
    const msgs = [];
    let nivel = "ok";
    const sobe = n => { if (n === "parar" || (n === "cuidado" && nivel === "ok")) nivel = n; };
    const tem = v => v != null && v !== "";
    const sint = (Array.isArray(sintomas) ? sintomas : []).map(id => SINAIS.find(x => x.id === id)).filter(Boolean);
    const graves = sint.filter(x => !x.leve);
    if (graves.some(x => x.urgente)) { sobe("parar"); msgs.push(`${graves.filter(x => x.urgente).map(x => x.nome).join(", ")}: não treine. Contacte já o seu médico ou ligue SNS 24 (808 24 24 24). Em emergência, 112.`); }
    if (graves.some(x => !x.urgente)) { sobe("parar"); msgs.push(`${graves.filter(x => !x.urgente).map(x => x.nome).join(", ")}: hoje não treine e avise o seu fisioterapeuta.`); }
    if (sint.some(x => x.leve)) { sobe("cuidado"); msgs.push("Dor de cabeça: faça uma sessão mais leve e esteja atento a como se sente."); }
    if (tem(spo2)) {
      const v = Number(spo2);
      if (v < 88) { sobe("parar"); msgs.push("Oxigénio abaixo de 88%: não faça exercício. Sente-se e descanse. Se não melhorar, ligue 112."); }
      else if (v <= 94) { sobe("cuidado"); msgs.push("Oxigénio entre 88% e 94%: faça só o que tolerar e volte a medir durante a sessão. Pare se descer abaixo de 88%."); }
    }
    if (tem(fc)) {
      const v = Number(fc);
      if (v > 125) { sobe("parar"); msgs.push("Pulsação em repouso acima de 125: não comece sem autorização do médico."); }
      else if (v >= 100) { sobe("cuidado"); msgs.push("Pulsação em repouso entre 100 e 125: vá com calma e esteja atento a como se sente."); }
      else if (v < 50) { sobe("cuidado"); msgs.push("Pulsação abaixo de 50: esteja atento a tonturas ou cansaço. Se toma beta-bloqueadores, confirme com o médico."); }
    }
    if (tem(sis) || tem(dia)) {
      const a = tem(sis) ? Number(sis) : null, b = tem(dia) ? Number(dia) : null;
      if ((a != null && a > 180) || (b != null && b > 110)) { sobe("parar"); msgs.push("Tensão arterial muito alta (acima de 180/110): não comece sem autorização do médico."); }
      else if ((a != null && a >= 160) || (b != null && b >= 90)) { sobe("cuidado"); msgs.push("Tensão arterial alta: volte a medir durante a sessão e esteja atento aos sintomas."); }
      else if ((a != null && a <= 90) || (b != null && b <= 60)) { sobe("cuidado"); msgs.push("Tensão arterial baixa: levante-se devagar e pare se sentir tonturas."); }
    }
    return { nivel, msgs };
  }

  /* ---------- alertas de um registo (para o utente, no momento) ---------- */
  function alertasDoRegisto(r) {
    const a = [];
    if (r.spo2 != null && r.spo2 !== "" && Number(r.spo2) < 88) a.push({ tipo: "spo2", grave: true, txt: `Oxigénio ${r.spo2}% (abaixo de 88%)` });
    if (Number(r.ba) >= 7) a.push({ tipo: "borg", grave: true, txt: `Falta de ar ${r.ba} em 10` });
    if (Number(r.bp) >= 7) a.push({ tipo: "borg", grave: false, txt: `Cansaço das pernas ${r.bp} em 10` });
    for (const o of r.oc || []) if (eAlarme(o)) a.push({ tipo: "ocorrencia", grave: true, txt: nomeOcorrencia(o) });
    return a;
  }

  /* ---------- alertas para o fisioterapeuta (todos os registos) ---------- */
  /* registos: [{ id, data, tipo:"casa"|"caminhada", feita, ba, bp, spo2, fc, oc, ... }] */
  function alertasFisio(plano, registos, hojeS) {
    const out = [];
    const feitas = registos.filter(r => r.feita).sort((x, y) => x.data < y.data ? -1 : x.data > y.data ? 1 : 0);
    // Borg > 6 em duas sessões (falta de ar ou pernas), nos últimos 14 dias.
    const desde = somaDias(hojeS, -13);
    const altas = feitas.filter(r => r.data >= desde && (Number(r.ba) > 6 || Number(r.bp) > 6));
    if (altas.length >= 2) out.push({ tipo: "borg", grave: true, txt: `Borg acima de 6 em ${altas.length} sessões nos últimos 14 dias`, datas: altas.map(r => r.data) });
    for (const r of registos) {
      if (r.spo2 != null && r.spo2 !== "" && Number(r.spo2) < 88) out.push({ tipo: "spo2", grave: true, txt: `SpO₂ ${r.spo2}% a ${dataPT(r.data)}`, datas: [r.data] });
      const alarmes = (r.oc || []).filter(eAlarme);
      if (alarmes.length) out.push({ tipo: "ocorrencia", grave: true, txt: `${alarmes.map(nomeOcorrencia).join(", ")} a ${dataPT(r.data)}`, datas: [r.data] });
    }
    // Ausência de registo: semanas já terminadas com menos sessões em casa registadas do que as previstas.
    const semAtual = semanaDoPrograma(plano.ini, hojeS);
    const emFalta = [];
    for (let sem = SEMANA_INICIO_CASA; sem < Math.min(semAtual, SEMANAS + 1); sem++) {
      const a = somaDias(plano.ini, (sem - 1) * 7), b = somaDias(a, 6);
      const previstas = sessoesPrevistasAte(plano, b).filter(d => d >= a).length;
      const registadas = registos.filter(r => r.tipo === "casa" && r.data >= a && r.data <= b).length;
      if (registadas < previstas) emFalta.push(sem);
    }
    if (emFalta.length) out.push({ tipo: "falta", grave: false, txt: `Sem registo completo na${emFalta.length > 1 ? "s semanas" : " semana"} ${emFalta.join(", ")}` });
    return out;
  }

  /* Sugestão de progressão: Borg (ar e pernas) abaixo de 4 nas duas últimas sessões em casa. */
  function sugereProgressao(plano, registos) {
    const casa = registos.filter(r => r.feita && r.tipo === "casa").sort((x, y) => x.data < y.data ? -1 : 1);
    const ult = casa.slice(-2);
    if (ult.length < 2) return null;
    const baixo = ult.every(r => Number(r.ba) < 4 && Number(r.bp) < 4);
    if (!baixo) return null;
    return plano.nv < 3
      ? `Borg abaixo de 4 nas duas últimas sessões: pode aumentar as repetições ou o tempo de marcha, ou passar ao nível ${plano.nv + 1}.`
      : "Borg abaixo de 4 nas duas últimas sessões: pode aumentar as repetições ou o tempo de marcha.";
  }

  /* Adesão às sessões em casa: feitas / previstas até hoje (e das 20 do programa). */
  function adesao(plano, registos, hojeS) {
    const previstas = sessoesPrevistasAte(plano, hojeS).length;
    const feitas = registos.filter(r => r.tipo === "casa" && r.feita).length;
    const caminhadas = registos.filter(r => r.tipo === "caminhada" && r.feita).length;
    return { previstas, feitas, caminhadas, total: SESSOES_CASA, pct: previstas ? Math.min(100, Math.round(feitas / previstas * 100)) : null };
  }

  /* ---------- registos compactos para enviar por mensagem ---------- */
  const CAMPOS = ["id", "data", "tipo", "feita", "min", "mot", "ba", "bp", "spo2", "fc", "oc", "nota", "fe", "per"];   // acrescentar só no fim (links antigos)
  function compactaRegistos(codigo, registos) {
    return { c: codigo, r: registos.map(r => CAMPOS.map(k => r[k] === undefined ? null : r[k])) };
  }
  function expandeRegistos(o) {
    if (!o || typeof o.c !== "string" || !Array.isArray(o.r)) return null;
    const regs = o.r.filter(Array.isArray).map(l => {
      const r = {};
      CAMPOS.forEach((k, i) => { if (l[i] !== null && l[i] !== undefined) r[k] = l[i]; });
      return r;
    }).filter(r => typeof r.id === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.data || ""));
    return { codigo: o.c, registos: regs };
  }
  /* Junta registos novos aos que já existiam (pelo id; o mais recente ganha). */
  function juntaRegistos(antigos, novos) {
    const m = new Map((antigos || []).map(r => [r.id, r]));
    for (const r of novos || []) m.set(r.id, r);
    return [...m.values()].sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : (a.id < b.id ? -1 : 1));
  }

  /* Extrai o código de um link ou de texto colado: devolve { tipo: "p"|"r", dados } ou null. */
  function leLinkColado(texto) {
    const m = String(texto || "").match(/#(p|r)=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    const dados = descodifica(m[2]);
    return dados ? { tipo: m[1], dados } : null;
  }

  /* Texto legível do registo, para a mensagem enviada ao fisioterapeuta. */
  function textoRegisto(r) {
    if (!r.feita) return `${dataPT(r.data)}: sessão ${r.tipo === "caminhada" ? "de caminhada " : ""}não feita${r.mot ? " (" + r.mot + ")" : ""}`;
    const partes = [`${dataPT(r.data)}: ${r.tipo === "caminhada" ? "caminhada" : "sessão em casa"}`];
    if (r.min) partes.push(`${r.min} min`);
    if (r.per) partes.push(`percurso ${r.per}`);
    if (r.ba != null) partes.push(`falta de ar ${r.ba}/10`);
    if (r.bp != null) partes.push(`pernas ${r.bp}/10`);
    if (r.spo2) partes.push(`SpO2 ${r.spo2}%`);
    if (r.fc) partes.push(`FC ${r.fc}`);
    if (r.oc && r.oc.length) partes.push("ocorrências: " + r.oc.map(nomeOcorrencia).join(", "));
    return partes.join(", ");
  }

  /* Semana de segunda a domingo à volta de uma data: o que estava previsto e o que foi feito. */
  function semanaVista(plano, registos, data) {
    const seg = somaDias(data, -((diaSemana(data) + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = somaDias(seg, i);
      const doDia = registos.filter(r => r.data === d);
      return { data: d, dia: diaSemana(d), sessao: eDiaDeSessao(plano, d), feita: doDia.some(r => r.tipo === "casa" && r.feita),
        naoFeita: doDia.some(r => r.tipo === "casa" && !r.feita), caminhada: doDia.some(r => r.tipo === "caminhada" && r.feita), hoje: d === data, passado: d < data };
    });
  }

  /* CSV para o relatório (separador ; para abrir no Excel em português). */
  function csv(plano, registos) {
    const esc = v => { const s = v == null ? "" : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const linhas = [["codigo", "data", "tipo", "feita", "minutos", "percurso", "motivo", "borg_falta_ar", "borg_pernas", "spo2", "fc", "ocorrencias", "nota"]];
    for (const r of registos) linhas.push([plano.c, r.data, r.tipo, r.feita ? "sim" : "não", r.min, r.per, r.mot, r.ba, r.bp, r.spo2, r.fc, (r.oc || []).map(nomeOcorrencia).join(" | "), r.nota]);
    return "\uFEFF" + linhas.map(l => l.map(esc).join(";")).join("\r\n");
  }

  /* Ficheiro de calendário com lembretes semanais nos dias das sessões em casa. */
  function criaIcs({ plano, hora, agoraISO, url }) {
    const [hh, mm] = hora.split(":").map(Number);
    const inicioCasa = somaDias(plano.ini, (SEMANA_INICIO_CASA - 1) * 7);
    const fim = somaDias(plano.ini, SEMANAS * 7 - 1);
    const codigos = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    let primeiro = inicioCasa;
    while (!plano.d.includes(diaSemana(primeiro))) primeiro = somaDias(primeiro, 1);
    const p2 = n => String(n).padStart(2, "0");
    const dt = s => s.replace(/-/g, "") + "T" + p2(hh) + p2(mm) + "00";
    const carimbo = agoraISO.replace(/[-:]/g, "").replace(/\.\d+/, "");
    const linhas = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Respirar em Comunidade//PT", "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT", "UID:respirar-" + plano.c.replace(/[^A-Za-z0-9-]/g, "") + "@respirar", "DTSTAMP:" + carimbo,
      "DTSTART:" + dt(primeiro), "DURATION:PT45M",
      "RRULE:FREQ=WEEKLY;BYDAY=" + plano.d.map(i => codigos[i]).join(",") + ";UNTIL=" + fim.replace(/-/g, "") + "T235959",
      "SUMMARY:Exercícios em casa (Respirar em Comunidade)",
      "DESCRIPTION:Abra a aplicação e registe a sessão." + (url ? "\\n" + url : ""),
      "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Exercícios daqui a 15 minutos", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ];
    return linhas.join("\r\n") + "\r\n";
  }

  return {
    SEMANAS, SESSOES_CASA, SEMANA_INICIO_CASA, NIVEIS, DIAS_NOMES, BORG, OCORRENCIAS,
    somaDias, diasEntre, diaSemana, semanaDoPrograma, mesDoPrograma,
    codifica, descodifica, validaPlano, sessoesPrevistasAte, eDiaDeSessao, planoGuiao, META_SEMANA, semanaGuiao, feitasNaSemana,
    zonaBorg, nomeOcorrencia, eAlarme, verificaAntes, SINAIS, alertasDoRegisto, alertasFisio, sugereProgressao, adesao,
    compactaRegistos, expandeRegistos, semanaVista, juntaRegistos, leLinkColado, textoRegisto, csv, criaIcs,
  };
});
