/* Joga milhares de partidas sozinho e mostra se o jogo está equilibrado. Uso: node testes/simulacao.js */
const R = require("../regras.js");

function resolver(e, sorte, esperto) {
  const t = e.pendente.tipo;
  if (t === "recruta") return R.escolherRecruta(e, e.pendente.ids[0]);
  if (t === "evento") return R.responderEvento(e, sorte() < 0.5 ? 0 : 1) || R.responderEvento(e, 1);
  if (esperto && e.armas >= 7) return R.responderBatida(e, "lutar");
  const suspeito = R.livres(e).filter((i) => i !== e.lider).sort((a, b) => e.grupo[b].notas.length - e.grupo[a].notas.length)[0];
  if (esperto && suspeito && e.grupo[suspeito].notas.length > 1) return R.responderBatida(e, "segurar", suspeito);
  return R.responderBatida(e, "fugir");
}
function aleatorio(e, sorte) {
  const d = R.ANEL[Math.floor(sorte() * 6)], g = R.golpesEm(e, d);
  const eq = R.aptos(e).sort(() => sorte() - 0.5).slice(0, 1 + Math.floor(sorte() * 3));
  if (sorte() < 0.04) return R.invadirPalacio(e);
  if (!g.length || !eq.length) return R.esperar(e);
  return R.executarGolpe(e, g[Math.floor(sorte() * g.length)], d, eq);
}
function esperto(alvo, terror) {
  return (e) => {
    const outros = R.livres(e).filter((i) => i !== e.lider);
    const notas = (i) => e.grupo[i].notas.filter((n) => !/Nada estranho/.test(n.texto)).length;
    const limpo = outros.slice().sort((a, b) => notas(a) - notas(b));
    if (limpo[0]) R.nomearVice(e, limpo[0]);
    const ruim = limpo[limpo.length - 1];
    if (ruim && e.grupo[ruim].notas.some((n) => /carro oficial/.test(n.texto)) && notas(ruim) >= 2) { R.acusar(e, ruim, "executar"); }
    while (e.agua >= 6) R.darAgua(e);
    if (e.dinheiro >= 5 && !e.suborno && R.chancePalacio(e).total > alvo - 22) R.subornar(e);
    while (e.dinheiro >= R.custoArma(e) && e.armas < 10) if (!R.comprarArma(e)) break;
    if (R.chancePalacio(e).total >= alvo) return R.invadirPalacio(e);
    if (e.pistas[e.esconderijo] >= 3 && R.distancia(e.cacador.onde, e.esconderijo) <= 1) {
      const d = R.ANEL.filter((x) => x !== e.esconderijo && x !== e.cacador.onde).sort((a, b) => e.pistas[a] - e.pistas[b])[0];
      return R.mudar(e, d);
    }
    if (ruim && R.livres(e).includes(ruim) && notas(ruim) >= 2) return R.seguir(e, ruim);
    const desejo = { carro: 1, agua: e.agua < 4 ? 2 : 0.7, arsenal: 1.2, sabotagem: 1.1, atentado: terror, planta: 1.6, recrutar: R.livres(e).length < 6 ? 1.1 : 0.2, resgate: 0.8 };
    let m = null, v = 0;
    for (const d of R.ANEL) for (const g of R.golpesEm(e, d)) {
      const at = R.GOLPES[g].atributo;
      const eq = R.aptos(e).filter((i) => i !== e.lider || R.aptos(e).length < 3).sort((a, b) => R.PESSOAS[b][at] - R.PESSOAS[a][at]).slice(0, g === "recrutar" ? 1 : 2);
      if (!eq.length) continue;
      const n = R.chance(e, g, d, eq).total * desejo[g] - (d === e.esconderijo ? 25 : 0);
      if (n > v) { v = n; m = [g, d, eq]; }
    }
    return m && v > 30 ? R.executarGolpe(e, ...m) : R.esperar(e);
  };
}
function rodar(nome, jogar, n, espertoFlag) {
  const r = { vitoria: 0, aniquilados: 0, traicao: 0, travou: 0 };
  let dias = 0, suc = 0, bat = 0;
  for (let i = 0; i < n; i++) {
    const e = R.novaPartida(i * 7919 + 13);
    let s = i + 1; const sorte = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    let k = 0;
    while (!e.fim && k++ < 600) { if (e.pendente) { if (e.pendente.tipo === "batida") bat++; resolver(e, sorte, espertoFlag); } else jogar(e, sorte); }
    r[e.fim ? e.fim.tipo : "travou"]++; dias += e.dia; if (e.lideres.length > 1) suc++;
  }
  const pc = (x) => (100 * x / n).toFixed(1) + "%";
  const saida = { vitoria: pc(r.vitoria), aniquilados: pc(r.aniquilados), traicao: pc(r.traicao), travou: r.travou, diasMedios: +(dias / n).toFixed(1), comSucessao: pc(suc), batidasPorPartida: +(bat / n).toFixed(2) };
  console.log(nome.padEnd(22), JSON.stringify(saida));
  return { ...r, n, suc };
}
module.exports = { rodar, aleatorio, esperto };
if (require.main === module) {
  rodar("Cliques ao acaso", aleatorio, 3000, false);
  rodar("Invade no dia 1", (e) => R.invadirPalacio(e), 3000, false);
  for (const a of [40, 55, 70, 80]) rodar("Cuidadoso, vai com " + a, esperto(a, 0.5), 3000, true);
  rodar("Terror, vai com 45", esperto(45, 1.4), 3000, true);
}
