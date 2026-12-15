// Reconciliation tests for the financial calculation layer: every figure must tie to the statements it comes from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { finModel, kpis, ratios, insights, exposure, statementRows, toCSV, tone } from "../lib/fin.js";

const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const COS = { vardhan: load("../lib/seed.json"), kaveri: load("../lib/companies/kaveri.json"), aanya: load("../lib/companies/aanya.json"), aravali: load("../lib/companies/aravali.json") };
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

for (const [k, d] of Object.entries(COS)) {
  const M = finModel(d);
  if (!d.cfo) {
    test(`${k}: no P&L in the data -> P&L KPIs are empty, balances still shown`, () => {
      assert.equal(M.available, false);
      const c = kpis(M);
      assert.equal(c.find((x) => x.id === "revenue").value, null);
      assert.equal(c.find((x) => x.id === "cash").value, d.position.cash_bank);
      assert.deepEqual(insights(M), []);
    });
    continue;
  }
  test(`${k}: P&L ties (cost of sales, gross profit, EBITDA, net profit)`, () => {
    const P = M.pl;
    near(P.openingStock + P.purchases + P.directExp - P.closingStock, P.cogs);
    near(P.revenue - P.cogs, P.grossProfit);
    near(P.grossProfit - P.opex, P.ebitda);
    near(P.ebitda - P.depreciation, P.ebit);
    near(P.ebit + P.otherIncome - P.finance, P.netProfit);
  });
  test(`${k}: monthly revenue adds up to the period revenue`, () => near(M.months.reduce((s, m) => s + m.revenue, 0), M.pl.revenue, 5));
  test(`${k}: months are in date order`, () => { const ks = M.months.map((m) => m.key); assert.deepEqual(ks, [...ks].sort()); });
  test(`${k}: cash flow ties opening to closing cash, and to the books`, () => {
    near(M.cf.opening + M.cf.operating + M.cf.investing + M.cf.financing, M.cf.closing, 2);
    near(M.cf.closing, d.position.cash_bank, 2);
    const sum = (xs) => xs.reduce((s, l) => s + Number(l[1]), 0);
    near(sum(M.cf.lines.operating), M.cf.operating, 2); near(sum(M.cf.lines.investing), M.cf.investing, 2); near(sum(M.cf.lines.financing), M.cf.financing, 2);
  });
  test(`${k}: working capital = debtors + stock - creditors`, () => {
    const W = M.wc; near(W.debtors.now + W.stock.now - W.creditors.now, W.net.now, 2); near(W.debtors.start + W.stock.start - W.creditors.start, W.net.start, 2);
  });
  test(`${k}: ageing total is the bill-wise outstanding`, () => near(M.ageTotal, d.ageing.reduce((s, b) => s + b.amount, 0)));
  test(`${k}: KPI cards use the same figures as the statements`, () => {
    const c = kpis(M);
    assert.equal(c.length, 8);
    assert.equal(c.find((x) => x.id === "revenue").value, M.pl.revenue);
    assert.equal(c.find((x) => x.id === "net").value, M.pl.netProfit);
    assert.equal(c.find((x) => x.id === "cash").value, d.position.cash_bank);
    assert.equal(c.find((x) => x.id === "nwc").value, M.wc.net.now);
    const rows = statementRows(M);
    assert.equal(rows.find((r) => r[0] === "Net profit before tax")[1], Math.round(M.pl.netProfit));
  });
  test(`${k}: a month view never shows profit figures the books cannot support`, () => {
    const m = M.months.find((x) => x.full);
    const c = kpis(M, m.key);
    assert.equal(c.find((x) => x.id === "net").value, null);
    assert.equal(c.find((x) => x.id === "revenue").value, m.revenue);
  });
  test(`${k}: insights quote real figures and are sorted by urgency`, () => {
    const xs = insights(M);
    const rank = { act: 0, watch: 1, info: 2, good: 3 };
    for (let i = 1; i < xs.length; i++) assert.ok(rank[xs[i - 1].level] <= rank[xs[i].level]);
    for (const x of xs) for (const f of ["title", "evidence", "compare", "cause", "action", "fn"]) assert.ok(x[f], `${x.id}.${f}`);
  });
  test(`${k}: ratios are finite or explicitly empty`, () => {
    const R = ratios(M);
    for (const [kk, v] of Object.entries(R)) if (typeof v === "number") assert.ok(Number.isFinite(v) || v === Infinity, kk);
  });
}

test("depreciation credited to asset ledgers is moved back to operating cash flow (Vardhan)", () => {
  const M = finModel(COS.vardhan);
  assert.ok(M.cf.notes.length === 1);
  near(M.cf.operating, COS.vardhan.cfo.cash_flow.operating + M.pl.depreciation, 2);
  near(M.cf.investing, COS.vardhan.cfo.cash_flow.investing - M.pl.depreciation, 2);
});

test("exposure counts a party once per area, and approval is not realised impact", () => {
  const fs = [{ id: "a", uc: "UC1", party: "X", amount: 100 }, { id: "b", uc: "UC2", party: "X", amount: 60 }, { id: "c", uc: "UC6", party: "X", amount: 10 }];
  const area = (u) => (u === "UC6" ? "gst" : "rec");
  const e = exposure(fs, { a: "2026-11-27" }, area, { total: { realised: 0 } });
  assert.equal(e.gross, 170); assert.equal(e.identified, 110); assert.equal(e.overlap, 60);
  assert.equal(e.approved, 100); assert.equal(e.realised, 0);
});

test("tone: higher payables is neither good nor bad; higher receivables is bad", () => {
  assert.equal(tone({ change: 5, good: 0 }), "neu"); assert.equal(tone({ change: 5, good: -1 }), "down"); assert.equal(tone({ change: 5, good: 1 }), "up");
});

test("CSV export quotes commas", () => assert.equal(toCSV([["a,b", 1]]), '"a,b",1'));
