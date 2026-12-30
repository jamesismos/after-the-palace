/* Tela de After the Palace. As regras ficam em regras.js; aqui só se desenha e se escuta clique. */
(function () {
  "use strict";
  const R = window.Regras;
  const CHAVE = "after-the-palace:partida:1";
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
      const extra = [e.esconderijo === id ? "seu esconderijo" : "", !e.cacador.ferido && e.cacador.onde === id ? "o Perdigueiro está aqui" : "", `pistas: ${e.pistas[id]}`].filter(Boolean).join(", ");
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
  const VOLTAR = '<button type="button" class="voltar" data-acao="voltar">Voltar</button>';
  const atributos = (id) => Object.keys(R.ATRIBUTOS).map((a) => `${R.ATRIBUTOS[a]} ${P(id)[a]}`).join(", ");
  const outros = () => R.livres(e).filter((id) => id !== e.lider);

  function perigo() {
    if (e.cacador.ferido) return '<p class="dica">O Perdigueiro está no hospital. Aproveite.</p>';
    const d = R.distancia(e.cacador.onde, e.esconderijo);
    if (d === 0) return '<p class="ruim">Ele está no mesmo bairro que vocês.</p>';
    if (d === 1 && e.pistas[e.esconderijo] > 1) return '<p class="ruim">Dá para ouvir os cachorros daqui. E há rastro de vocês na rua.</p>';
    return `<p>O Perdigueiro está farejando: ${R.DISTRITOS[e.cacador.onde].nome}.</p>`;
  }

  function telaFim() {
    const f = e.fim, traidor = e.traidor && e.grupo[e.traidor] ? e.traidor : e.revelados[e.revelados.length - 1];
    let titulo, texto;
    if (f.tipo === "vitoria") {
      titulo = `${P(f.lider).nome} chegou à presidência`;
      texto = f.povo >= 60 ? "A praça está cheia, e desta vez ninguém foi obrigado a vir. Vão cobrar cada promessa."
        : f.medo >= 60 ? "Ninguém comemora. As pessoas fecham as janelas quando vocês passam, do mesmo jeito que fechavam para ele."
        : "De manhã, a cidade abre o jornal para saber quem manda agora. Alguém, num cinema fechado, já não gostou da resposta.";
    } else if (f.tipo === "traicao") {
      titulo = `${P(f.lider).nome} trabalhava para ele`;
      texto = `${P(f.lider).nome} assumiu o comando, pediu calma e abriu a porta. O Perdigueiro nem precisou arrombar.`;
    } else {
      titulo = "Não sobrou ninguém";
      texto = "O marechal Salgueiro discursou por três horas. Não citou o nome de vocês.";
    }
    const quem = f.tipo !== "traicao" && traidor ? `<p>O traidor desta partida: ${P(traidor).nome}.</p>` : "";
    return `<h2>${titulo}</h2>${relato()}<p>${texto}</p>${quem}
      <p>Durou ${f.dia} ${f.dia === 1 ? "noite" : "noites"}. No comando: ${e.lideres.map((id) => P(id).nome).join(", depois ")}.</p>
      <div class="opcoes">${botao("nova", "Jogar de novo", { classe: "forte" })}</div>`;
  }

  function telaPendente() {
    const q = e.pendente;
    if (q.tipo === "evento") {
      const v = R.EVENTOS[q.id];
      return `${relato()}<h2 style="margin-top:18px">${v.titulo}</h2><p>${v.texto}</p><div class="opcoes">${v.opcoes.map((o, i) => botao("evento", o[0], { dados: `data-i="${i}"`, off: o[2] && !o[2](e) })).join("")}</div>`;
    }
    if (q.tipo === "recruta") {
      return `${relato()}<h2 style="margin-top:18px">Quem entra?</h2><div class="opcoes">${q.ids.map((id) => botao("recruta", `${P(id).nome}, ${P(id).oficio.toLowerCase()}`, { dados: `data-id="${id}"`, sub: `${atributos(id)}. No comando: ${P(id).comando}` })).join("")}${botao("recruta", "Nenhum dos dois", { dados: 'data-id=""' })}</div>`;
    }
    if (tela.tipo === "segurar") {
      return `<h2>Quem segura a porta?</h2><p>Os outros saem com tudo. Essa pessoa provavelmente morre.</p><div class="opcoes">${outros().map((id) => botao("batida", P(id).nome, { dados: `data-e="segurar" data-id="${id}"`, classe: "perigo", sub: P(id).oficio })).join("")}</div>${VOLTAR}`;
    }
    return `${relato()}<h2 style="margin-top:18px">Ele achou vocês</h2><div class="opcoes">
      ${botao("batida", "Fugir pelo telhado", { dados: 'data-e="fugir"', sub: "Metade do dinheiro e da água fica. Se der errado, alguém cai.", num: R.chanceFuga(e) + "%" })}
      ${botao("segurar", "Alguém segura a porta", { sub: "Todo mundo sai com tudo, menos uma pessoa.", off: !outros().length })}
      ${botao("batida", "Enfrentar o Perdigueiro", { dados: 'data-e="lutar"', sub: e.armas < 2 ? "Precisa de 2 armas." : `Se der errado, ${P(e.lider).nome} morre.`, num: e.armas < 2 ? "" : R.chanceLuta(e) + "%", off: e.armas < 2, classe: "perigo" })}</div>`;
  }

  function telaBairro(id) {
    const d = R.DISTRITOS[id], aqui = e.esconderijo === id;
    if (id === "palacio") return `<h2>Palácio</h2><p>É aqui que ele dorme. O botão amarelo está sempre disponível.</p>${VOLTAR}`;
    const caca = !e.cacador.ferido && e.cacador.onde === id;
    const time = R.aptos(e);
    return `<h2>${d.nome}</h2>${caca ? '<p class="ruim">O Perdigueiro está neste bairro.</p>' : ""}${aqui ? "<p>Vocês dormem aqui. Golpe neste bairro traz ele para perto.</p>" : ""}
      <div class="opcoes">${R.golpesEm(e, id).map((g) => {
        const at = R.GOLPES[g].atributo, melhor = time.slice().sort((a, b) => P(b)[at] - P(a)[at]).slice(0, 1);
        return botao("golpe", R.GOLPES[g].nome, { dados: `data-id="${g}"`, sub: R.GOLPES[g].resumo, num: melhor.length ? R.chance(e, g, id, melhor).total + "%" : "", off: !time.length });
      }).join("")}
      ${aqui ? "" : botao("mudar", "Mudar o esconderijo para cá", { dados: `data-id="${id}"`, sub: `Dormir em ${d.abrigo}. Gasta a noite.` })}</div>
      <p class="dica">Chance com a melhor pessoa indo sozinha.</p>${VOLTAR}`;
  }

  function telaGolpe() {
    const g = R.GOLPES[tela.golpe], c = R.chance(e, tela.golpe, tela.id, tela.equipe);
    return `<h2>${g.nome}</h2><p>${R.DISTRITOS[tela.id].nome}. ${g.resumo} Quem vai? Até ${R.MAX_EQUIPE} pessoas.</p>
      <div class="opcoes">${R.aptos(e).map((id) => botao("escalar", P(id).nome + (id === e.lider ? " (no comando)" : ""), { dados: `data-id="${id}" aria-pressed="${tela.equipe.includes(id)}"`, sub: `${R.ATRIBUTOS[g.atributo]} ${P(id)[g.atributo]}`, off: !tela.equipe.includes(id) && tela.equipe.length >= R.MAX_EQUIPE })).join("")}</div>
      ${tela.equipe.length ? conta(c) : ""}
      ${tela.equipe.includes(e.lider) && !e.vice ? '<p class="ruim">Quem lidera vai junto e não há vice escolhido.</p>' : ""}
      <div class="opcoes">${botao("executar", "Fazer esta noite", { classe: "forte", off: !tela.equipe.length })}</div>${VOLTAR}`;
  }

  function telaPessoa(id) {
    const m = e.grupo[id], x = P(id), pode = R.livres(e).includes(id) && id !== e.lider;
    const notas = m.notas.length ? `<ul class="notas">${m.notas.map((n) => `<li>Noite ${n.dia}: ${n.texto}</li>`).join("")}</ul>` : '<p class="dica">Nada estranho até agora.</p>';
    if (tela.acusar && pode) {
      return `<h2>O que fazer com ${x.nome}?</h2>${notas}<div class="opcoes">
        ${botao("acusar", "Mandar embora", { dados: 'data-pena="expulsar"', sub: "Vai saber onde vocês dormem. Você não vai descobrir se tinha razão." })}
        ${botao("acusar", "Executar", { dados: 'data-pena="executar"', classe: "perigo", sub: "Você vai descobrir. Se errar, o grupo não perdoa." })}</div>${VOLTAR}`;
    }
    return `<p class="ficha-rotulo">Dossiê · anotações de campo</p><h2>${x.nome}</h2><p>${x.oficio}. ${atributos(id)}.</p><p>No comando: ${x.comando}</p>${id === e.lider ? "" : notas}
      ${pode ? `<div class="opcoes">${botao("vice", e.vice === id ? "Já é vice" : "Escolher como vice", { sub: "Assume se você cair.", off: e.vice === id })}
      ${botao("seguir", `Seguir ${x.nome} esta noite`, { sub: "Gasta a noite. Acerta em 80% das vezes." })}
      ${botao("abrirAcusar", "Acusar de traição", { classe: "perigo" })}</div>` : ""}${VOLTAR}`;
  }

  function telaPalacio() {
    const c = R.chancePalacio(e);
    return `<h2>Invadir o palácio agora</h2><p>Vai todo mundo que estiver de pé. Se der errado, ${P(e.lider).nome} morre e o grupo pode acabar.</p>${conta(c)}
      <p class="dica">Essa conta supõe que ninguém do grupo trabalha para ele. Com um traidor, a chance real cai para um terço.</p>
      ${e.vice ? "" : '<p class="ruim">Você ainda não escolheu um vice.</p>'}
      <div class="opcoes">${botao("confirmarPalacio", "Invadir", { classe: "perigo" })}</div>${VOLTAR}`;
  }

  function painel() {
    if (e.fim) return telaFim();
    if (tela.tipo === "recomecar") return `<h2>Recomeçar?</h2><p>A partida atual, na noite ${e.dia}, será apagada.</p><div class="opcoes">${botao("nova", "Apagar e recomeçar", { classe: "perigo" })}</div>${VOLTAR}`;
    if (e.pendente) return telaPendente();
    if (tela.tipo === "bairro") return telaBairro(tela.id);
    if (tela.tipo === "golpe") return telaGolpe();
    if (tela.tipo === "pessoa") return telaPessoa(tela.id);
    if (tela.tipo === "palacio") return telaPalacio();
    return `<h2>${e.dia === 1 ? "Primeira noite" : "Noite " + e.dia}</h2>${relato()}${perigo()}<p class="dica">Toque num bairro para planejar a noite, ou numa pessoa para ver o que se sabe dela. Os pontos brancos no mapa são as pistas que vocês deixaram.</p>`;
  }

  /* ---------- Desenho geral ---------- */

  function humor(id) {
    const m = e.grupo[id], g = P(id).g;
    if (m.situacao === "ferido") return ["Ferid" + g, true];
    if (m.situacao === "preso") return ["Pres" + g, true];
    if (m.situacao === "morto") return ["Mort" + g, false];
    if (m.situacao === "fora") return ["Foi embora", false];
    return m.lealdade < 20 ? ["Quer ir embora", true] : m.lealdade < 45 ? ["Abalad" + g, true] : ["Firme", false];
  }

  function desenhar() {
    salvar();
    const travado = !!(e.fim || e.pendente);
    $("#noite").textContent = `Noite ${e.dia}, sob o comando de ${P(e.lider).nome}`;
    const consumo = Math.ceil(R.livres(e).length / 3);
    $("#recursos").innerHTML = [["Dinheiro", e.dinheiro], ["Água", e.agua, e.agua < consumo * 2], ["Armas", e.armas], ["Povo", e.povo, e.povo < 15], ["Medo dele", e.medo]]
      .map((r) => `<div class="${r[2] ? "falta" : ""}"><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join("");
    const inv = $("#invadir");
    inv.innerHTML = `<span>Invadir o palácio</span><b>${R.chancePalacio(e).total}%</b>`;
    inv.disabled = travado;
    atualizarMapa();
    $("#painel").innerHTML = painel();

    const ordem = { livre: 0, ferido: 0, preso: 1, fora: 2, morto: 3 };
    $("#grupo").innerHTML = Object.keys(e.grupo).sort((a, b) => (b === e.lider) - (a === e.lider) || ordem[e.grupo[a].situacao] - ordem[e.grupo[b].situacao]).map((id) => {
      const h = humor(id), m = e.grupo[id], n = m.notas.length, some = ["morto", "fora"].includes(m.situacao);
      const papel = id === e.lider ? "No comando" : id === e.vice ? "Vice" : P(id).oficio;
      return `<li><button type="button" data-acao="pessoa" data-id="${id}" class="ficha ${id === e.lider ? "lider" : ""} ${some ? "fora" : ""} ${tela.tipo === "pessoa" && tela.id === id ? "escolhida" : ""}" ${travado ? "disabled" : ""}><span class="ficha-foto" aria-hidden="true">${P(id).nome.slice(0, 1)}</span><strong>${P(id).nome}</strong><small>${papel}</small><small class="${h[1] ? "alerta" : ""}">${h[0]}</small>${n && !some && id !== e.lider ? `<small class="alerta selo-notas">${n} ${n === 1 ? "anotação" : "anotações"}</small>` : ""}</button></li>`;
    }).join("");

    const custo = R.custoArma(e);
    $("#base").innerHTML = [
      ["arma", "Comprar uma arma", `Custa ${custo} de dinheiro.`, e.dinheiro < custo],
      ["agua", "Dar água ao povo", `Custa ${R.CUSTO_AGUA_POVO} de água. O grupo bebe ${consumo} por noite.`, e.agua < R.CUSTO_AGUA_POVO],
      ["suborno", e.suborno ? "Guarda comprado" : "Comprar um guarda", e.suborno ? "Vai deixar um portão aberto." : `Custa ${R.CUSTO_SUBORNO} de dinheiro. Ajuda na invasão.`, e.suborno || e.dinheiro < R.CUSTO_SUBORNO],
      ["quieto", "Ficar quieto", "Gasta a noite. As pistas esfriam mais rápido.", false]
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
