// The US client of CPA & Advisory: where it appears, and that its figures agree with each other.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OWN_CLIENTS, PRODUCTS, ROLES, WORKSPACES, navFor, navForClient, ownAllowed, ownClient } from "../lib/workspaces.js";
import { amountOf, ageing, attention, balanceRows, cashFlow, effect, findings, freshUs, kpis, pnl, position, reports } from "../lib/us/model.js";
const raw = readFileSync(new URL("../lib/us/alderbrook.json", import.meta.url), "utf8"), D = JSON.parse(raw);
const near = (a, b, m, t = 1) => assert.ok(Math.abs(a - b) < t, `${m}: ${a} vs ${b}`);
const L = findings(D, freshUs());

test("the client is listed in CPA & Advisory and nowhere else", () => {
  assert.deepEqual(Object.keys(PRODUCTS).filter((w) => PRODUCTS[w].cos.includes("alderbrook")), ["cpa"]);
  assert.deepEqual(WORKSPACES.cpa.cos, ["alderbrook"]);   // and it is the only one there
  const index = JSON.parse(readFileSync(new URL("../lib/companies/index.json", import.meta.url)));
  assert.ok(!index.some((c) => c.key === "alderbrook"), "the public page counts must not change");
  assert.equal(ownClient("vardhan"), null); assert.equal(ownClient("constructor"), null); assert.equal(ownClient(null), null);
  assert.deepEqual(Object.keys(OWN_CLIENTS), ["alderbrook"]);
});
test("the client adds its own menu items; the maker sees no checks or impact", () => {
  for (const r of WORKSPACES.cpa.roles) assert.ok(!navFor("cpa", r).some((n) => n.id.startsWith("c-")));
  assert.ok(!navForClient("alderbrook", "accountant").some((n) => n.group === "Checks" || n.id === "impact"));
  for (const r of WORKSPACES.cpa.roles) { const ids = navForClient("alderbrook", r).map((n) => n.id); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.includes("work")); }
  assert.equal(navForClient("alderbrook", "owner").filter((n) => n.group === "Checks").length, D.areas.length);
});
test("a maker cannot reach a page outside the menu by its link", () => {
  const m = navForClient("alderbrook", "accountant"), o = navForClient("alderbrook", "owner");
  for (const [v, s] of [["area", "ctl"], ["reports", "aje"], ["reports", "statements"], ["fa", "cash"], ["impact", ""], ["settings", "sources"]]) { assert.ok(!ownAllowed(m, "accountant", v, s), `${v}/${s}`); assert.ok(ownAllowed(o, "owner", v, s)); }
  for (const [v, s] of [["hub", ""], ["exec", ""], ["reports", "mis"]]) assert.ok(ownAllowed(m, "accountant", v, s));
});
test("control totals from QuickBooks", () => {
  const P = pnl(D), p = position(D);
  near(P.revenue, 8791961, "revenue"); near(P.net, 614686.67, "net income"); near(p.cash, 402129.6, "cash"); near(p.receivables, 1418191.64, "receivables"); near(p.payables, 465894.94, "payables"); near(p.stock, 544124, "inventory");
  near(P.net + D.aje.reduce((s, a) => s + a[3], 0), 548552.78, "adjusted net income");
  near(D.pl[0].m.reduce((s, _, i) => s + pnl(D, i).net, 0), P.net, "months add up to the year");
});
test("statements tie: balance sheet, cash flow, month ends, ageing, reconciliation, forecast", () => {
  const T = Object.fromEntries(balanceRows(D).filter((r) => r.tot).map((r) => [r.l, r]));
  near(T["Total assets"].a, T["Total liabilities and equity"].a, "closing balance sheet"); near(T["Total assets"].b, T["Total liabilities and equity"].b, "opening balance sheet");
  const c = cashFlow(D); near(c.opening + c.net, c.closing, "cash flow");
  const e = D.ends.at(-1), p = position(D); assert.equal(D.ends.length, D.pl[0].m.length + 1);
  for (const [a, b] of [[e.cash, p.cash], [e.rec, p.receivables], [e.pay, p.payables], [e.loc, p.loc]]) near(a, b, "month end");
  near(ageing(D).reduce((s, x) => s + x.amount, 0), p.receivables - 38000 + D.unapplied, "open invoices less unapplied credits agree with the ledger"); near(D.rec.find((r) => r[0] === "Difference")[1], 0, "bank reconciliation", 0.01);
  D.weeks.forEach((w, i) => near((i ? D.weeks[i - 1][4] : D.bs.find((r) => r.a === "Operating Checking").c) + w[2] - w[3], w[4], `week ${w[0]}`));
});
test("findings: counted once, approvals move the numbers, every check is described", () => {
  assert.equal(L.length, 74); assert.equal(new Set(L.map((f) => f.id)).size, 74);
  for (const f of L) { assert.ok(D.checks[f.uc] && D.order.includes(f.uc) && D.areas.some((a) => a[0] === f.area) && f.mail.s && f.mail.b, f.id); assert.ok(!f.plan || f.nc, f.id); }
  const z = effect(D, L, freshUs()), one = L.find((f) => f.uc === "UC1" && !f.nc), o = effect(D, L, { approved: { [one.id]: 1 } });
  near(z.atStake, amountOf(L), "start"); assert.equal(z.value, 0); near(z.atStake - o.atStake, one.amount, "stake falls"); assert.ok(o.dso < z.dso && o.cash >= z.cash);
  const all = effect(D, L, freshUs(), true); near(all.value, z.found, "all"); assert.ok(all.overdue >= -1, "no more is collected than is past due");
  near(effect(D, findings(D, { approved: {}, edits: { [one.id]: { amount: 10 } } }), freshUs()).found, z.found - one.amount + 10, "an edited amount");
});
test("cards, attention and reports build for every period and role", () => {
  for (const p of ["ytd", ...D.pl[0].m.keys()]) for (const c of kpis(D, p)) assert.ok(Number.isFinite(c.value) && Number.isFinite(c.prev), `${p} ${c.id}`);
  assert.ok(attention(D, L).length >= 5);
  const R = reports(D, L, freshUs()); for (const r of R) assert.ok(r[3].length > 3 && r[4], r[0]);
  for (const r of WORKSPACES.cpa.roles) assert.ok(R.some((x) => x[4].includes(ROLES[r].code)));
});
test("no contact details, and no wording from another system or country", () => {
  assert.doesNotMatch(raw, /@/); assert.doesNotMatch(raw, /\(\d{3}\) \d{3}-\d{4}/); assert.doesNotMatch(raw, /claude|anthropic|zoho|\btally|₹|\bTDS\b|\blakh|\bcrore/i); assert.doesNotMatch(raw, /\bGST/);
  for (const f of ["UsClient", "Books", "Actions", "parts"]) assert.doesNotMatch(readFileSync(new URL(`../components/cpa/${f}.js`, import.meta.url), "utf8").replace(/\/\/.*$/gm, ""), /Tally|₹|GST|en-IN|en-GB/);
});
