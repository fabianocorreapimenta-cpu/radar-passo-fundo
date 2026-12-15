import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const context = { window: {} };
const source = readFileSync(new URL("../../localidades.js", import.meta.url), "utf8");
vm.runInNewContext(source, context);

const catalog = context.window.RADAR_LOCALIDADES;
assert.ok(catalog, "RADAR_LOCALIDADES deve existir");
assert.equal(catalog.items.length, 30, "o catálogo atual deve conter 30 pedidos");

const identified = catalog.items.filter(item => item.neighborhood && item.neighborhood.trim());
const unassigned = catalog.items.filter(item => !item.neighborhood || !item.neighborhood.trim());
const neighborhoods = new Set(identified.map(item => item.neighborhood));

assert.equal(identified.length, 28, "28 pedidos devem ter bairro estruturado");
assert.equal(unassigned.length, 2, "dois pedidos devem permanecer sem bairro estruturado");
assert.equal(neighborhoods.size, 18, "o catálogo deve conter 18 bairros identificados");

function selected(name) {
  return catalog.items.filter(item => item.neighborhood === name);
}
function countBy(rows, field) {
  const counts = new Map();
  for (const row of rows) {
    const value = String(row[field] || "").trim();
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
}

const veraCruz = selected("Vera Cruz");
assert.equal(veraCruz.length, 5, "Vera Cruz deve selecionar cinco pedidos");
assert.equal(countBy(veraCruz, "author")[0][0], "Edgar Gomes");
assert.equal(countBy(veraCruz, "author")[0][1], 2);

const cidadeNova = selected("Cidade Nova");
assert.equal(cidadeNova.length, 2, "Cidade Nova deve selecionar dois pedidos");
assert.equal(countBy(cidadeNova, "author")[0][0], "Diego Milani");
assert.equal(countBy(cidadeNova, "author")[0][1], 2);

const repeatedVeraCruz = (catalog.repeatGroups || []).filter(group =>
  (group.items || []).some(item => item.location === "Vera Cruz")
);
const repeatedCidadeNova = (catalog.repeatGroups || []).filter(group =>
  (group.items || []).some(item => item.location === "Cidade Nova")
);
assert.equal(repeatedVeraCruz.length, 1, "Vera Cruz deve exibir um grupo de pedidos semelhantes");
assert.equal(repeatedCidadeNova.length, 1, "Cidade Nova deve exibir um grupo de pedidos semelhantes");
assert.equal(repeatedVeraCruz[0].count, 2);
assert.equal(repeatedCidadeNova[0].count, 2);

const indexHtml = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
assert.equal((indexHtml.match(/class="repeat-section"/g) || []).length, 1);
assert.ok(indexHtml.indexOf('class="repeat-section"') > indexHtml.indexOf('class="radar-insights"'));
assert.ok(indexHtml.indexOf('id="repeat-results"') < indexHtml.indexOf('id="insights-scope"'));

const insightsJs = readFileSync(new URL("../../radar-insights.js", import.meta.url), "utf8");
assert.ok(insightsJs.includes('addEventListener("change", render)'),
  "painel deve ouvir a mudança de bairro");
const localityUi = readFileSync(new URL("../../localidades-ui.js", import.meta.url), "utf8");
assert.ok(localityUi.includes('neighborhoodFilter.dispatchEvent(new Event("change"'),
  "atalhos e botão limpar devem propagar a mudança de bairro");

console.log("Painel territorial: verificações aprovadas.");
console.log("- 30 pedidos catalogados; 28 com bairro; dois sem bairro.");
console.log("- 18 bairros identificados.");
console.log("- Vera Cruz: cinco pedidos; autoria líder Edgar Gomes.");
console.log("- Cidade Nova: dois pedidos; autoria líder Diego Milani.");
console.log("- Um grupo de pedidos semelhantes em cada um desses dois bairros.");
console.log("- Seleção dos chips ligada ao painel e ao bloco de pedidos semelhantes.");
