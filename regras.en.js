/* Regras de After the Palace. Sem DOM: tudo aqui roda também no Node, para testes e simulação. */
(function (raiz) {
  "use strict";

  const DISTRITOS = {
    palacio: { nome: "Palace", esconde: false },
    morro: { nome: "Hill", esconde: true, abrigo: "a rooftop on the Hill" },
    centro: { nome: "Downtown", esconde: true, abrigo: "an abandoned downtown office" },
    mercado: { nome: "Market", esconde: true, abrigo: "a butcher shop storeroom in the Market" },
    porto: { nome: "Harbor", esconde: true, abrigo: "a container in the Harbor" },
    usina: { nome: "Power Plant", esconde: true, abrigo: "the old pump house" },
    estacao: { nome: "Station", esconde: true, abrigo: "the closed cinema by the Station" }
  };
  const ANEL = ["morro", "centro", "mercado", "porto", "usina", "estacao"];
  const VIZINHOS = { palacio: ANEL.slice() };
  ANEL.forEach((d, i) => { VIZINHOS[d] = [ANEL[(i + 5) % 6], ANEL[(i + 1) % 6], "palacio"]; });

  const PESSOAS = {
    mara: { nome: "Mara", g: "a", oficio: "Former teacher", forca: 1, sombra: 2, labia: 4, comando: "People listen to her: earn more support." },
    ivo: { nome: "Ivo", g: "o", oficio: "Former soldier", forca: 4, sombra: 1, labia: 1, comando: "Experienced leader: +8 on armed missions." },
    nina: { nome: "Nina", g: "a", oficio: "Safecracker", forca: 1, sombra: 4, labia: 2, comando: "Leaves fewer clues after missions." },
    caio: { nome: "Caio", g: "o", oficio: "Radio host", forca: 1, sombra: 2, labia: 3, comando: "Underground radio: +1 support each night." },
    dante: { nome: "Dante", g: "o", oficio: "Bank robber", forca: 4, sombra: 2, labia: 2, comando: "Money is his priority: earns more cash." },
    irene: { nome: "Irene", g: "a", oficio: "Power plant engineer", forca: 2, sombra: 3, labia: 1, comando: "Technical expertise: +10 on sabotage missions." },
    tomas: { nome: "Tomás", g: "o", oficio: "Former palace guard", forca: 3, sombra: 2, labia: 2, comando: "Knows the palace: +5 on the final mission." },
    lia: { nome: "Lia", g: "a", oficio: "Doctor", forca: 1, sombra: 2, labia: 3, comando: "Injured members recover in one night." },
    rato: { nome: "Rato", g: "o", oficio: "Smuggler", forca: 2, sombra: 4, labia: 2, comando: "Weapons cost half as much." },
    olga: { nome: "Olga", g: "a", oficio: "Retired guerrilla", forca: 3, sombra: 3, labia: 2, comando: "Experienced at escaping: +15 on escapes." }
  };

  const ATRIBUTOS = { forca: "Strength", sombra: "Stealth", labia: "Persuasion" };

  const GOLPES = {
    carro: { nome: "Armored car raid", resumo: "Earn cash.", onde: ["centro", "mercado", "porto"], base: 42, atributo: "forca", armado: true, pistas: 3 },
    agua: { nome: "Water supply raid", resumo: "Gain water for your group and the public.", onde: ["usina", "porto", "morro"], base: 52, atributo: "sombra", pistas: 2 },
    arsenal: { nome: "Arsenal raid", resumo: "Gain weapons.", onde: ["porto", "usina"], base: 36, atributo: "forca", armado: true, pistas: 3 },
    sabotagem: { nome: "Blackout", resumo: "Frightens the president and helps with the final mission for two nights.", onde: ["usina", "estacao"], base: 44, atributo: "sombra", pistas: 2 },
    atentado: { nome: "Violent attack", resumo: "Frightens the president. The public may never forgive you.", onde: ["centro", "estacao", "mercado"], base: 46, atributo: "forca", armado: true, pistas: 4 },
    planta: { nome: "Palace plans", resumo: "A significant bonus on the final mission. Only needed once.", onde: ["centro"], base: 38, atributo: "sombra", pistas: 2 },
    recrutar: { nome: "Recruit someone", resumo: "More people. Perhaps the wrong person.", onde: ["morro", "mercado", "estacao"], base: 60, atributo: "labia", pistas: 1 },
    resgate: { nome: "Prison rescue", resumo: "Free one of your group.", onde: ["centro"], base: 38, atributo: "forca", armado: true, pistas: 4 }
  };

  const CUSTO_ARMA = 2, CUSTO_SUBORNO = 5, CUSTO_AGUA_POVO = 2, MAX_EQUIPE = 3;

  /* Sorteio com semente guardada no estado: a mesma partida salva dá o mesmo resultado. */
  function sorteio(e) {
    e.semente = (e.semente + 0x6d2b79f5) | 0;
    let t = e.semente;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const acerta = (e, pct) => sorteio(e) * 100 < pct;
  const entre = (e, a, b) => a + Math.floor(sorteio(e) * (b - a + 1));
  const um = (e, lista) => lista[Math.floor(sorteio(e) * lista.length)];
  const lim = (v, a = 0, b = 100) => Math.max(a, Math.min(b, Math.round(v)));

  const p = (id) => PESSOAS[id];
  const membros = (e) => Object.keys(e.grupo);
  const livres = (e) => membros(e).filter((id) => ["livre", "ferido"].includes(e.grupo[id].situacao));
  const aptos = (e) => membros(e).filter((id) => e.grupo[id].situacao === "livre");
  const presos = (e) => membros(e).filter((id) => e.grupo[id].situacao === "preso");
  const lidera = (e, id) => e.lider === id;
  const conta = (e, texto, tom) => { e.relato.push({ texto, tom: tom || "neutro" }); };
  const nota = (e, id, texto) => {
    const n = e.grupo[id].notas;
    n.push({ dia: e.dia, texto });
    if (n.length > 6) n.shift();
  };
  const novoMembro = () => ({ situacao: "livre", lealdade: 70, volta: 0, notas: [] });

  function novaPartida(semente) {
    const e = {
      versao: 1, semente: semente | 0, dia: 1, fim: null,
      dinheiro: 2, agua: 5, armas: 0, povo: 30, medo: 0,
      planta: false, suborno: false, apagao: 0,
      lider: "mara", vice: null, lideres: ["mara"], traidor: null, revelados: [],
      esconderijo: "estacao", noitesNoAbrigo: 0,
      cacador: { onde: "palacio", ferido: 0, golpes: {}, locais: {} },
      pistas: { palacio: 0, morro: 0, centro: 0, mercado: 0, porto: 0, usina: 0, estacao: 0 },
      grupo: { mara: novoMembro(), ivo: novoMembro(), nina: novoMembro(), caio: novoMembro() },
      fila: ["dante", "irene", "tomas", "lia", "rato", "olga"],
      pendente: null, eventosVistos: [], relato: [], historico: []
    };
    for (let i = e.fila.length - 1; i > 0; i--) {
      const j = Math.floor(sorteio(e) * (i + 1));
      [e.fila[i], e.fila[j]] = [e.fila[j], e.fila[i]];
    }
    /* Metade das vezes o traidor já está na sala. Na outra metade, vai se oferecer para entrar. */
    e.traidor = acerta(e, 50) ? um(e, ["ivo", "nina", "caio"]) : um(e, e.fila.slice(0, 3));
    conta(e, "Marshal Salgueiro seized the palace a year ago. The four of you are hiding in a closed cinema with two stacks of cash and five containers of water.");
    conta(e, "The Hound is already looking for you. And someone may be working for him.", "ruim");
    return e;
  }

  /* ---------- Chances ---------- */

  function repeticoes(e, golpe) {
    return (e.cacador.golpes[golpe] || []).filter((d) => e.dia - d <= 5).length;
  }

  function chance(e, golpe, distrito, equipe) {
    const g = GOLPES[golpe];
    const fatores = [["Mission difficulty", g.base]];
    if (equipe.length) {
      const melhor = equipe.reduce((a, b) => (p(b)[g.atributo] > p(a)[g.atributo] ? b : a));
      fatores.push([`${p(melhor).nome}'s ${ATRIBUTOS[g.atributo]}`, p(melhor)[g.atributo] * 7]);
      if (equipe.length > 1) fatores.push(["More people on the team", (equipe.length - 1) * 6]);
      const abalados = equipe.filter((id) => e.grupo[id].lealdade < 35).length;
      if (abalados) fatores.push(["Shaken members in the group", abalados * -6]);
    }
    if (g.armado && e.armas) fatores.push(["Weapons", Math.min(e.armas, 6) * 2]);
    if (g.armado && e.lider === "ivo") fatores.push(["Ivo in command", 8]);
    if (golpe === "sabotagem" && e.lider === "irene") fatores.push(["Irene in command", 10]);
    if (e.dica && e.dica.golpe === golpe) fatores.push(["Tip received", 15]);
    const vezes = repeticoes(e, golpe);
    if (vezes) fatores.push(["He expects this mission", vezes * -11]);
    if (e.cacador.onde === distrito && !e.cacador.ferido) fatores.push(["The Hound is here", -25]);
    if (e.dia >= 20) fatores.push(["Curfew", -6]);
    return { total: lim(fatores.reduce((s, f) => s + f[1], 0), 3, 95), fatores };
  }

  function chancePalacio(e) {
    const fatores = [["Pure luck", 1]];
    const somar = (nome, v) => { if (Math.round(v)) fatores.push([nome, Math.round(v)]); };
    somar("Weapons", Math.min(e.armas, 10) * 3);
    somar("President's fear", e.medo * 0.32);
    somar("Public support", Math.max(0, e.povo - 30) * 0.28);
    somar("More members", Math.max(0, aptos(e).length - 4) * 3);
    if (e.planta) somar("Palace plans", 12);
    if (e.suborno) somar("Guard bribed", 10);
    if (e.apagao) somar("City blackout", 9);
    if (e.lider === "tomas") somar("Tomás in command", 5);
    return { total: lim(fatores.reduce((s, f) => s + f[1], 0), 1, 92), fatores };
  }

  function golpesEm(e, distrito) {
    return Object.keys(GOLPES).filter((id) => {
      if (!GOLPES[id].onde.includes(distrito)) return false;
      if (id === "planta" && e.planta) return false;
      if (id === "recrutar" && !e.fila.length) return false;
      if (id === "resgate" && !presos(e).length) return false;
      return true;
    });
  }

  /* ---------- Quedas e sucessão ---------- */

  function derrubar(e, id, como) {
    const m = e.grupo[id];
    if (!m || ["morto", "fora"].includes(m.situacao)) return;
    m.situacao = como;
    m.volta = como === "ferido" ? (e.lider === "lia" ? 1 : 2) : como === "preso" ? 3 : 0;
    if (e.vice === id && como !== "ferido") e.vice = null;
    if (id === e.lider && como !== "ferido") {
      conta(e, como === "morto" ? `${p(id).nome} died in command.` : `${p(id).nome} was captured while in command.`, "ruim");
      e.precisaSucessao = true;
    }
  }

  function sucessao(e) {
    if (!e.precisaSucessao || e.fim) return;
    e.precisaSucessao = false;
    const vivos = livres(e);
    if (!vivos.length) return terminar(e, "aniquilados");
    let novo = e.viceNoGolpe && vivos.includes(e.viceNoGolpe) ? e.viceNoGolpe : e.vice;
    if (!novo || !vivos.includes(novo)) {
      novo = um(e, vivos);
      if (vivos.length > 2) {
        const sai = um(e, vivos.filter((id) => id !== novo));
        e.grupo[sai].situacao = "fora";
        conta(e, `No successor had been chosen. The group argued, and ${p(sai).nome} left in the night.`, "ruim");
      }
    }
    if (novo === e.traidor) { e.lider = novo; e.revelados.push(novo); return terminar(e, "traicao"); }
    e.lider = novo;
    e.lideres.push(novo);
    if (e.vice === novo) e.vice = null;
    livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 6); });
    conta(e, `${p(novo).nome} takes command. ${p(novo).comando}`, "vira");
  }

  function terminar(e, tipo) {
    e.pendente = null;
    e.fim = { tipo, dia: e.dia, lider: e.lider, povo: e.povo, medo: e.medo };
  }

  function mexerPovo(e, v) {
    if (v > 0 && e.lider === "mara") v = Math.round(v * 1.3);
    e.povo = lim(e.povo + v);
  }

  /* ---------- Traidor e indícios ---------- */

  const traidorSolto = (e) => e.traidor && livres(e).includes(e.traidor);
  const SUSPEITAS = [
    "Went out for cigarettes and took an hour.",
    "Hung up when someone came in.",
    "Asked twice where the next mission would be.",
    "Showed up with a new watch.",
    "Told a childhood story. This time, the city was different.",
    "Did not sleep at the hideout. Claimed otherwise."
  ];

  function indicio(e) {
    if (traidorSolto(e) && e.traidor !== e.lider && acerta(e, 30)) return nota(e, e.traidor, um(e, SUSPEITAS));
    const outros = livres(e).filter((id) => id !== e.lider && id !== e.traidor);
    if (outros.length && acerta(e, 13)) nota(e, um(e, outros), um(e, SUSPEITAS));
  }

  function vazamento(e) {
    if (!traidorSolto(e) || !acerta(e, 34)) return;
    e.pistas[e.esconderijo] += 2;
    const outros = livres(e).filter((id) => id !== e.lider && id !== e.traidor);
    if (outros.length && acerta(e, 45)) {
      const par = [e.traidor, um(e, outros)];
      if (acerta(e, 50)) par.reverse();
      conta(e, `A patrol was seen asking about the right street. Only ${p(par[0]).nome} and ${p(par[1]).nome} left yesterday.`, "suspeita");
      par.forEach((id) => nota(e, id, "Was out on the night a patrol appeared in the street."));
    }
  }

  /* ---------- Golpes ---------- */

  function podeAgir(e) { return !e.fim && !e.pendente; }

  function executarGolpe(e, golpe, distrito, equipe) {
    if (!podeAgir(e) || !golpesEm(e, distrito).includes(golpe)) return false;
    equipe = [...new Set(equipe)].filter((id) => aptos(e).includes(id)).slice(0, MAX_EQUIPE);
    if (!equipe.length) return false;
    e.relato = [];
    e.viceNoGolpe = e.vice;
    const g = GOLPES[golpe];
    const sabotado = equipe.includes(e.traidor) && equipe.length > 1;
    const c = chance(e, golpe, distrito, equipe).total - (sabotado ? 18 : 0);
    const deu = acerta(e, c);
    let rastro = g.pistas + (equipe.length === 3 ? 1 : 0) + (deu ? 0 : 1) - (e.lider === "nina" ? 1 : 0);
    e.pistas[distrito] += Math.max(0, rastro);
    (e.cacador.golpes[golpe] = e.cacador.golpes[golpe] || []).push(e.dia);
    e.cacador.locais[distrito] = (e.cacador.locais[distrito] || 0) + 1;
    if (e.dica && e.dica.golpe === golpe) e.dica = null;
    if (deu) sucesso(e, golpe, distrito, equipe); else fracasso(e, golpe, distrito, equipe, sabotado);
    sucessao(e);
    passarNoite(e);
    return true;
  }

  function sucesso(e, golpe, distrito, equipe) {
    const onde = DISTRITOS[distrito].nome;
    equipe.forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade + 3); });
    if (golpe === "carro") {
      const v = entre(e, 3, 5) + (e.lider === "dante" ? 2 : 0);
      e.dinheiro += v;
      conta(e, `The raid succeeded. You gained ${v} cash.`, "bom");
    } else if (golpe === "agua") {
      const v = entre(e, 4, 6);
      e.agua += v;
      conta(e, `The water supply is yours. The driver's family is thirsty too. You gained ${v} water.`, "bom");
    } else if (golpe === "arsenal") {
      const v = entre(e, 2, 3);
      e.armas += v;
      conta(e, `You gained ${v} weapons. One crate was empty.`, "bom");
    } else if (golpe === "sabotagem") {
      e.medo = lim(e.medo + 11); e.apagao = 3; mexerPovo(e, -1);
      conta(e, `The lights went out in ${onde}, then across the city. The palace was thrown into chaos.`, "bom");
    } else if (golpe === "atentado") {
      e.medo = lim(e.medo + 21);
      if (acerta(e, 40)) {
        mexerPovo(e, -15);
        livres(e).forEach((id) => { if (id !== e.traidor) e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 7); });
        conta(e, "The president canceled his speeches and went into hiding. But civilians were caught in the violence. The newspaper printed their names.", "ruim");
      } else {
        mexerPovo(e, -5);
        conta(e, `The incident in ${onde} claimed no lives. The president and the city spent the night afraid.`, "bom");
      }
    } else if (golpe === "planta") {
      e.planta = true;
      conta(e, "You recovered the palace plans.", "bom");
    } else if (golpe === "recrutar") {
      e.pendente = { tipo: "recruta", ids: e.fila.slice(0, 2) };
      conta(e, "Two people agreed to talk. You can only take one.", "bom");
    } else if (golpe === "resgate") {
      const id = presos(e)[0];
      e.grupo[id].situacao = "ferido"; e.grupo[id].volta = 2;
      livres(e).forEach((x) => { e.grupo[x].lealdade = lim(e.grupo[x].lealdade + 10); });
      conta(e, `${p(id).nome} was brought back. Everyone saw that you return for your own.`, "bom");
    }
  }

  function fracasso(e, golpe, distrito, equipe, sabotado) {
    const caca = e.cacador.onde === distrito && !e.cacador.ferido;
    conta(e, caca
      ? "The Hound was already waiting."
      : `Mission failed: ${GOLPES[golpe].nome.toLowerCase()} in ${DISTRITOS[distrito].nome}. The sirens came early.`, "ruim");
    let alguem = false;
    const mole = golpe === "recrutar" ? 0.35 : 1;
    equipe.forEach((id) => {
      if (id === e.traidor) return;
      const r = sorteio(e) * 100 / ((caca ? 1.8 : 1) * mole);
      const x = p(id);
      if (r < 7) { derrubar(e, id, "morto"); conta(e, `${x.nome} never came back. They found the coat.`, "ruim"); alguem = true; }
      else if (r < 18) { derrubar(e, id, "preso"); if (id !== e.lider) conta(e, `${x.nome} was taken to the downtown prison.`, "ruim"); alguem = true; }
      else if (r < 48) { derrubar(e, id, "ferido"); conta(e, `${x.nome} returned injured.`, "ruim"); alguem = true; }
      e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 5);
    });
    if (!alguem) conta(e, "You came back empty-handed, but you came back.");
    if (sabotado && acerta(e, 60)) {
      nota(e, e.traidor, "Joined the failed mission and came back without a scratch.");
      conta(e, `${p(e.traidor).nome} came back without a scratch.`, "suspeita");
    }
  }

  function seguir(e, alvo) {
    if (!podeAgir(e) || alvo === e.lider || !livres(e).includes(alvo)) return false;
    e.relato = [];
    const culpado = alvo === e.traidor;
    const certo = acerta(e, 80);
    if (culpado === certo) {
      nota(e, alvo, "Seen getting into an unmarked official car.");
      conta(e, `You followed ${p(alvo).nome} all night. They got into an unmarked car. It may be exactly what it seems.`, "suspeita");
    } else {
      nota(e, alvo, "Watched all night. Nothing unusual.");
      conta(e, `You followed ${p(alvo).nome} all night. They visited their mother and returned. It may be nothing.`);
    }
    passarNoite(e);
    return true;
  }

  function mudar(e, distrito) {
    if (!podeAgir(e) || !DISTRITOS[distrito] || !DISTRITOS[distrito].esconde || distrito === e.esconderijo) return false;
    e.relato = [];
    e.esconderijo = distrito; e.noitesNoAbrigo = 0;
    conta(e, `You moved before sunrise. New hideout: ${DISTRITOS[distrito].abrigo}.`);
    passarNoite(e);
    return true;
  }

  function esperar(e) {
    if (!podeAgir(e)) return false;
    e.relato = [];
    conta(e, "Lights out. Nobody leaves. Your trail grows colder.");
    ANEL.forEach((d) => { e.pistas[d] = Math.max(0, e.pistas[d] - 1); });
    passarNoite(e);
    return true;
  }

  /* ---------- No esconderijo (não gasta a noite) ---------- */

  const custoArma = (e) => (e.lider === "rato" ? 1 : CUSTO_ARMA);
  function comprarArma(e) {
    if (!podeAgir(e) || e.dinheiro < custoArma(e)) return false;
    e.dinheiro -= custoArma(e); e.armas += 1; return true;
  }
  function darAgua(e) {
    if (!podeAgir(e) || e.agua < CUSTO_AGUA_POVO) return false;
    e.agua -= CUSTO_AGUA_POVO; mexerPovo(e, 7); return true;
  }
  function subornar(e) {
    if (!podeAgir(e) || e.suborno || e.dinheiro < CUSTO_SUBORNO) return false;
    e.dinheiro -= CUSTO_SUBORNO; e.suborno = true; return true;
  }
  function nomearVice(e, id) {
    if (!podeAgir(e) || id === e.lider || !livres(e).includes(id)) return false;
    e.vice = id; return true;
  }
  function acusar(e, id, pena) {
    if (!podeAgir(e) || id === e.lider || !livres(e).includes(id)) return false;
    e.relato = [];
    const x = p(id), culpado = id === e.traidor;
    if (e.vice === id) e.vice = null;
    if (pena === "executar") {
      e.grupo[id].situacao = "morto";
      if (culpado) {
        e.revelados.push(id); e.traidor = null;
        conta(e, `A police radio was hidden in ${x.nome}'s coat. You were right.`, "bom");
      } else {
        livres(e).forEach((o) => { e.grupo[o].lealdade = lim(e.grupo[o].lealdade - 26); });
        mexerPovo(e, -6);
        conta(e, `${x.nome} had nothing but a family photo. Everyone saw it. You killed an innocent person.`, "ruim");
      }
    } else {
      e.grupo[id].situacao = "fora";
      e.pistas[e.esconderijo] += culpado ? 5 : 1;
      if (culpado) e.traidor = null;
      livres(e).forEach((o) => { e.grupo[o].lealdade = lim(e.grupo[o].lealdade - 8); });
      conta(e, `${x.nome} left without looking back. They know your hideout. You will never be certain.`, "suspeita");
    }
    return true;
  }

  /* ---------- A noite passa ---------- */

  function distancia(a, b) {
    if (a === b) return 0;
    return VIZINHOS[a].includes(b) ? 1 : 2;
  }
  function velocidade(e) { return e.medo >= 60 || e.dia >= 20 ? 2 : 1; }

  function moverCacador(e) {
    const c = e.cacador;
    if (c.ferido > 0) { c.ferido -= 1; if (!c.ferido) conta(e, "The Hound is out of hospital. Now it is personal.", "ruim"); return; }
    /* Só usa pistas visíveis no mapa e o hábito de vocês. Nunca lê a posição do esconderijo. */
    let alvo = null, melhor = 0;
    ANEL.forEach((d) => {
      const nota = e.pistas[d] ? e.pistas[d] * 2 + Math.min(3, c.locais[d] || 0) - distancia(c.onde, d) * 1.5 + sorteio(e) : 0;
      if (nota > melhor) { melhor = nota; alvo = d; }
    });
    if (!alvo) alvo = um(e, VIZINHOS[c.onde]);
    for (let i = 0; i < velocidade(e) && c.onde !== alvo; i++) {
      c.onde = VIZINHOS[c.onde].includes(alvo) ? alvo : "palacio";
    }
  }

  function passarNoite(e) {
    if (e.fim) return;
    const gasto = Math.ceil(livres(e).length / 3);
    if (e.agua >= gasto) e.agua -= gasto;
    else {
      e.agua = 0;
      livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 12); });
      conta(e, "The water is gone. Nobody complains out loud, which is worse.", "ruim");
    }
    e.medo = lim(e.medo - 1);
    if (e.apagao) e.apagao -= 1;
    if (e.lider === "caio") mexerPovo(e, 1);
    e.noitesNoAbrigo += 1;
    if (e.noitesNoAbrigo > 3) e.pistas[e.esconderijo] += 1;
    if (e.povo < 15) e.pistas[e.esconderijo] += 1;
    vazamento(e); indicio(e);
    voltas(e); desercoes(e);
    if (e.fim) return;
    moverCacador(e);
    e.dia += 1;
    if (e.dia === 20) conta(e, "Curfew. Missions are harder, and the Hound has more people.", "ruim");
    const h = e.cacador;
    if (h.onde === e.esconderijo && !h.ferido) {
      if (acerta(e, Math.min(88, 8 + e.pistas[e.esconderijo] * 13))) {
        const antes = e.pendente;
        e.pendente = { tipo: "batida" };
        if (antes && antes.tipo === "recruta") conta(e, "The conversation with the recruits ended there.");
        conta(e, "Three knocks at the door. Nobody you know.", "ruim");
      } else conta(e, "The Hound passed by your street, stopped, then kept walking.", "ruim");
    }
    ANEL.forEach((d) => { e.pistas[d] = Math.max(0, e.pistas[d] - (e.povo >= 60 ? 2 : 1)); });
    if (!e.pendente && e.dia > 2 && acerta(e, 30)) sortearEvento(e);
  }

  function voltas(e) {
    membros(e).forEach((id) => {
      const m = e.grupo[id];
      if (m.situacao === "ferido" && --m.volta <= 0) { m.situacao = "livre"; conta(e, `${p(id).nome} is back on their feet.`); }
      else if (m.situacao === "preso") {
        m.volta -= 1;
        if (m.volta === 1 && acerta(e, 40)) {
          e.pistas[e.esconderijo] += 2;
          conta(e, `They say ${p(id).nome} talked in prison.`, "suspeita");
        }
        if (acerta(e, 4)) {
          m.situacao = "livre"; nota(e, id, "Escaped from prison unaided. Nobody escapes that prison.");
          conta(e, `${p(id).nome} appeared at the door, claiming to have escaped from prison.`, "suspeita");
          if (!e.traidor && acerta(e, 50)) e.traidor = id;
        }
      }
    });
  }

  function desercoes(e) {
    livres(e).forEach((id) => {
      if (id === e.lider || id === e.traidor || e.grupo[id].lealdade >= 20 || !acerta(e, 40)) return;
      e.grupo[id].situacao = "fora";
      if (e.vice === id) e.vice = null;
      const leva = Math.min(2, e.dinheiro);
      e.dinheiro -= leva;
      conta(e, `${p(id).nome} left${leva ? " and took some of the cash" : ""}. A blank note was left behind.`, "ruim");
    });
  }

  /* ---------- Batida no esconderijo ---------- */

  const chanceFuga = (e) => lim(42 + p(e.lider).sombra * 7 + (e.lider === "olga" ? 15 : 0), 5, 92);
  const chanceLuta = (e) => lim(18 + e.armas * 6 + p(e.lider).forca * 4, 5, 85);

  function responderBatida(e, escolha, quem) {
    if (!e.pendente || e.pendente.tipo !== "batida") return false;
    if (escolha === "lutar" && e.armas < 2) return false;
    if (escolha === "segurar" && (quem === e.lider || !livres(e).includes(quem))) return false;
    e.pendente = null; e.relato = []; e.viceNoGolpe = e.vice;
    if (escolha === "fugir") {
      const limpo = acerta(e, chanceFuga(e));
      e.dinheiro = Math.floor(e.dinheiro / 2); e.agua = Math.ceil(e.agua / 2);
      if (limpo) conta(e, "Everyone escaped. Half the supplies were lost.");
      else {
        const vitima = acerta(e, 40) ? e.lider : um(e, livres(e));
        if (vitima === e.traidor) conta(e, `${p(vitima).nome} was left behind and, for some reason, was not captured.`, "suspeita");
        else {
          conta(e, "The escape failed.", "ruim");
          const morre = acerta(e, 55);
          derrubar(e, vitima, morre ? "morto" : "preso");
          if (vitima !== e.lider) conta(e, `${p(vitima).nome} ${morre ? "died" : "was captured"} during the escape.`, "ruim");
        }
      }
    } else if (escolha === "segurar") {
      if (quem === e.traidor) {
        e.revelados.push(quem); e.grupo[quem].situacao = "fora"; e.traidor = null;
        if (e.vice === quem) e.vice = null;
        conta(e, `${p(quem).nome} opened the door. The Hound greeted them by name. Now you know who it was.`, "vira");
      } else {
        derrubar(e, quem, acerta(e, 70) ? "morto" : "preso");
        conta(e, `${p(quem).nome} bought enough time for the others to get away.`, "ruim");
      }
      livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 9); });
    } else {
      if (acerta(e, chanceLuta(e))) {
        e.armas -= 1; e.cacador.ferido = 4; e.cacador.onde = "palacio"; e.medo = lim(e.medo + 10);
        conta(e, "The Hound was injured. You have a few nights.", "bom");
      } else {
        e.armas = Math.max(0, e.armas - 2);
        conta(e, "It lasted less than a minute.", "ruim");
        derrubar(e, e.lider, "morto");
      }
    }
    sucessao(e);
    if (e.fim) return true;
    const opcoes = ANEL.filter((d) => d !== e.esconderijo && d !== e.cacador.onde).sort((a, b) => e.pistas[a] - e.pistas[b]);
    e.pistas[e.esconderijo] = 0;
    e.esconderijo = um(e, opcoes.slice(0, 3)); e.noitesNoAbrigo = 0;
    conta(e, `New hideout: ${DISTRITOS[e.esconderijo].abrigo}.`);
    return true;
  }

  function escolherRecruta(e, id) {
    if (!e.pendente || e.pendente.tipo !== "recruta") return false;
    if (id && !e.pendente.ids.includes(id)) return false;
    e.pendente.ids.forEach((x) => { e.fila = e.fila.filter((f) => f !== x); if (x !== id) e.fila.push(x); });
    e.pendente = null; e.relato = [];
    if (!id) { conta(e, "You did not trust either of them. They are still out there."); return true; }
    e.grupo[id] = novoMembro(); e.grupo[id].lealdade = 60;
    /* Sem traidor vivo, o regime tenta plantar outro. */
    if (!e.traidor && acerta(e, 18)) e.traidor = id;
    conta(e, `${p(id).nome} joined the group. ${p(id).oficio}. At least, that is what they say.`, "bom");
    return true;
  }

  /* ---------- Acontecimentos ---------- */

  const EVENTOS = {
    menino: {
      titulo: "The boy's note", texto: "A boy offers a tip about an upcoming mission. He wants water in return.",
      opcoes: [
        ["Give 1 water and accept the tip", (e) => { if (e.agua) e.agua -= 1; e.dica = { golpe: "carro" }; conta(e, "The next armored car mission will be easier."); }],
        ["Send the boy away", (e) => { mexerPovo(e, -3); conta(e, "He ran off. The whole street saw him."); }]
      ]
    },
    hospital: {
      titulo: "The hospital has no water", texto: "The hospital on the Hill has run out. They ask for three containers. You are thirsty too.",
      opcoes: [
        ["Give 3 water", (e) => { e.agua -= 3; mexerPovo(e, 14); conta(e, "Nobody asked where it came from. Everyone knew.", "bom"); }, (e) => e.agua >= 3],
        ["Say you have none", (e) => { mexerPovo(e, -6); conta(e, "A doctor looked at the supplies behind you and said nothing.", "ruim"); }]
      ]
    },
    recompensa: {
      titulo: "A million for your head", texto: "Your leader's face is on every poster. The group reads the reward aloud, then goes quiet.",
      opcoes: [
        ["Share 2 cash with the group", (e) => { e.dinheiro -= 2; livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade + 12); }); conta(e, "They laughed at the poster. Just as you hoped.", "bom"); }, (e) => e.dinheiro >= 2],
        ["Change the subject", (e) => { livres(e).forEach((id) => { if (id !== e.lider) e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 7); }); conta(e, "Nobody laughed.", "ruim"); }]
      ]
    },
    discurso: {
      titulo: "He is on television", texto: "The Marshal calls you rats on a live broadcast. An opportunity to answer arises.",
      opcoes: [
        ["Respond on air", (e) => { mexerPovo(e, 9); e.medo = lim(e.medo + 5); e.pistas[e.esconderijo] += 3; conta(e, "Forty seconds on air. The city heard you. So did your enemies.", "bom"); }],
        ["Turn off the TV", (e) => { conta(e, "He spoke for two hours."); }]
      ]
    },
    desertor: {
      titulo: "The soldier in the rain", texto: "A deserter offers two weapons. He asks you not to ask his name.",
      opcoes: [
        ["Accept the weapons", (e) => { e.armas += 2; if (acerta(e, 35)) { e.pistas[e.esconderijo] += 4; conta(e, "You gained 2 weapons. The offer was a trap.", "suspeita"); } else conta(e, "You gained 2 weapons. He disappeared into the rain.", "bom"); }],
        ["Refuse", (e) => { conta(e, "He left. Perhaps he was only a soldier."); }]
      ]
    },
    falso: {
      titulo: "False lead", texto: "A taxi driver offers to spread a false rumor about your hideout. He wants 2 cash.",
      opcoes: [
        ["Pay", (e) => { e.dinheiro -= 2; const d = um(e, ANEL.filter((x) => distancia(x, e.esconderijo) === 2)); e.pistas[d] += 5; conta(e, `Now everyone swears you are in ${DISTRITOS[d].nome}.`, "bom"); }, (e) => e.dinheiro >= 2],
        ["Do not trust him", (e) => { conta(e, "He shrugged and turned on the meter."); }]
      ]
    },
    saque: {
      titulo: "Unrest in the Market", texto: "Hunger has turned into unrest. You can profit from the confusion or protect the crowd.",
      opcoes: [
        ["Take advantage", (e) => { e.dinheiro += 3; mexerPovo(e, -8); conta(e, "You gained 3 cash. A woman recognized you.", "ruim"); }],
        ["Protect the crowd", (e) => { mexerPovo(e, 8); e.pistas.mercado += 2; conta(e, "Nobody died. Tomorrow they will say it was thanks to you.", "bom"); }]
      ]
    },
    proposta: {
      titulo: "The president's offer", texto: "An envelope with money and a message: betray one of your own and I will forget the others.",
      opcoes: [
        ["Keep the money and say nothing", (e) => { e.dinheiro += 4; e.pistas[e.esconderijo] += 3; conta(e, "You gained 4 cash. The envelope reached you. He knows almost everything.", "suspeita"); }],
        ["Burn it in front of the group", (e) => { livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade + 9); }); conta(e, "It burned well. Someone stared at the money for too long, but you missed who.", "bom"); }]
      ]
    }
  };

  function sortearEvento(e) {
    let ids = Object.keys(EVENTOS).filter((id) => !e.eventosVistos.includes(id));
    if (!ids.length) return;
    const id = um(e, ids);
    e.eventosVistos.push(id);
    e.pendente = { tipo: "evento", id };
  }

  function responderEvento(e, indice) {
    if (!e.pendente || e.pendente.tipo !== "evento") return false;
    const op = EVENTOS[e.pendente.id].opcoes[indice];
    if (!op || (op[2] && !op[2](e))) return false;
    e.pendente = null; e.relato = [];
    op[1](e);
    return true;
  }

  /* ---------- O palácio ---------- */

  function invadirPalacio(e) {
    if (!podeAgir(e)) return false;
    e.relato = []; e.viceNoGolpe = e.vice;
    let c = chancePalacio(e).total;
    const traido = traidorSolto(e);
    if (traido) c = c / 3;
    if (acerta(e, c)) {
      conta(e, "Marshal Salgueiro was caught unprepared.", "bom");
      terminar(e, "vitoria");
      return true;
    }
    conta(e, traido ? "They knew you were coming." : "You reached the palace, but the attempt failed.", "ruim");
    const antigo = e.lider;
    livres(e).forEach((id) => {
      if (id === antigo || id === e.traidor) return;
      const r = sorteio(e) * 100;
      if (r < 28) { derrubar(e, id, "morto"); conta(e, `${p(id).nome} fell during the attempt.`, "ruim"); }
      else if (r < 48) { derrubar(e, id, "preso"); conta(e, `${p(id).nome} was captured.`, "ruim"); }
      else if (r < 75) derrubar(e, id, "ferido");
    });
    derrubar(e, antigo, "morto");
    e.armas = Math.floor(e.armas / 3); e.suborno = false;
    e.medo = lim(e.medo + 5);
    sucessao(e);
    passarNoite(e);
    return true;
  }

  const api = {
    DISTRITOS, ANEL, VIZINHOS, PESSOAS, ATRIBUTOS, GOLPES, EVENTOS, MAX_EQUIPE, CUSTO_SUBORNO, CUSTO_AGUA_POVO,
    novaPartida, chance, chancePalacio, chanceFuga, chanceLuta, custoArma, golpesEm, livres, aptos, presos, distancia,
    executarGolpe, seguir, mudar, esperar, comprarArma, darAgua, subornar, nomearVice, acusar,
    responderBatida, escolherRecruta, responderEvento, invadirPalacio
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Regras = api;
})(typeof window !== "undefined" ? window : globalThis);

