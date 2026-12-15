// Every on-screen text must have a German and an English version with the same placeholders,
// and the engine must still balance with the German and English templates.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../app.html", import.meta.url), "utf8");
const script = html.split("<script>")[1].split("</script>")[0];
const engineSrc = script.split("/* ================= state")[0];
const shim = fs.readFileSync(new URL("../public/claude-shim.js", import.meta.url), "utf8");
const de = JSON.parse(fs.readFileSync(new URL("../i18n/de.json", import.meta.url), "utf8"));
const en = JSON.parse(fs.readFileSync(new URL("../i18n/en.json", import.meta.url), "utf8"));
const FA = /[\u0600-\u06FF]/;

function literalKeys(src, fn) {
  const re = new RegExp("\\b" + fn + "\\(['\"]((?:\\\\.|[^'\"\\\\])*)['\"]", "g");
  const out = new Set(); let m;
  while ((m = re.exec(src))) { const k = m[1].replace(/\\(.)/g, (a, c) => (c === "n" ? "\n" : c)); if (FA.test(k)) out.add(k); }
  return out;
}
function load(lang) {
  const ctx = vm.createContext({ localStorage: { getItem: () => lang } });
  vm.runInContext(engineSrc + ";globalThis.api={t,makeProfile,runEngine,engineWarnings,fmtM,pct,monthName,COLS,SECTORS,COUNTRIES,UNIT_SUGGEST,LANG,I18N,BASE,clone,setCur:c=>{CUR=c}};", ctx);
  return ctx.api;
}
const ph = (s) => (s.match(/\{(\d+|cur)\}/g) || []).sort().join(",");

test("the dictionary in app.html matches i18n/*.json", () => {
  const { I18N } = load("fa");
  assert.equal(JSON.stringify(I18N.de), JSON.stringify(de), "run: npm run build");
  assert.equal(JSON.stringify(I18N.en), JSON.stringify(en), "run: npm run build");
});

test("every Persian text passed to t() or T() has German and English", () => {
  const keys = [...literalKeys(script, "t"), ...literalKeys(shim, "T")];
  const missing = keys.filter((k) => !(k in de) || !(k in en));
  assert.deepEqual(missing, []);
});

test("texts shown from data (pillars, sections, business types, countries) are translated", () => {
  const { COLS, SECTORS, COUNTRIES, UNIT_SUGGEST, BASE } = load("fa");
  const need = [];
  for (const c of COLS) { need.push(c.title, c.purpose); c.sections.forEach((s) => need.push(s.t)); }
  for (const s of SECTORS) { need.push(s.label, ...s.reqs); s.types.forEach(([n, u]) => need.push(n, u)); }
  BASE.fixedCosts.forEach((c) => need.push(c.name)); need.push(BASE.unitName);
  Object.values(COUNTRIES).forEach((c) => need.push(c.label)); need.push(...UNIT_SUGGEST);
  const missing = [...new Set(need.filter((k) => k && FA.test(k) && (!(k in de) || !(k in en))))];
  assert.deepEqual(missing, []);
});

test("translations keep placeholders, leading/trailing spaces and the progress ellipsis", () => {
  for (const [name, d] of [["de", de], ["en", en]]) for (const [k, v] of Object.entries(d)) {
    assert.equal(ph(v), ph(k), `${name}: placeholders differ for ${k}`);
    assert.equal(/^\s/.test(v), /^\s/.test(k), `${name}: leading space differs for ${k}`);
    assert.equal(/\s$/.test(v), /\s$/.test(k), `${name}: trailing space differs for ${k}`);
    if (/…$/.test(k)) assert.ok(/…$/.test(v), `${name}: progress text must end with … for ${k}`);
    assert.ok(!FA.test(v), `${name}: still Persian: ${v}`);
  }
});

test("t() fills placeholders, currency and hides #context", () => {
  const api = load("de"); api.setCur("EUR");
  assert.equal(api.t("ستون {0}: {1}", 1, "X"), "Säule 1: X");
  assert.equal(api.t("مبلغ ماهانه ({cur})"), "Monatsbetrag (€)");
  assert.equal(load("fa").t("ندارد#season"), "ندارد");
  assert.equal(api.t("ندارد#season"), "keine");
});

for (const lang of ["de", "en"]) {
  test(`${lang}: a new profile is in ${lang === "de" ? "euros" : "dollars"}, fully translated, and the engine balances`, () => {
    const api = load(lang);
    for (const s of api.SECTORS) for (const [n] of s.types) {
      const p = api.makeProfile(n);
      assert.equal(p.currency, lang === "de" ? "EUR" : "USD");
      assert.ok(!FA.test(p.bizType + p.unitName), `${n}: Persian left in ${p.bizType}/${p.unitName}`);
      for (const c of p.fixedCosts) assert.ok(!FA.test(c.name), `${n}: ${c.name}`);
      for (const r of s.reqs) assert.ok(!FA.test(api.t(r)), `${n}: requirement ${r}`);
    }
    const p = Object.assign(api.makeProfile("کافه"), { price: 3.8, varPerUnit: 0.9, currentUnits: 1500, targetUnits: 4000, capacity: 7500,
      staff: [{ role: "Barista", payType: "fixed", amount: 3600 }], initialInvest: 80000, startCash: 15000 });
    p.fixedCosts[0].amount = 1800; p.fixedCosts[1].amount = 300;
    api.setCur(p.currency);
    const E = api.runEngine(p);
    assert.ok(E.maxGap < 1 && E.sumCheck);
    assert.ok(E.bep < p.targetUnits && E.target.ebitda > 0);
    for (const w of api.engineWarnings(p, E)) assert.ok(!FA.test(w.text), `warning still Persian: ${w.text}`);
  });
}

test("number formats and months follow the language", () => {
  const d = load("de"), e = load("en");
  assert.equal(d.fmtM(3.8), "3,8");
  assert.equal(e.fmtM(2500000), "2.5 M");
  assert.equal(d.pct(0.25), "25 %");
  assert.equal(d.monthName(0), "April");   // Farvardin is about April
  assert.equal(e.monthName(9), "January"); // Dey is about January
});
