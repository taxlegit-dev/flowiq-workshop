// Products, roles and the ledger-level data added for them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROLES, WORKSPACES, allowed, canApprove, itemFor, landingFor, navFor } from "../lib/workspaces.js";
const read = (f) => JSON.parse(readFileSync(new URL(`../lib/${f}`, import.meta.url)));
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1, `${m}: ${a} vs ${b}`);
const APP = { vardhan: "seed.json", kaveri: "companies/kaveri.json", aanya: "companies/aanya.json", aravali: "companies/aravali.json" };

for (const [k, f] of Object.entries(APP)) {
  const app = read(f), raw = readFileSync(new URL(`../lib/companies/books/${k}.json`, import.meta.url), "utf8"), b = JSON.parse(raw);
  test(`${k}: books are for the same date and the same findings`, () => {
    assert.equal(b.asOf, app.asOf);
    const n = {}; app.findings.forEach((x) => { n[x.uc] = (n[x.uc] || 0) + 1; });
    for (const u of Object.keys(n)) assert.ok(b.checks[u] && b.checks[u].status !== "disabled", `${u} has findings but is not marked as run`);
  });
  test(`${k}: no contact details or tool names`, () => {
    assert.doesNotMatch(raw, /@/); assert.doesNotMatch(raw, /(?<!\d)[6-9]\d{9}(?!\d)/); assert.doesNotMatch(raw, /claude|cowork/i);
  });
  if (b.fin) {
    const y = b.fin.by_period.YTD;
    test(`${k}: revenue, profit and balances agree with the dashboard`, () => {
      near(y.pl.revenue, app.cfo.pl.revenue, "revenue"); near(y.pl.net_profit, app.cfo.pl.net_profit, "net profit");
      near(y.pl.gross_profit, app.cfo.pl.gross_profit, "gross profit"); near(y.kpi.cash_bank, app.position.cash_bank ?? app.inputs.cash, "cash"); near(y.kpi.receivables, app.position.receivables ?? app.inputs.receivables, "receivables");
    });
    test(`${k}: balance sheet balances at every period end`, () => { for (const [p, v] of Object.entries(b.fin.by_period)) near(v.position_end.total_assets, v.position_end.total_liabilities, p); });
  }
}
test("every product and role has a menu and lands on a page that is ready", () => {
  for (const [w, W] of Object.entries(WORKSPACES)) for (const r of W.roles) {
    const l = landingFor(w, r); assert.ok(l && !l.soon, `${w}/${r}`);
    for (const n of navFor(w, r)) assert.ok(n.soon || n.go || n.area, n.id);
    const ids = navFor(w, r).map((n) => n.id); assert.equal(new Set(ids).size, ids.length);
  }
});
test("only owners and finance managers approve", () => { assert.deepEqual(Object.keys(ROLES).filter(canApprove), ["owner", "reviewer"]); });
test("an accountant cannot open statements or settings", () => {
  const nav = navFor("vcfo", "accountant");
  assert.equal(allowed(nav, "accountant", "reports", "statements"), false);
  assert.equal(allowed(nav, "accountant", "settings", "config"), false);
  assert.equal(allowed(nav, "accountant", "reports", "mis"), true);
  assert.equal(itemFor(nav, "hub", "", null).id, "work");
});
