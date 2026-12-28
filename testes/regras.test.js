/* Uso: node --test testes/regras.test.js */
const test = require("node:test");
const assert = require("node:assert");
const R = require("../regras.js");
const { rodar, aleatorio, esperto } = require("./simulacao.js");

test("a invasão existe desde a primeira noite, com 1%", () => {
  assert.equal(R.chancePalacio(R.novaPartida(1)).total, 1);
});
test("a mesma semente dá a mesma partida", () => {
  const jogar = () => { const e = R.novaPartida(42); R.executarGolpe(e, "carro", "porto", ["ivo", "nina"]); return JSON.stringify(e); };
  assert.equal(jogar(), jogar());
});
test("quando a liderança morre, o vice assume", () => {
  let vistos = 0;
  for (let i = 0; i < 300; i++) {
    const e = R.novaPartida(i);
    if (e.traidor === "nina") continue;
    R.nomearVice(e, "nina"); R.invadirPalacio(e);
    if (!e.fim && ["livre", "ferido"].includes(e.grupo.nina.situacao) && e.lideres[1] === "nina") vistos++;
    if (!e.fim) assert.notEqual(e.lider, "mara");
  }
  assert.ok(vistos > 50);
});
test("vice traidor encerra a partida", () => {
  const e = R.novaPartida(3); e.traidor = "ivo"; R.nomearVice(e, "ivo"); R.invadirPalacio(e);
  assert.equal(e.fim.tipo, "traicao");
});
test("repetir um golpe diminui a chance", () => {
  const e = R.novaPartida(5), antes = R.chance(e, "carro", "porto", ["ivo"]).total;
  e.cacador.golpes.carro = [1];
  assert.ok(R.chance(e, "carro", "porto", ["ivo"]).total < antes);
});
test("recursos nunca ficam negativos e a partida sempre anda", () => {
  for (let i = 0; i < 500; i++) {
    const e = R.novaPartida(i); let s = i + 1; const sorte = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 300 && !e.fim; k++) {
      if (e.pendente && e.pendente.tipo === "batida") R.responderBatida(e, "fugir");
      else if (e.pendente && e.pendente.tipo === "recruta") R.escolherRecruta(e, e.pendente.ids[0]);
      else if (e.pendente) assert.ok(R.responderEvento(e, 0) || R.responderEvento(e, 1));
      else aleatorio(e, sorte);
      for (const c of ["dinheiro", "agua", "armas", "povo", "medo"]) assert.ok(e[c] >= 0 && Number.isInteger(e[c]), `${c}=${e[c]}`);
      if (!e.fim) assert.ok(R.livres(e).includes(e.lider), "liderança precisa estar viva e solta");
    }
  }
});
test("jogar com cuidado vale muito mais que clicar ao acaso", () => {
  const bom = rodar("cuidadoso", esperto(45, 0.5), 1500, true), ruim = rodar("acaso", aleatorio, 1500, false);
  assert.ok(bom.vitoria / bom.n > 0.25 && bom.vitoria / bom.n < 0.6);
  assert.ok(ruim.vitoria / ruim.n < 0.1);
});
