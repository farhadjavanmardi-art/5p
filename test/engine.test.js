// Tests for the financial engine and the business catalog inside app.html (the part above "state").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../app.html", import.meta.url), "utf8");
const script = html.split("<script>")[1].split("</script>")[0];
const engineSrc = script.split("/* ================= state")[0];
const ctx = vm.createContext({});
vm.runInContext(engineSrc + ";globalThis.api={runEngine,engineWarnings,detScores,makeProfile,findType,SECTORS,BASE,clone,COLS,EXAMPLE_BIZ};", ctx);
const { runEngine, engineWarnings, detScores, makeProfile, findType, SECTORS, BASE, clone, COLS, EXAMPLE_BIZ } = ctx.api;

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
  const E = runEngine(makeProfile(""));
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

test("the business catalog is complete and consistent", () => {
  const all = SECTORS.flatMap((s) => s.types.map(([n, u]) => ({ s, n, u })));
  assert.ok(SECTORS.length >= 12 && all.length >= 90, `${SECTORS.length} sectors, ${all.length} types`);
  assert.equal(new Set(all.map((x) => x.n)).size, all.length, "duplicate type names");
  for (const { s, n, u } of all) {
    assert.ok(u, `${n} has no unit`);
    assert.ok(s.reqs.length >= 3, `${s.id} needs common requirements`);
    const p = makeProfile(n);
    assert.equal(p.sector, s.id); assert.equal(p.unitName, u); assert.equal(p.bizType, n);
    assert.equal(p.price, 0, "no example numbers"); assert.equal(p.targetUnits, 0);
  }
  assert.equal(findType("کسب‌وکاری که در فهرست نیست"), null);
  assert.equal(makeProfile("تعمیر دوچرخه", "home").sector, "home");
});

test("every text section has a professional example about the imaginary business only", () => {
  for (const c of COLS) for (const s of c.sections) {
    if (s.k === "engine") continue;
    assert.ok(s.eg && s.eg.length > 80, `pillar ${c.id} section ${s.no} has no example`);
  }
  for (const s of SECTORS) for (const [n] of s.types) assert.ok(!n.includes(EXAMPLE_BIZ));
});

test("public/index.html is built from the current app.html", () => {
  const built = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  assert.ok(built.includes(html), "run: npm run build");
});
