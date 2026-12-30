const test = require("node:test");
const assert = require("node:assert/strict");
const pt = require("../regras.js"), en = require("../regras.en.js");
function estado(e) { return JSON.parse(JSON.stringify(e,(k,v)=>k==="texto"?"<localized>":v)); }
test("same game mechanics in English and Portuguese across 500 seeded sessions", () => {
  for (let i=0;i<500;i++) {
    const a=pt.novaPartida(i),b=en.novaPartida(i);
    let s=i+1; const rng=()=>((s=(s*16807)%2147483647)/2147483647);
    assert.deepEqual(estado(a),estado(b));
    for(let k=0;k<300&&!a.fim;k++){
      let method,args;
      if(a.pendente?.tipo==="batida"){method="responderBatida";args=["fugir"];}
      else if(a.pendente?.tipo==="recruta"){method="escolherRecruta";args=[a.pendente.ids[0]];}
      else if(a.pendente){method="responderEvento";args=[0];if(!pt[method](a,...args)){args=[1];assert.ok(pt[method](a,...args));}assert.ok(en[method](b,...args));assert.deepEqual(estado(a),estado(b));continue;}
      else if(rng()<.04){method="invadirPalacio";args=[];}
      else {const d=pt.ANEL[Math.floor(rng()*6)],g=pt.golpesEm(a,d),eq=pt.aptos(a).slice(0,1+Math.floor(rng()*3));if(g.length&&eq.length){method="executarGolpe";args=[g[Math.floor(rng()*g.length)],d,eq];}else{method="esperar";args=[];}}
      assert.equal(pt[method](a,...args),en[method](b,...args));assert.equal(pt.chancePalacio(a).total,en.chancePalacio(b).total);
      assert.deepEqual(estado(a),estado(b));
    }
  }
});
test("English starts with English narrative and odds",()=>{const e=en.novaPartida(1);assert.match(e.relato[0].texto,/Marshal Salgueiro/);assert.equal(en.chancePalacio(e).total,1);assert.equal(en.DISTRITOS.palacio.nome,"Palace");});
