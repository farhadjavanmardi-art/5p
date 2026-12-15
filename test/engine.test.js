// Tests for the financial engine and the pillar definitions inside app.html (the part above "state").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../app.html", import.meta.url), "utf8");
const script = html.split("<script>")[1].split("</script>")[0];
const engineSrc = script.split("/* ================= state")[0];
const ctx = vm.createContext({});
vm.runInContext(engineSrc + ";globalThis.api={runEngine,engineWarnings,detScores,makeProfile,BASE,clone,COLS};", ctx);
const { runEngine, engineWarnings, detScores, makeProfile, BASE, clone, COLS } = ctx.api;

// Fixed test businesses (toman), entered the way an owner would fill the form.
const FIX = {
  cafe: { bizType: "کافه", unitName: "فنجان", unitsPerCustomer: 1.5, price: 95000, currentUnits: 1500, targetUnits: 4000, rampMonths: 10, capacity: 7500, season: "low", peak: "autumn", varPerUnit: 38000, feePct: 1,
    staff: [{ role: "باریستا", payType: "fixed", amount: 30000000 }, { role: "مدیر", payType: "fixed", amount: 20000000 }],
    fixedCosts: [{ name: "اجاره", amount: 45000000, mkt: false }, { name: "انرژی", amount: 6000000, mkt: false }, { name: "بازاریابی", amount: 8000000, mkt: true }],
    repeatPct: 60, initialInvest: 1500000000, startCash: 200000000, reqs: [{ name: "پروانه کسب", status: "no", critical: true }] },
  school: { bizType: "آموزشگاه زبان", unitName: "ثبت‌نام", price: 2500000, currentUnits: 40, targetUnits: 120, rampMonths: 12, capacity: 150, season: "high", peak: "autumn", varPerUnit: 200000, feePct: 1,
    staff: [{ role: "مدرس‌ها", payType: "pct", amount: 40 }, { role: "مدیر آموزشی", payType: "fixed", amount: 18000000 }],
    fixedCosts: [{ name: "اجاره", amount: 35000000, mkt: false }, { name: "بازاریابی", amount: 10000000, mkt: true }],
    initialInvest: 600000000, startCash: 100000000, loanAmount: 200000000, loanRate: 23, loanMonths: 36 },
  salon: { bizType: "آرایشگاه زنانه", unitName: "نوبت", price: 800000, currentUnits: 150, targetUnits: 400, capacity: 600, varPerUnit: 150000, feePct: 1,
    staff: [{ role: "آرایشگرها", payType: "pct", amount: 40 }], fixedCosts: [{ name: "اجاره", amount: 25000000, mkt: false }],
    initialInvest: 600000000, startCash: 100000000, reqs: [{ name: "کارت بهداشت", status: "no", critical: true }, { name: "پروانه کسب", status: "wip", critical: true }] },
};
const fixture = (k) => Object.assign(clone(BASE), clone(FIX[k]));

test("page script parses", () => {
  assert.doesNotThrow(() => new Function(script));
});

for (const key of Object.keys(FIX)) {
  test(`${key}: balance sheet balances and months sum to years`, () => {
    const E = runEngine(fixture(key));
    assert.equal(E.rows.length, 36);
    assert.ok(E.maxGap < 1, `balance gap ${E.maxGap}`);
    assert.ok(E.sumCheck);
  });
}

test("an empty new profile does not break the engine", () => {
  const E = runEngine(makeProfile());
  assert.ok(E.maxGap < 1 && E.sumCheck);
});

test("break-even = fixed costs / contribution per unit", () => {
  const p = clone(BASE);
  Object.assign(p, { price: 100000, varPerUnit: 40000, feePct: 10, currentUnits: 10, targetUnits: 20,
    staff: [{ role: "x", payType: "fixed", amount: 1000000 }], fixedCosts: [{ name: "rent", amount: 3000000, mkt: false }] });
  const E = runEngine(p);
  // contribution = 100000*(1-0.10) - 40000 = 50000; fixed = 4,000,000
  assert.equal(E.cpu, 50000);
  assert.equal(E.fixedMonthly, 4000000);
  assert.equal(E.bep, 80);
});

test("other revenue streams add to price, cost and contribution per unit", () => {
  const p = Object.assign(fixture("cafe"), { feePct: 0, staff: [], streams: [{ name: "کیک", price: 100000, varPerUnit: 40000, ratio: 0.5 }, { name: "خالی", price: 0, ratio: 1 }] });
  const base = runEngine(Object.assign(fixture("cafe"), { feePct: 0, staff: [] }));
  const E = runEngine(p);
  assert.equal(E.cpu, base.cpu + 0.5 * (100000 - 40000));
  assert.equal(E.revStreams.length, 2);
  assert.ok(Math.abs(E.revStreams.reduce((a, r) => a + r.share, 0) - 1) < 1e-9);
  assert.ok(Math.abs(E.years[0].rev * E.revStreams[1].share - E.rows.slice(0, 12).reduce((a, r) => a + r.units, 0) * 50000) < 1);
  assert.ok(E.maxGap < 1);
});

test("itemized capital replaces the single investment and is depreciated per item", () => {
  const p = Object.assign(fixture("school"), { capex: [{ name: "تجهیزات", amount: 360000000, life: 3 }, { name: "راه‌اندازی", amount: 60000000, life: 0 }] });
  const E = runEngine(p);
  assert.equal(E.capital.invest, 420000000);
  assert.equal(E.rows[0].dep, 10000000 + 60000000);
  assert.equal(E.rows[1].dep, 10000000);
  assert.ok(Math.abs(E.rows[35].fixedAssets) < 1);
  assert.ok(E.maxGap < 1, `balance gap ${E.maxGap}`);
  assert.equal(E.capital.need, 420000000 + 100000000 + 200000000);
  assert.equal(E.capital.equity + E.capital.loan, E.capital.need);
});

