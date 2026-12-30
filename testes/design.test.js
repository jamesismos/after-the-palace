const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const ler = (arquivo) => fs.readFileSync(path.join(raiz, arquivo), "utf8");

test("investigative noir board, legend and dossiers exist in both languages", () => {
  const pt = ler("index.html");
  const en = ler("en.html");
  for (const html of [pt, en]) {
    assert.match(html, /href="styles\.css"/);
    assert.match(html, /class="legenda"/);
    assert.match(html, /class="objetivo"/);
    assert.match(html, /data-stamp=/);
    assert.doesNotMatch(html, /https?:\/\/[^"']+\.(?:css|woff2?|ttf)/);
  }
  assert.match(pt, /Quadro de investigação/);
  assert.match(pt, /Dossiês do grupo/);
  assert.match(en, /Investigation board/);
  assert.match(en, /Group dossiers/);
  assert.match(pt, /começa em 1%/);
  assert.match(en, /starts at 1%/);
});

test("noir styling keeps focus, reduced motion and mobile flow", () => {
  const css = ler("styles.css");
  for (const trecho of [
    ".cidade", ".legenda", ".papel::before", "#grupo .ficha", ".selo-notas",
    ":focus-visible", "prefers-reduced-motion", "@media (max-width: 820px)",
    "fontes/barlow-latin-400-normal.woff2"
  ]) assert.ok(css.includes(trecho), trecho);
  assert.doesNotMatch(css, /url\(\s*['"]?https?:/);
});

test("both game screens render dossier cards and map state without rule changes", () => {
  for (const arquivo of ["game.js", "game.en.js"]) {
    const js = ler(arquivo);
    for (const trecho of ["ficha-foto", "selo-notas", "ficha-rotulo", "tem-pistas", "cacador-aqui", "esconderijo-aqui", "alfinete"])
      assert.ok(js.includes(trecho), `${arquivo}: ${trecho}`);
  }
});
