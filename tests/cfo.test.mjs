// The Financial overview and Business impact pages read the same books, to the same date, as the financial statements.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
// Next resolves extensionless and JSON imports by itself; give plain node the same.
registerHooks({
  resolve: (s, c, n) => (/^\.\/[\w/]+$/.test(s) ? n(`${s}.js`, c) : n(s, c)),
  load: (u, c, n) => (u.endsWith(".json") ? { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(u), "utf8")}` } : n(u, c)),
});
const E = await import("../lib/engine.js"), C = await import("../lib/cfo.js"), { finModel } = await import("../lib/fin.js");
const read = (f) => JSON.parse(readFileSync(new URL(`../lib/${f}`, import.meta.url)));
const APP = { vardhan: "seed.json", kaveri: "companies/kaveri.json", aanya: "companies/aanya.json", aravali: "companies/aravali.json" };
const near = (a, b, m, t = 1) => assert.ok(Math.abs(a - b) <= t, `${m}: ${a} vs ${b}`);
const load = (k) => { const d = read(APP[k]), books = read(`companies/books/${k}.json`); E.selectCompany(d); const st = E.freshState(); return { d, books, st, now: E.compute(st), list: E.findingsOf(st) }; };

for (const k of Object.keys(APP)) {
  test(`${k}: financial overview agrees with the statements`, () => {
    const { d, books, st, now, list } = load(k), F = C.FIN(k, st, now, now, books), K = F.K, M = finModel(d);
    assert.equal(F.asOn, d.asOf); assert.equal(F.LG.checks.to, d.asOf);
    near(K.revenue.value, d.position.revenue, "revenue"); near(K.cash.value, d.position.cash_bank, "cash", 5); near(K.receivables.value, d.position.receivables, "receivables", 5);
    const Q = F.LG.pl, part = (c) => F.LG.expenses.filter((x) => x.class === c).reduce((t, x) => t + x.amount, 0);
    near(Q.revenue - Q.direct_costs, Q.gross_profit_before_stock, "gross profit adds up");
    near(part("opex"), Q.operating_expenses, "operating expense ledgers"); near(part("depreciation"), Q.depreciation, "depreciation ledgers"); near(part("interest"), Q.interest, "interest ledgers");
    if (books.fin) {
      near(K.ebitda.value, M.pl.ebitda, "EBITDA"); near(K.gross_profit.value, M.pl.grossProfit ?? d.cfo.pl.gross_profit, "gross profit"); near(K.pbt.value, d.cfo.pl.net_profit, "profit");
      const y = books.fin.by_period.YTD; near(K.dso.value, y.kpi.dso, "DSO", 0.1); near(K.ccc.value, y.kpi.ccc, "cash cycle", 0.2); near(K.wc.value, y.position_end.nwc, "working capital");
      near(F.LG.monthly.reduce((t, m) => t + m.revenue, 0), Q.revenue, "months add up");
    }
    const B = C.BIZ(st, list); assert.equal(B.tot.n, list.length); assert.ok(C.signals(F, B).length > 0);
    for (const x of Object.values(K)) assert.ok(!x.avail || Number.isFinite(x.value), x.key);
  });
}
test("profit steps add up as they are shown", () => {
  for (const k of ["vardhan", "kaveri", "aanya"]) {
    const { books, st, now } = load(k), Q = C.FIN(k, st, now, now, books).LG.pl;
    near(Q.revenue - Q.purchases - Q.direct_expenses - Q.stock_change, Q.gross_profit_before_stock, `${k} gross profit`);
    near(Q.gross_profit_before_stock - Q.operating_expenses, Q.ebitda, `${k} EBITDA`);
    near(Q.ebitda - Q.depreciation - Q.interest + Q.other_income, Q.pbt_before_stock, `${k} profit`);
  }
});
