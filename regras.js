/* Regras de After the Palace. Sem DOM: tudo aqui roda também no Node, para testes e simulação. */
(function (raiz) {
  "use strict";

  const DISTRITOS = {
    palacio: { nome: "Palácio", esconde: false },
    morro: { nome: "Morro", esconde: true, abrigo: "uma laje no Morro" },
    centro: { nome: "Centro", esconde: true, abrigo: "um escritório falido no Centro" },
    mercado: { nome: "Mercado", esconde: true, abrigo: "o depósito de um açougue no Mercado" },
    porto: { nome: "Porto", esconde: true, abrigo: "um contêiner no Porto" },
    usina: { nome: "Usina", esconde: true, abrigo: "a casa de bombas da Usina" },
    estacao: { nome: "Estação", esconde: true, abrigo: "o cinema fechado da Estação" }
  };
  const ANEL = ["morro", "centro", "mercado", "porto", "usina", "estacao"];
  const VIZINHOS = { palacio: ANEL.slice() };
  ANEL.forEach((d, i) => { VIZINHOS[d] = [ANEL[(i + 5) % 6], ANEL[(i + 1) % 6], "palacio"]; });

  const PESSOAS = {
    mara: { nome: "Mara", g: "a", oficio: "Ex-professora", forca: 1, sombra: 2, labia: 4, comando: "O povo a escuta: ganha mais apoio." },
    ivo: { nome: "Ivo", g: "o", oficio: "Ex-soldado", forca: 4, sombra: 1, labia: 1, comando: "Comanda bem no tiro: +8 em golpes armados." },
    nina: { nome: "Nina", g: "a", oficio: "Arrombadora", forca: 1, sombra: 4, labia: 2, comando: "Não deixa rastro: menos pistas por golpe." },
    caio: { nome: "Caio", g: "o", oficio: "Radialista", forca: 1, sombra: 2, labia: 3, comando: "Rádio pirata: +1 de apoio por noite." },
    dante: { nome: "Dante", g: "o", oficio: "Assaltante de banco", forca: 4, sombra: 2, labia: 2, comando: "Só pensa em dinheiro: rouba mais." },
    irene: { nome: "Irene", g: "a", oficio: "Engenheira da Usina", forca: 2, sombra: 3, labia: 1, comando: "Conhece a rede elétrica: +10 em sabotagem." },
    tomas: { nome: "Tomás", g: "o", oficio: "Ex-guarda do palácio", forca: 3, sombra: 2, labia: 2, comando: "Conhece os corredores: +5 no palácio." },
    lia: { nome: "Lia", g: "a", oficio: "Médica", forca: 1, sombra: 2, labia: 3, comando: "Feridos voltam em uma noite." },
    rato: { nome: "Rato", g: "o", oficio: "Contrabandista", forca: 2, sombra: 4, labia: 2, comando: "Armas pela metade do preço." },
    olga: { nome: "Olga", g: "a", oficio: "Guerrilheira aposentada", forca: 3, sombra: 3, labia: 2, comando: "Já fugiu de coisa pior: +15 em fugas." }
  };

  const ATRIBUTOS = { forca: "Força", sombra: "Sombra", labia: "Lábia" };

  const GOLPES = {
    carro: { nome: "Assaltar carro-forte", resumo: "Rende dinheiro.", onde: ["centro", "mercado", "porto"], base: 42, atributo: "forca", armado: true, pistas: 3 },
    agua: { nome: "Roubar caminhão-pipa", resumo: "Rende água para o grupo e para o povo.", onde: ["usina", "porto", "morro"], base: 52, atributo: "sombra", pistas: 2 },
    arsenal: { nome: "Invadir o arsenal", resumo: "Rende armas.", onde: ["porto", "usina"], base: 36, atributo: "forca", armado: true, pistas: 3 },
    sabotagem: { nome: "Derrubar a energia", resumo: "Assusta o presidente. Apagão ajuda a invadir o palácio por duas noites.", onde: ["usina", "estacao"], base: 44, atributo: "sombra", pistas: 2 },
    atentado: { nome: "Cometer um atentado", resumo: "Apavora o presidente. O povo pode nunca perdoar.", onde: ["centro", "estacao", "mercado"], base: 46, atributo: "forca", armado: true, pistas: 4 },
    planta: { nome: "Roubar a planta do palácio", resumo: "Ajuda muito na invasão. Só precisa uma vez.", onde: ["centro"], base: 38, atributo: "sombra", pistas: 2 },
    recrutar: { nome: "Recrutar alguém", resumo: "Mais gente. Talvez a pessoa errada.", onde: ["morro", "mercado", "estacao"], base: 60, atributo: "labia", pistas: 1 },
    resgate: { nome: "Resgatar da cadeia", resumo: "Tira um dos seus de lá.", onde: ["centro"], base: 38, atributo: "forca", armado: true, pistas: 4 }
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
    conta(e, "O marechal Salgueiro tomou o palácio há um ano. Vocês são quatro, num cinema fechado, com dois maços de dinheiro e cinco galões de água.");
    conta(e, "Ele já soltou o Perdigueiro atrás de vocês. E alguém pode estar trabalhando para ele.", "ruim");
    return e;
  }

  /* ---------- Chances ---------- */

  function repeticoes(e, golpe) {
    return (e.cacador.golpes[golpe] || []).filter((d) => e.dia - d <= 5).length;
  }

  function chance(e, golpe, distrito, equipe) {
    const g = GOLPES[golpe];
    const fatores = [["Dificuldade do golpe", g.base]];
    if (equipe.length) {
      const melhor = equipe.reduce((a, b) => (p(b)[g.atributo] > p(a)[g.atributo] ? b : a));
      fatores.push([`${ATRIBUTOS[g.atributo]} de ${p(melhor).nome}`, p(melhor)[g.atributo] * 7]);
      if (equipe.length > 1) fatores.push(["Mais gente junto", (equipe.length - 1) * 6]);
      const abalados = equipe.filter((id) => e.grupo[id].lealdade < 35).length;
      if (abalados) fatores.push(["Gente abalada no grupo", abalados * -6]);
    }
    if (g.armado && e.armas) fatores.push(["Armas", Math.min(e.armas, 6) * 2]);
    if (g.armado && e.lider === "ivo") fatores.push(["Ivo no comando", 8]);
    if (golpe === "sabotagem" && e.lider === "irene") fatores.push(["Irene no comando", 10]);
    if (e.dica && e.dica.golpe === golpe) fatores.push(["Dica recebida", 15]);
    const vezes = repeticoes(e, golpe);
    if (vezes) fatores.push(["Ele já espera esse golpe", vezes * -11]);
    if (e.cacador.onde === distrito && !e.cacador.ferido) fatores.push(["O Perdigueiro está aqui", -25]);
    if (e.dia >= 20) fatores.push(["Toque de recolher", -6]);
    return { total: lim(fatores.reduce((s, f) => s + f[1], 0), 3, 95), fatores };
  }

  function chancePalacio(e) {
    const fatores = [["Pura sorte", 1]];
    const somar = (nome, v) => { if (Math.round(v)) fatores.push([nome, Math.round(v)]); };
    somar("Armas", Math.min(e.armas, 10) * 3);
    somar("Medo do presidente", e.medo * 0.32);
    somar("Povo na rua", Math.max(0, e.povo - 30) * 0.28);
    somar("Mais gente", Math.max(0, aptos(e).length - 4) * 3);
    if (e.planta) somar("Planta do palácio", 12);
    if (e.suborno) somar("Guarda comprado", 10);
    if (e.apagao) somar("Cidade no escuro", 9);
    if (e.lider === "tomas") somar("Tomás no comando", 5);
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
      conta(e, como === "morto" ? `${p(id).nome} morreu no comando.` : `${p(id).nome} foi pres${p(id).g} no comando.`, "ruim");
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
        conta(e, `Ninguém tinha sido escolhido para assumir. Houve briga, e ${p(sai).nome} foi embora no meio da noite.`, "ruim");
      }
    }
    if (novo === e.traidor) { e.lider = novo; e.revelados.push(novo); return terminar(e, "traicao"); }
    e.lider = novo;
    e.lideres.push(novo);
    if (e.vice === novo) e.vice = null;
    livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 6); });
    conta(e, `${p(novo).nome} assume o comando. ${p(novo).comando}`, "vira");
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
    "Saiu para comprar cigarro e demorou uma hora.",
    "Desligou o telefone quando alguém entrou.",
    "Perguntou duas vezes onde seria o próximo golpe.",
    "Apareceu com um relógio novo.",
    "Contou a história da infância. Desta vez, a cidade era outra.",
    "Não dormiu no esconderijo. Disse que dormiu."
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
      conta(e, `Uma patrulha foi vista perguntando pela rua certa. Só ${p(par[0]).nome} e ${p(par[1]).nome} saíram ontem.`, "suspeita");
      par.forEach((id) => nota(e, id, "Tinha saído na noite em que a patrulha apareceu na rua."));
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
      conta(e, `O carro-forte parou no sinal. Quando abriu, ele era de vocês. Mais ${v} de dinheiro.`, "bom");
    } else if (golpe === "agua") {
      const v = entre(e, 4, 6);
      e.agua += v;
      conta(e, `O motorista entregou a chave sem discutir. A família dele também passa sede. Mais ${v} de água.`, "bom");
    } else if (golpe === "arsenal") {
      const v = entre(e, 2, 3);
      e.armas += v;
      conta(e, `Três caixas pela porta dos fundos, uma delas vazia. Mais ${v} armas.`, "bom");
    } else if (golpe === "sabotagem") {
      e.medo = lim(e.medo + 11); e.apagao = 3; mexerPovo(e, -1);
      conta(e, `${onde} apagou, depois a cidade inteira. No palácio, só o gerador e os gritos dele.`, "bom");
    } else if (golpe === "atentado") {
      e.medo = lim(e.medo + 21);
      if (acerta(e, 40)) {
        mexerPovo(e, -15);
        livres(e).forEach((id) => { if (id !== e.traidor) e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 7); });
        conta(e, "O presidente cancelou os discursos e dorme no porão. Mas havia gente comum na rua. O jornal publicou os nomes.", "ruim");
      } else {
        mexerPovo(e, -5);
        conta(e, `A explosão em ${onde} não matou ninguém. O presidente dormiu no porão, e a cidade ficou sem dormir junto.`, "bom");
      }
    } else if (golpe === "planta") {
      e.planta = true;
      conta(e, "A planta estava no arquivo da prefeitura, na gaveta errada. Agora vocês sabem onde ele dorme.", "bom");
    } else if (golpe === "recrutar") {
      e.pendente = { tipo: "recruta", ids: e.fila.slice(0, 2) };
      conta(e, "Duas pessoas toparam conversar. Só dá para levar uma.", "bom");
    } else if (golpe === "resgate") {
      const id = presos(e)[0];
      e.grupo[id].situacao = "ferido"; e.grupo[id].volta = 2;
      livres(e).forEach((x) => { e.grupo[x].lealdade = lim(e.grupo[x].lealdade + 10); });
      conta(e, `${p(id).nome} saiu pela porta da frente, carregad${p(id).g}. Todo mundo viu que vocês voltam para buscar os seus.`, "bom");
    }
  }

  function fracasso(e, golpe, distrito, equipe, sabotado) {
    const caca = e.cacador.onde === distrito && !e.cacador.ferido;
    conta(e, caca
      ? "O Perdigueiro já estava lá, encostado no muro, esperando."
      : `Deu errado: ${GOLPES[golpe].nome.toLowerCase()} em ${DISTRITOS[distrito].nome}. A sirene veio antes da hora.`, "ruim");
    let alguem = false;
    const mole = golpe === "recrutar" ? 0.35 : 1;
    equipe.forEach((id) => {
      if (id === e.traidor) return;
      const r = sorteio(e) * 100 / ((caca ? 1.8 : 1) * mole);
      const x = p(id);
      if (r < 7) { derrubar(e, id, "morto"); conta(e, `${x.nome} não voltou. Encontraram o casaco.`, "ruim"); alguem = true; }
      else if (r < 18) { derrubar(e, id, "preso"); if (id !== e.lider) conta(e, `${x.nome} foi levad${x.g} para a cadeia do Centro.`, "ruim"); alguem = true; }
      else if (r < 48) { derrubar(e, id, "ferido"); conta(e, `${x.nome} voltou ferid${x.g}.`, "ruim"); alguem = true; }
      e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 5);
    });
    if (!alguem) conta(e, "Voltaram de mãos vazias, mas voltaram.");
    if (sabotado && acerta(e, 60)) {
      nota(e, e.traidor, "Estava no golpe que deu errado e saiu sem um arranhão.");
      conta(e, `${p(e.traidor).nome} saiu sem um arranhão.`, "suspeita");
    }
  }

  function seguir(e, alvo) {
    if (!podeAgir(e) || alvo === e.lider || !livres(e).includes(alvo)) return false;
    e.relato = [];
    const culpado = alvo === e.traidor;
    const certo = acerta(e, 80);
    if (culpado === certo) {
      nota(e, alvo, "Visto entrando num carro oficial, sem placa.");
      conta(e, `Vocês seguiram ${p(alvo).nome} a noite toda. Às três, entrou num carro sem placa. Pode ser o que parece.`, "suspeita");
    } else {
      nota(e, alvo, "Seguid" + p(alvo).g + " a noite toda. Nada estranho.");
      conta(e, `Vocês seguiram ${p(alvo).nome} a noite toda. Visitou a mãe e voltou. Pode ser só isso.`);
    }
    passarNoite(e);
    return true;
  }

  function mudar(e, distrito) {
    if (!podeAgir(e) || !DISTRITOS[distrito] || !DISTRITOS[distrito].esconde || distrito === e.esconderijo) return false;
    e.relato = [];
    e.esconderijo = distrito; e.noitesNoAbrigo = 0;
    conta(e, `Mudança feita antes do sol nascer. Agora vocês dormem em: ${DISTRITOS[distrito].abrigo}.`);
    passarNoite(e);
    return true;
  }

  function esperar(e) {
    if (!podeAgir(e)) return false;
    e.relato = [];
    conta(e, "Luzes apagadas, ninguém sai. O rastro de vocês esfria um pouco.");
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
        conta(e, `No forro do casaco de ${x.nome} havia um rádio da polícia. Você tinha razão.`, "bom");
      } else {
        livres(e).forEach((o) => { e.grupo[o].lealdade = lim(e.grupo[o].lealdade - 26); });
        mexerPovo(e, -6);
        conta(e, `${x.nome} não tinha nada nos bolsos além de uma foto da família. O grupo inteiro viu. Você matou uma pessoa inocente.`, "ruim");
      }
    } else {
      e.grupo[id].situacao = "fora";
      e.pistas[e.esconderijo] += culpado ? 5 : 1;
      if (culpado) e.traidor = null;
      livres(e).forEach((o) => { e.grupo[o].lealdade = lim(e.grupo[o].lealdade - 8); });
      conta(e, `${x.nome} foi embora sem olhar para trás. Sabe onde vocês dormem. Você nunca vai ter certeza.`, "suspeita");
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
    if (c.ferido > 0) { c.ferido -= 1; if (!c.ferido) conta(e, "O Perdigueiro saiu do hospital. Agora é pessoal.", "ruim"); return; }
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
      conta(e, "Acabou a água. Ninguém reclama em voz alta, e isso é pior.", "ruim");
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
    if (e.dia === 20) conta(e, "Toque de recolher. Todo golpe ficou mais difícil, e o Perdigueiro ganhou mais homens.", "ruim");
    const h = e.cacador;
    if (h.onde === e.esconderijo && !h.ferido) {
      if (acerta(e, Math.min(88, 8 + e.pistas[e.esconderijo] * 13))) {
        const antes = e.pendente;
        e.pendente = { tipo: "batida" };
        if (antes && antes.tipo === "recruta") conta(e, "A conversa com os recrutas acabou ali.");
        conta(e, "Três batidas na porta. Não é ninguém que vocês conhecem.", "ruim");
      } else conta(e, "O Perdigueiro passou na rua de vocês. Parou. Seguiu andando.", "ruim");
    }
    ANEL.forEach((d) => { e.pistas[d] = Math.max(0, e.pistas[d] - (e.povo >= 60 ? 2 : 1)); });
    if (!e.pendente && e.dia > 2 && acerta(e, 30)) sortearEvento(e);
  }

  function voltas(e) {
    membros(e).forEach((id) => {
      const m = e.grupo[id];
      if (m.situacao === "ferido" && --m.volta <= 0) { m.situacao = "livre"; conta(e, `${p(id).nome} está de pé de novo.`); }
      else if (m.situacao === "preso") {
        m.volta -= 1;
        if (m.volta === 1 && acerta(e, 40)) {
          e.pistas[e.esconderijo] += 2;
          conta(e, `Dizem que ${p(id).nome} falou na cadeia.`, "suspeita");
        }
        if (acerta(e, 4)) {
          m.situacao = "livre"; nota(e, id, "Fugiu da cadeia sem ajuda. Ninguém foge daquela cadeia.");
          conta(e, `${p(id).nome} apareceu na porta. Diz que fugiu da cadeia.`, "suspeita");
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
      conta(e, `${p(id).nome} foi embora${leva ? " e levou parte do dinheiro" : ""}. Deixou um bilhete em branco.`, "ruim");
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
      if (limpo) conta(e, "Telhado, varal, telhado. Todo mundo saiu. Metade das coisas ficou.");
      else {
        const vitima = acerta(e, 40) ? e.lider : um(e, livres(e));
        if (vitima === e.traidor) conta(e, `${p(vitima).nome} ficou para trás e, por algum motivo, não foi pres${p(vitima).g}.`, "suspeita");
        else {
          conta(e, "O telhado não aguentou.", "ruim");
          const morre = acerta(e, 55);
          derrubar(e, vitima, morre ? "morto" : "preso");
          if (vitima !== e.lider) conta(e, `${p(vitima).nome} ${morre ? "morreu" : "foi pres" + p(vitima).g} na fuga.`, "ruim");
        }
      }
    } else if (escolha === "segurar") {
      if (quem === e.traidor) {
        e.revelados.push(quem); e.grupo[quem].situacao = "fora"; e.traidor = null;
        if (e.vice === quem) e.vice = null;
        conta(e, `${p(quem).nome} abriu a porta. O Perdigueiro cumprimentou pelo nome. Agora vocês sabem quem era.`, "vira");
      } else {
        derrubar(e, quem, acerta(e, 70) ? "morto" : "preso");
        conta(e, `${p(quem).nome} segurou a porta por quatro minutos. Foi o bastante para os outros.`, "ruim");
      }
      livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 9); });
    } else {
      if (acerta(e, chanceLuta(e))) {
        e.armas -= 1; e.cacador.ferido = 4; e.cacador.onde = "palacio"; e.medo = lim(e.medo + 10);
        conta(e, "Ele entrou primeiro e caiu primeiro. Saiu carregado pelos próprios homens. Vocês têm algumas noites.", "bom");
      } else {
        e.armas = Math.max(0, e.armas - 2);
        conta(e, "Durou menos de um minuto.", "ruim");
        derrubar(e, e.lider, "morto");
      }
    }
    sucessao(e);
    if (e.fim) return true;
    const opcoes = ANEL.filter((d) => d !== e.esconderijo && d !== e.cacador.onde).sort((a, b) => e.pistas[a] - e.pistas[b]);
    e.pistas[e.esconderijo] = 0;
    e.esconderijo = um(e, opcoes.slice(0, 3)); e.noitesNoAbrigo = 0;
    conta(e, `Novo esconderijo: ${DISTRITOS[e.esconderijo].abrigo}.`);
    return true;
  }

  function escolherRecruta(e, id) {
    if (!e.pendente || e.pendente.tipo !== "recruta") return false;
    if (id && !e.pendente.ids.includes(id)) return false;
    e.pendente.ids.forEach((x) => { e.fila = e.fila.filter((f) => f !== x); if (x !== id) e.fila.push(x); });
    e.pendente = null; e.relato = [];
    if (!id) { conta(e, "Você não gostou de nenhum dos dois. Eles ainda estão por aí."); return true; }
    e.grupo[id] = novoMembro(); e.grupo[id].lealdade = 60;
    /* Sem traidor vivo, o regime tenta plantar outro. */
    if (!e.traidor && acerta(e, 18)) e.traidor = id;
    conta(e, `${p(id).nome} entrou para o grupo. ${p(id).oficio}. É o que diz, pelo menos.`, "bom");
    return true;
  }

  /* ---------- Acontecimentos ---------- */

  const EVENTOS = {
    menino: {
      titulo: "O bilhete do menino", texto: "Um menino entrega um papel: um carro-forte vai rodar sem escolta. Ele quer água em troca.",
      opcoes: [
        ["Dar 1 de água e aceitar a dica", (e) => { if (e.agua) e.agua -= 1; e.dica = { golpe: "carro" }; conta(e, "O próximo carro-forte vai ser mais fácil."); }],
        ["Mandar o menino embora", (e) => { mexerPovo(e, -3); conta(e, "Ele saiu correndo. A rua inteira viu."); }]
      ]
    },
    hospital: {
      titulo: "O hospital sem água", texto: "O hospital do Morro parou. Pedem três galões. Vocês também têm sede.",
      opcoes: [
        ["Entregar 3 de água", (e) => { e.agua -= 3; mexerPovo(e, 14); conta(e, "Ninguém perguntou de onde veio. Todo mundo soube.", "bom"); }, (e) => e.agua >= 3],
        ["Dizer que não tem", (e) => { mexerPovo(e, -6); conta(e, "Um médico olhou para os galões atrás de você e não disse nada.", "ruim"); }]
      ]
    },
    recompensa: {
      titulo: "Um milhão pela sua cabeça", texto: "O rosto de quem lidera está em todos os postes. O grupo leu o valor em voz alta e ficou quieto.",
      opcoes: [
        ["Dividir 2 de dinheiro com o grupo", (e) => { e.dinheiro -= 2; livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade + 12); }); conta(e, "Riram do cartaz. Era o que você queria.", "bom"); }, (e) => e.dinheiro >= 2],
        ["Mudar de assunto", (e) => { livres(e).forEach((id) => { if (id !== e.lider) e.grupo[id].lealdade = lim(e.grupo[id].lealdade - 7); }); conta(e, "Ninguém riu.", "ruim"); }]
      ]
    },
    discurso: {
      titulo: "Ele está na televisão", texto: "O marechal chama vocês de ratos, ao vivo. A transmissão passa por uma antena que dá para invadir.",
      opcoes: [
        ["Entrar no ar e responder", (e) => { mexerPovo(e, 9); e.medo = lim(e.medo + 5); e.pistas[e.esconderijo] += 3; conta(e, "Quarenta segundos no ar. A cidade ouviu. Quem rastreia sinal também.", "bom"); }],
        ["Desligar a TV", (e) => { conta(e, "Ele falou por duas horas."); }]
      ]
    },
    desertor: {
      titulo: "O soldado na chuva", texto: "Um soldado largou o quartel e oferece duas armas. Pede só para não perguntarem o nome dele.",
      opcoes: [
        ["Aceitar as armas", (e) => { e.armas += 2; if (acerta(e, 35)) { e.pistas[e.esconderijo] += 4; conta(e, "Mais 2 armas. Uma delas tinha um rastreador na coronha.", "suspeita"); } else conta(e, "Mais 2 armas. Ele sumiu na chuva.", "bom"); }],
        ["Recusar", (e) => { conta(e, "Ele foi embora. Talvez fosse só um soldado."); }]
      ]
    },
    falso: {
      titulo: "Pista falsa", texto: "Um taxista topa espalhar que vocês dormem em outro bairro. Quer 2 de dinheiro.",
      opcoes: [
        ["Pagar", (e) => { e.dinheiro -= 2; const d = um(e, ANEL.filter((x) => distancia(x, e.esconderijo) === 2)); e.pistas[d] += 5; conta(e, `Agora todo mundo jura que vocês estão em: ${DISTRITOS[d].nome}.`, "bom"); }, (e) => e.dinheiro >= 2],
        ["Não confiar nele", (e) => { conta(e, "Ele deu de ombros e ligou o taxímetro."); }]
      ]
    },
    saque: {
      titulo: "Saque no Mercado", texto: "A fome virou quebra-quebra. Dá para encher os bolsos no meio da confusão, ou segurar a multidão.",
      opcoes: [
        ["Aproveitar", (e) => { e.dinheiro += 3; mexerPovo(e, -8); conta(e, "Mais 3 de dinheiro. Uma senhora reconheceu vocês.", "ruim"); }],
        ["Segurar a multidão", (e) => { mexerPovo(e, 8); e.pistas.mercado += 2; conta(e, "Ninguém morreu. Amanhã vão contar que foram vocês.", "bom"); }]
      ]
    },
    proposta: {
      titulo: "A proposta do presidente", texto: "Um envelope com dinheiro e uma frase: entregue um dos seus e eu esqueço os outros.",
      opcoes: [
        ["Ficar com o dinheiro e não responder", (e) => { e.dinheiro += 4; e.pistas[e.esconderijo] += 3; conta(e, "Mais 4 de dinheiro. O envelope chegou aqui, então ele sabe quase tudo.", "suspeita"); }],
        ["Queimar na frente do grupo", (e) => { livres(e).forEach((id) => { e.grupo[id].lealdade = lim(e.grupo[id].lealdade + 9); }); conta(e, "Queimou bonito. Alguém olhou para o dinheiro por tempo demais, mas você não viu quem.", "bom"); }]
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
      conta(e, "O marechal Salgueiro estava sentado na cama, de pijama, com a arma na gaveta errada.", "bom");
      terminar(e, "vitoria");
      return true;
    }
    conta(e, traido ? "Eles sabiam a hora, a porta e os nomes." : "Vocês passaram do portão. Não passaram do pátio.", "ruim");
    const antigo = e.lider;
    livres(e).forEach((id) => {
      if (id === antigo || id === e.traidor) return;
      const r = sorteio(e) * 100;
      if (r < 28) { derrubar(e, id, "morto"); conta(e, `${p(id).nome} ficou no pátio.`, "ruim"); }
      else if (r < 48) { derrubar(e, id, "preso"); conta(e, `${p(id).nome} foi pres${p(id).g}.`, "ruim"); }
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
