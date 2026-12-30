/* Tela de After the Palace. As regras ficam em regras.js; aqui só se desenha e se escuta clique. */
(function () {
  "use strict";
  const R = window.Regras;
  const CHAVE = "after-the-palace:partida:en:1";
  const $ = (s) => document.querySelector(s);
  const P = (id) => R.PESSOAS[id];

  let e = carregar() || R.novaPartida(Date.now() | 0);
  /* O que está aberto no painel. Não faz parte da partida salva. */
  let tela = { tipo: "relato" };

  function carregar() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE));
      return s && s.versao === 1 && s.grupo && s.grupo[s.lider] ? s : null;
    } catch (_) { return null; }
  }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch (_) { /* sem armazenamento, joga sem salvar */ } }

  /* ---------- Mapa ---------- */

  const FORMAS = {
    morro: { p: [[8, 8], [230, 8], [200, 145], [8, 210]], c: [108, 104] },
    centro: { p: [[230, 8], [425, 8], [395, 145], [200, 145]], c: [312, 88] },
    mercado: { p: [[425, 8], [592, 8], [592, 215], [425, 275], [395, 145]], c: [502, 128] },
    porto: { p: [[425, 275], [592, 215], [592, 432], [345, 432]], c: [492, 352] },
    usina: { p: [[205, 285], [425, 275], [345, 432], [135, 432]], c: [282, 370] },
    estacao: { p: [[8, 210], [200, 145], [205, 285], [135, 432], [8, 432]], c: [100, 300] },
    palacio: { p: [[200, 145], [395, 145], [425, 275], [205, 285]], c: [307, 258] }
  };

  function desenharCidade() {
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const partes = Object.keys(FORMAS).map((id) => {
      const f = FORMAS[id], pts = f.p.map((q) => q.join(",")).join(" ");
      let casas = "";
      if (id === "palacio") {
        casas = '<g fill="#fff1e8"><path d="M262 222v-34h90v34zM254 222h106v7H254zM256 188l51-22 51 22z"/></g><path d="M270 193v26M284 193v26M330 193v26M344 193v26" stroke="#240509" stroke-width="5"/><path d="M299 222v-22h16v22z" fill="#240509"/>';
      } else {
        const xs = f.p.map((q) => q[0]), ys = f.p.map((q) => q[1]);
        for (let y = Math.min(...ys) + 8; y < Math.max(...ys); y += 27)
          for (let x = Math.min(...xs) + 6; x < Math.max(...xs); x += 30) {
            if (r() < 0.24) continue;
            casas += `<rect class="casa" x="${x}" y="${y}" width="${13 + r() * 12 | 0}" height="${11 + r() * 10 | 0}"/>`;
          }
        casas = `<g clip-path="url(#c-${id})">${casas}</g>`;
      }
      return `<clipPath id="c-${id}"><polygon points="${pts}"/></clipPath>
        <g class="bairro ${id}" data-bairro="${id}" role="button" tabindex="0"><polygon class="chao" points="${pts}"/>${casas}
        <circle class="alfinete" cx="${f.c[0]}" cy="${f.c[1] - 30}" r="6"/><text x="${f.c[0]}" y="${f.c[1]}">${R.DISTRITOS[id].nome}</text><g class="pistas"></g></g>`;
    }).join("");
    $("#mapa").innerHTML = partes +
      `<g id="abrigo"><path d="M-17 14v-22L0-23 17-8v22z" fill="#ffd23f" stroke="#3c0b17" stroke-width="4"/><path d="M-5 14V1H5v13z" fill="#3c0b17"/></g>
       <g id="cacador"><circle class="farol" r="62"/><circle class="farol" r="38"/><path d="M-20 18c0-13 8-19 20-19s20 6 20 19z" fill="#1d0a0f" stroke="#fff" stroke-width="3"/><circle cy="-8" r="9" fill="#fff"/><path d="M-19-11h38M-10-12l2-12H8l2 12z" stroke="#1d0a0f" stroke-width="5" fill="#1d0a0f" stroke-linecap="round"/></g>`;
  }

  function atualizarMapa() {
    Object.keys(FORMAS).forEach((id) => {
      const g = $(`[data-bairro="${id}"]`), c = FORMAS[id].c, n = Math.min(e.pistas[id], 9);
      g.classList.toggle("escolhido", (tela.tipo === "bairro" || tela.tipo === "golpe") && tela.id === id);
      g.classList.toggle("tem-pistas", e.pistas[id] > 0);
      g.classList.toggle("esconderijo-aqui", e.esconderijo === id);
      g.classList.toggle("cacador-aqui", !e.cacador.ferido && e.cacador.onde === id);
      let h = "";
      for (let i = 0; i < n; i++) h += `<circle class="pista" cx="${c[0] + (i - (n - 1) / 2) * 13}" cy="${c[1] + 16}" r="5.5"/>`;
      g.querySelector(".pistas").innerHTML = h;
      const extra = [e.esconderijo === id ? "your hideout" : "", !e.cacador.ferido && e.cacador.onde === id ? "the Hound is here" : "", `clues: ${e.pistas[id]}`].filter(Boolean).join(", ");
      g.setAttribute("aria-label", `${R.DISTRITOS[id].nome}, ${extra}`);
    });
    const a = FORMAS[e.esconderijo].c, k = FORMAS[e.cacador.onde].c;
    $("#abrigo").setAttribute("transform", `translate(${a[0] - 32} ${a[1] - 47})`);
    const noPalacio = e.cacador.onde === "palacio";
    $("#cacador").style.transform = `translate(${k[0] + (noPalacio ? 78 : 32)}px, ${k[1] - (noPalacio ? 36 : 48)}px)`;
    $("#cacador").style.display = e.cacador.ferido ? "none" : "";
  }

  /* ---------- Painel ---------- */

  const relato = () => `<div class="relato">${e.relato.map((l) => `<p class="${l.tom}">${l.texto}</p>`).join("")}</div>`;
  const conta = (c) => `<ul class="conta">${c.fatores.map((f) => `<li><span>${f[0]}</span><span>${f[1] > 0 ? "+" : ""}${f[1]}</span></li>`).join("")}<li class="total"><span>Chance</span><span>${c.total}%</span></li></ul>`;
  const botao = (acao, titulo, extra = {}) => `<button type="button" data-acao="${acao}" ${extra.dados || ""} class="${extra.classe || ""}" ${extra.off ? "disabled" : ""}><b>${titulo}</b>${extra.sub ? `<small>${extra.sub}</small>` : ""}${extra.num ? `<span class="num">${extra.num}</span>` : ""}</button>`;
  const VOLTAR = '<button type="button" class="voltar" data-acao="voltar">Back</button>';
  const atributos = (id) => Object.keys(R.ATRIBUTOS).map((a) => `${R.ATRIBUTOS[a]} ${P(id)[a]}`).join(", ");
  const outros = () => R.livres(e).filter((id) => id !== e.lider);

  function perigo() {
    if (e.cacador.ferido) return '<p class="dica">The Hound is in hospital. You have a temporary reprieve.</p>';
    const d = R.distancia(e.cacador.onde, e.esconderijo);
    if (d === 0) return '<p class="ruim">He is in your district.</p>';
    if (d === 1 && e.pistas[e.esconderijo] > 1) return '<p class="ruim">The Hound is nearby, and your trail is still visible.</p>';
    return `<p>The Hound is searching: ${R.DISTRITOS[e.cacador.onde].nome}.</p>`;
  }

  function telaFim() {
    const f = e.fim, traidor = e.traidor && e.grupo[e.traidor] ? e.traidor : e.revelados[e.revelados.length - 1];
    let titulo, texto;
    if (f.tipo === "vitoria") {
      titulo = `${P(f.lider).nome} became president`;
      texto = f.povo >= 60 ? "The square is full, and this time nobody was forced to come. They will hold you to every promise."
        : f.medo >= 60 ? "Nobody celebrates. People close their windows as you pass, just as they did for him."
        : "By morning, the city reads the newspaper to find out who is in charge. Someone in a closed cinema already dislikes the answer.";
    } else if (f.tipo === "traicao") {
      titulo = `${P(f.lider).nome} was working for him`;
      texto = `${P(f.lider).nome} took command and gave you away. The Hound had no need to force his way in.`;
    } else {
      titulo = "Nobody left";
      texto = "Marshal Salgueiro gave a three-hour speech. He never mentioned you.";
    }
    const quem = f.tipo !== "traicao" && traidor ? `<p>The traitor in this game: ${P(traidor).nome}.</p>` : "";
    return `<h2>${titulo}</h2>${relato()}<p>${texto}</p>${quem}
      <p>It lasted ${f.dia} ${f.dia === 1 ? "night" : "nights"}. Leaders: ${e.lideres.map((id) => P(id).nome).join(", then ")}.</p>
      <div class="opcoes">${botao("nova", "Play again", { classe: "forte" })}</div>`;
  }

  function telaPendente() {
    const q = e.pendente;
    if (q.tipo === "evento") {
      const v = R.EVENTOS[q.id];
      return `${relato()}<h2 style="margin-top:18px">${v.titulo}</h2><p>${v.texto}</p><div class="opcoes">${v.opcoes.map((o, i) => botao("evento", o[0], { dados: `data-i="${i}"`, off: o[2] && !o[2](e) })).join("")}</div>`;
    }
    if (q.tipo === "recruta") {
      return `${relato()}<h2 style="margin-top:18px">Who joins?</h2><div class="opcoes">${q.ids.map((id) => botao("recruta", `${P(id).nome}, ${P(id).oficio.toLowerCase()}`, { dados: `data-id="${id}"`, sub: `${atributos(id)}. In command: ${P(id).comando}` })).join("")}${botao("recruta", "Neither of them", { dados: 'data-id=""' })}</div>`;
    }
    if (tela.tipo === "segurar") {
      return `<h2>Who stays behind?</h2><p>The others keep their supplies. The person who stays will probably die.</p><div class="opcoes">${outros().map((id) => botao("batida", P(id).nome, { dados: `data-e="segurar" data-id="${id}"`, classe: "perigo", sub: P(id).oficio })).join("")}</div>${VOLTAR}`;
    }
    return `${relato()}<h2 style="margin-top:18px">He found you</h2><div class="opcoes">
      ${botao("batida", "Escape", { dados: 'data-e="fugir"', sub: "Lose half your cash and water. Failure may cost you a member.", num: R.chanceFuga(e) + "%" })}
      ${botao("segurar", "Someone stays behind", { sub: "Everyone else escapes with the supplies.", off: !outros().length })}
      ${botao("batida", "Confront the Hound", { dados: 'data-e="lutar"', sub: e.armas < 2 ? "Requires 2 weapons." : `If it fails, ${P(e.lider).nome} dies.`, num: e.armas < 2 ? "" : R.chanceLuta(e) + "%", off: e.armas < 2, classe: "perigo" })}</div>`;
  }

  function telaBairro(id) {
    const d = R.DISTRITOS[id], aqui = e.esconderijo === id;
    if (id === "palacio") return `<h2>Palace</h2><p>This is where the president stays. The yellow button is always available.</p>${VOLTAR}`;
    const caca = !e.cacador.ferido && e.cacador.onde === id;
    const time = R.aptos(e);
    return `<h2>${d.nome}</h2>${caca ? '<p class="ruim">The Hound is in this district.</p>' : ""}${aqui ? "<p>This is your hideout. A mission here draws attention.</p>" : ""}
      <div class="opcoes">${R.golpesEm(e, id).map((g) => {
        const at = R.GOLPES[g].atributo, melhor = time.slice().sort((a, b) => P(b)[at] - P(a)[at]).slice(0, 1);
        return botao("golpe", R.GOLPES[g].nome, { dados: `data-id="${g}"`, sub: R.GOLPES[g].resumo, num: melhor.length ? R.chance(e, g, id, melhor).total + "%" : "", off: !time.length });
      }).join("")}
      ${aqui ? "" : botao("mudar", "Move the hideout here", { dados: `data-id="${id}"`, sub: `Relocate to ${d.abrigo}. Takes one night.` })}</div>
      <p class="dica">Odds shown for the best member acting alone.</p>${VOLTAR}`;
  }

  function telaGolpe() {
    const g = R.GOLPES[tela.golpe], c = R.chance(e, tela.golpe, tela.id, tela.equipe);
    return `<h2>${g.nome}</h2><p>${R.DISTRITOS[tela.id].nome}. ${g.resumo} Who goes? Up to ${R.MAX_EQUIPE} members.</p>
      <div class="opcoes">${R.aptos(e).map((id) => botao("escalar", P(id).nome + (id === e.lider ? " (leader)" : ""), { dados: `data-id="${id}" aria-pressed="${tela.equipe.includes(id)}"`, sub: `${R.ATRIBUTOS[g.atributo]} ${P(id)[g.atributo]}`, off: !tela.equipe.includes(id) && tela.equipe.length >= R.MAX_EQUIPE })).join("")}</div>
      ${tela.equipe.length ? conta(c) : ""}
      ${tela.equipe.includes(e.lider) && !e.vice ? '<p class="ruim">Your leader is joining the mission, but you have no deputy.</p>' : ""}
      <div class="opcoes">${botao("executar", "Start tonight", { classe: "forte", off: !tela.equipe.length })}</div>${VOLTAR}`;
  }

  function telaPessoa(id) {
    const m = e.grupo[id], x = P(id), pode = R.livres(e).includes(id) && id !== e.lider;
    const notas = m.notas.length ? `<ul class="notas">${m.notas.map((n) => `<li>Night ${n.dia}: ${n.texto}</li>`).join("")}</ul>` : '<p class="dica">Nothing suspicious so far.</p>';
    if (tela.acusar && pode) {
      return `<h2>What should you do about ${x.nome}?</h2>${notas}<div class="opcoes">
        ${botao("acusar", "Dismiss", { dados: 'data-pena="expulsar"', sub: "They know your hideout. You will never know whether you were right." })}
        ${botao("acusar", "Execute", { dados: 'data-pena="executar"', classe: "perigo", sub: "You will find out. If you are wrong, the group will not forgive you." })}</div>${VOLTAR}`;
    }
    return `<p class="ficha-rotulo">Dossier · field notes</p><h2>${x.nome}</h2><p>${x.oficio}. ${atributos(id)}.</p><p>In command: ${x.comando}</p>${id === e.lider ? "" : notas}
      ${pode ? `<div class="opcoes">${botao("vice", e.vice === id ? "Already deputy" : "Appoint deputy", { sub: "Takes command if you fall.", off: e.vice === id })}
      ${botao("seguir", `Investigate ${x.nome} tonight`, { sub: "Takes one night. 80% accuracy." })}
      ${botao("abrirAcusar", "Accuse of betrayal", { classe: "perigo" })}</div>` : ""}${VOLTAR}`;
  }

  function telaPalacio() {
    const c = R.chancePalacio(e);
    return `<h2>Retake the palace now</h2><p>Every available member joins. Failure means ${P(e.lider).nome} dies and the group may collapse.</p>${conta(c)}
      <p class="dica">These odds assume everyone is loyal. With a traitor, the true chance is one third of the estimate.</p>
      ${e.vice ? "" : '<p class="ruim">You have not appointed a deputy yet.</p>'}
      <div class="opcoes">${botao("confirmarPalacio", "Retake", { classe: "perigo" })}</div>${VOLTAR}`;
  }

  function painel() {
    if (e.fim) return telaFim();
    if (tela.tipo === "recomecar") return `<h2>Start over?</h2><p>Your current game on night ${e.dia} will be erased.</p><div class="opcoes">${botao("nova", "Erase and restart", { classe: "perigo" })}</div>${VOLTAR}`;
    if (e.pendente) return telaPendente();
    if (tela.tipo === "bairro") return telaBairro(tela.id);
    if (tela.tipo === "golpe") return telaGolpe();
    if (tela.tipo === "pessoa") return telaPessoa(tela.id);
    if (tela.tipo === "palacio") return telaPalacio();
    return `<h2>${e.dia === 1 ? "First night" : "Night " + e.dia}</h2>${relato()}${perigo()}<p class="dica">Select a district to plan the night, or a person to review their dossier. White dots on the map show clues you have left behind.</p>`;
  }

  /* ---------- Desenho geral ---------- */

  function humor(id) {
    const m = e.grupo[id], g = P(id).g;
    if (m.situacao === "ferido") return ["Injured", true];
    if (m.situacao === "preso") return ["Captured", true];
    if (m.situacao === "morto") return ["Dead", false];
    if (m.situacao === "fora") return ["Left", false];
    return m.lealdade < 20 ? ["Wants to leave", true] : m.lealdade < 45 ? ["Shaken", true] : ["Steady", false];
  }

  function desenhar() {
    salvar();
    const travado = !!(e.fim || e.pendente);
    $("#noite").textContent = `Night ${e.dia}, led by ${P(e.lider).nome}`;
    const consumo = Math.ceil(R.livres(e).length / 3);
    $("#recursos").innerHTML = [["Cash", e.dinheiro], ["Water", e.agua, e.agua < consumo * 2], ["Weapons", e.armas], ["Support", e.povo, e.povo < 15], ["His fear", e.medo]]
      .map((r) => `<div class="${r[2] ? "falta" : ""}"><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join("");
    const inv = $("#invadir");
    inv.innerHTML = `<span>Retake the palace</span><b>${R.chancePalacio(e).total}%</b>`;
    inv.disabled = travado;
    atualizarMapa();
    $("#painel").innerHTML = painel();

    const ordem = { livre: 0, ferido: 0, preso: 1, fora: 2, morto: 3 };
    $("#grupo").innerHTML = Object.keys(e.grupo).sort((a, b) => (b === e.lider) - (a === e.lider) || ordem[e.grupo[a].situacao] - ordem[e.grupo[b].situacao]).map((id) => {
      const h = humor(id), m = e.grupo[id], n = m.notas.length, some = ["morto", "fora"].includes(m.situacao);
      const papel = id === e.lider ? "Leader" : id === e.vice ? "Deputy" : P(id).oficio;
      return `<li><button type="button" data-acao="pessoa" data-id="${id}" class="ficha ${id === e.lider ? "lider" : ""} ${some ? "fora" : ""} ${tela.tipo === "pessoa" && tela.id === id ? "escolhida" : ""}" ${travado ? "disabled" : ""}><span class="ficha-foto" aria-hidden="true">${P(id).nome.slice(0, 1)}</span><strong>${P(id).nome}</strong><small>${papel}</small><small class="${h[1] ? "alerta" : ""}">${h[0]}</small>${n && !some && id !== e.lider ? `<small class="alerta selo-notas">${n} ${n === 1 ? "note" : "notes"}</small>` : ""}</button></li>`;
    }).join("");

    const custo = R.custoArma(e);
    $("#base").innerHTML = [
      ["arma", "Buy a weapon", `Costs ${custo} cash.`, e.dinheiro < custo],
      ["agua", "Give water to the public", `Costs ${R.CUSTO_AGUA_POVO} water. The group uses ${consumo} each night.`, e.agua < R.CUSTO_AGUA_POVO],
      ["suborno", e.suborno ? "Guard bribed" : "Bribe a guard", e.suborno ? "Helps with the final mission." : `Costs ${R.CUSTO_SUBORNO} cash. Helps with the final mission.`, e.suborno || e.dinheiro < R.CUSTO_SUBORNO],
      ["quieto", "Lie low", "Takes one night. Clues fade faster.", false]
    ].map((b) => `<button type="button" data-acao="${b[0]}" ${b[3] || travado ? "disabled" : ""}><b>${b[1]}</b><small>${b[2]}</small></button>`).join("");
  }

  function irAoPainel() {
    const el = $("#painel");
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    if (window.matchMedia("(max-width: 820px)").matches || el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }

  const inicio = () => { tela = { tipo: "relato" }; };
  const ACOES = {
    voltar: () => { tela = tela.tipo === "golpe" ? { tipo: "bairro", id: tela.id } : tela.acusar ? { tipo: "pessoa", id: tela.id } : { tipo: "relato" }; },
    pessoa: (d) => { tela = { tipo: "pessoa", id: d.id }; },
    golpe: (d) => { tela = { tipo: "golpe", id: tela.id, golpe: d.id, equipe: [] }; },
    escalar: (d) => { tela.equipe = tela.equipe.includes(d.id) ? tela.equipe.filter((x) => x !== d.id) : tela.equipe.concat(d.id); return "fica"; },
    executar: () => { if (R.executarGolpe(e, tela.golpe, tela.id, tela.equipe)) inicio(); },
    mudar: (d) => { if (R.mudar(e, d.id)) inicio(); },
    vice: () => { R.nomearVice(e, tela.id); return "fica"; },
    seguir: () => { if (R.seguir(e, tela.id)) inicio(); },
    abrirAcusar: () => { tela.acusar = true; },
    acusar: (d) => { if (R.acusar(e, tela.id, d.pena)) inicio(); },
    palacio: () => { tela = { tipo: "palacio" }; },
    confirmarPalacio: () => { if (R.invadirPalacio(e)) inicio(); },
    segurar: () => { tela = { tipo: "segurar" }; },
    batida: (d) => { if (R.responderBatida(e, d.e, d.id)) inicio(); },
    evento: (d) => { if (R.responderEvento(e, Number(d.i))) inicio(); },
    recruta: (d) => { if (R.escolherRecruta(e, d.id)) inicio(); },
    arma: () => { R.comprarArma(e); return "fica"; },
    agua: () => { R.darAgua(e); return "fica"; },
    suborno: () => { R.subornar(e); return "fica"; },
    quieto: () => { if (R.esperar(e)) inicio(); },
    recomecar: () => { tela = { tipo: "recomecar" }; },
    nova: () => { e = R.novaPartida(Date.now() | 0); inicio(); }
  };

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]"), bairro = ev.target.closest("[data-bairro]");
    if (b && !b.disabled) {
      const d = { ...b.dataset }, fica = ACOES[d.acao](d) === "fica";
      desenhar();
      if (!fica) return irAoPainel();
      /* Redesenhar apaga o botão clicado; devolve o foco a ele para quem usa teclado. */
      const mesmo = document.querySelector(`[data-acao="${d.acao}"]${d.id ? `[data-id="${d.id}"]` : ""}`);
      if (mesmo && !mesmo.disabled) mesmo.focus({ preventScroll: true });
    } else if (bairro && !e.fim && !e.pendente) {
      tela = { tipo: "bairro", id: bairro.dataset.bairro };
      desenhar(); irAoPainel();
    }
  });
  $("#mapa").addEventListener("keydown", (ev) => {
    const g = ev.target.closest("[data-bairro]");
    if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
  });

  desenharCidade();
  desenhar();
})();