test("an investment paid from cash and loan reduces opening cash, not owner equity", () => {
  const p = Object.assign(fixture("school"), { fundInvest: "cash", startCash: 150000000, loanAmount: 500000000 });
  const E = runEngine(p);
  assert.equal(E.capital.openCash, 150000000 + 500000000 - 600000000);
  assert.equal(E.capital.equity, 150000000);
  assert.equal(E.capital.need, E.capital.equity + E.capital.loan);
  assert.ok(E.maxGap < 1, `balance gap ${E.maxGap}`);
});

test("without capital items the old single investment still works", () => {
  const E = runEngine(fixture("salon"));
  assert.equal(E.capital.invest, 600000000);
  assert.equal(E.rows[0].dep, 600000000 / 60);
  assert.equal(E.capital.items.length, 1);
  assert.equal(E.capital.items[0].amount, 600000000);
});

test("numbers in Persian or Arabic digits are read", () => {
  const E1 = runEngine(Object.assign(fixture("cafe"), { price: "۹۵۰۰۰", capacity: "٧٥٠٠" }));
  const E2 = runEngine(fixture("cafe"));
  assert.equal(E1.cpu, E2.cpu);
  assert.equal(E1.rows[20].units, E2.rows[20].units);
});

test("units never exceed capacity", () => {
  const p = fixture("school");
  p.targetUnits = 1000;
  const E = runEngine(p);
  assert.ok(E.rows.every((r) => r.units <= p.capacity + 1e-9));
  assert.ok(engineWarnings(p, E).some((w) => w.text.includes("ظرفیت")));
});

test("no payback is reported without an investment", () => {
  const p = clone(BASE);
  Object.assign(p, { price: 100000, currentUnits: 10, targetUnits: 10, initialInvest: 0 });
  assert.equal(runEngine(p).payback, null);
});

test("negative cash raises a critical warning and a zero cash score", () => {
  const p = fixture("cafe");
  p.startCash = 0; p.currentUnits = 100; p.targetUnits = 200;
  const E = runEngine(p);
  assert.ok(E.minCash.cash < 0);
  assert.ok(engineWarnings(p, E).some((w) => w.sev === "critical" && w.text.includes("نقدینگی")));
  assert.equal(detScores(p, E).parts.cash, 0);
});

test("a missing mandatory permit is a blocker", () => {
  const p = fixture("salon");
  const D = detScores(p, runEngine(p));
  assert.deepEqual([...D.blockers], ["کارت بهداشت"]);
  p.reqs.forEach((r) => (r.status = "yes"));
  assert.equal(detScores(p, runEngine(p)).blockers.length, 0);
});

test("there are no business types and no example businesses in the app", () => {
  for (const name of ["SECTORS", "findType", "typeSelect", "EXAMPLE_BIZ", "EXAMPLES_PRO", "leakFlags", "نانوایی آفتاب"]) assert.ok(!script.includes(name), `${name} is still in the page`);
  for (const c of COLS) for (const s of c.sections) assert.equal(s.eg, undefined, `pillar ${c.id} section ${s.no} has an example`);
  const p = makeProfile();
  assert.equal(p.bizType, ""); assert.equal(p.price, 0); assert.equal(p.targetUnits, 0); assert.deepEqual([...p.reqs], []);
});

test("every pillar has a professional method and every text section has its must-haves", () => {
  for (const c of COLS) {
    assert.ok(c.method && c.method.length > 300, `pillar ${c.id} has no method`);
    for (const s of c.sections) if (s.k !== "engine") assert.ok(s.ex && s.must && s.must.length >= 1, `pillar ${c.id} section ${s.no}`);
  }
});

test("every intake field reaches the prompt", () => {
  const fn = script.slice(script.indexOf("function profileForPrompt"), script.indexOf("function engineForPrompt"));
  const skip = new Set(["currency", "country", "pillars", "unitsPerCustomer", "price", "currentUnits", "targetUnits", "rampMonths", "capacity", "season", "peak", "varPerUnit", "feePct", "repeatPct",
    "initialInvest", "startCash", "loanAmount", "loanRate", "loanMonths", "inflation", "taxPct", "ownerDrawPct", "startMonth", "startYear"]);
  for (const k of Object.keys(BASE)) if (!skip.has(k)) assert.ok(fn.includes(`p.${k}`) || fn.includes(`o('${k}')`), `${k} is not sent to Claude`);
  for (const k of ["country", "season", "peak"]) assert.ok(fn.includes(`p.${k}`), k);
});

test("the diagnosis feeds every pillar, review and plan prompt and runs first", () => {
  const ctxFn = script.slice(script.indexOf("function context()"), script.indexOf("/* Optional remote config"));
  assert.ok(ctxFn.includes("diagForPrompt()"));
  for (const f of ["function genPrompt", "function reviewPrompt", "function planPrompt", "function diagPrompt"]) {
    const i = script.indexOf(f); assert.ok(i > 0, f);
    assert.ok(script.slice(i, i + 3000).includes("context()"), `${f} has no context`);
  }
  assert.ok(script.includes("runJob(withDiag(["), "jobs must run the diagnosis first");
  assert.ok(/pillar_focus/.test(script.slice(script.indexOf("function genPrompt"), script.indexOf("function colText"))));
});

test("public/index.html is built from the current app.html", () => {
  const built = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  assert.ok(built.includes(html), "run: npm run build");
});
