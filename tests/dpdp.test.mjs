// FlowIQ Privacy (DPDP): its place among the products, its data and every flow a user can run.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRODUCTS, WORKSPACES, isStandalone, validPick } from "../lib/workspaces.js";
import * as D from "../lib/dpdp/model.js";
const raw = readFileSync(new URL("../lib/dpdp/companies.json", import.meta.url), "utf8"), list = JSON.parse(raw);
const by = (k) => list.find((o) => o.key === k);
// run an action and every reply that follows it
const play = (s, o, a) => { let r = D.apply(s, o, a); while (r.then) r = D.apply(r.s, o, r.then[0]); return r.s; };

test("DPDP is a product without roles; the other products keep theirs", () => {
  assert.ok(isStandalone("dpdp")); assert.ok(!PRODUCTS.dpdp.roles);
  assert.ok(validPick({ ws: "dpdp", role: null })); assert.ok(validPick({ ws: "vcfo", role: "owner" })); assert.ok(!validPick({ ws: "vcfo", role: null })); assert.ok(!validPick({ ws: "toString" }));
  assert.deepEqual(Object.keys(WORKSPACES), ["vcfo", "bi", "aoa", "cpa", "audit"]);
  assert.deepEqual(PRODUCTS.dpdp.cos, list.map((o) => o.key));
});
test("no contact details or tool names; every person is a person or a firm", () => {
  assert.doesNotMatch(raw, /@/); assert.doesNotMatch(raw, /(?<!\d)[6-9]\d{9}(?!\d)/); assert.doesNotMatch(raw, /claude|cowork/i);
  for (const o of list) for (const p of o.people) assert.doesNotMatch(p.n, /^\d+ flats|fund|budget|tariff|input credit|unsold|various/i, `${o.key}: ${p.n}`);
  for (const o of list) for (const r of o.dsr) assert.ok(o.people.some((p) => p.n === r.who), `${o.key}: ${r.who}`);
});
for (const o of list) {
  test(`${o.key}: the whole programme runs from first answer to last evidence`, () => {
    let s = D.fresh(o); const keep = JSON.stringify(s);
    assert.equal(D.summary(s).pct, 0);
    assert.equal(play(s, o, { t: "send" }).ppl[0].notice, "Not sent", "nothing goes out before WhatsApp is connected");
    assert.equal(play(s, o, { t: "sign", id: s.env[0].id }).env[0].st, "Draft", "nothing is signed before Zoho Sign is connected");
    s = play(s, o, { t: "connectWa" }); s = play(s, o, { t: "connectZs" }); s = play(s, o, { t: "send" });
    assert.equal(D.summary(s).read, o.people.length);
    const a = s.ppl.findIndex((p) => p.offers === "Agreed"); s = play(s, o, { t: "stop", i: a }); assert.equal(s.ppl[a].offers, "Withdrawn");
    for (const r of o.dsr) for (const k of ["verify", "draft", "close"]) s = play(s, o, { t: "right", id: r.id, k });
    s.env.map((v) => v.id).forEach((id) => { s = play(s, o, { t: "sign", id }); });
    s = play(s, o, { t: "policy" }); assert.equal(s.polSigned, true);
    s = play(s, o, { t: "drill" }); assert.ok(!play(s, o, { t: "closeDrill" }).breach.closed, "a drill closes only when every step is done");
    D.drillSteps(o).forEach(([k]) => { s = play(s, o, { t: "step", k, on: true }); }); s = play(s, o, { t: "closeDrill" }); assert.ok(s.breach.closed);
    for (const c of D.controls(s)) if (c.id !== "PRV-08") assert.ok(!play(s, o, { t: "test", id: c.id }).run[c.id], "a control is tested only once it is in place");
    for (const t of D.tasks(s)) s = play(s, o, { t: "task", id: t.id, on: true });
    for (const c of D.controls(s)) s = play(s, o, { t: "test", id: c.id });
    const n = D.summary(s);
    assert.deepEqual([n.pct, n.placed, n.open, n.unsigned, n.toConnect, n.unsent], [100, n.controls, 0, 0, 0, 0]);
    assert.ok(D.controls(s).every((c) => D.ctlStatus(s, c) === "Tested"));
    assert.ok(s.ev.every((e) => /^PRV-\d\d$/.test(e.ctl) && e.h.length === 8)); assert.ok(D.usable(JSON.parse(JSON.stringify(s)), o));
    assert.equal(JSON.stringify(D.fresh(o)).length, keep.length);
  });
}
test("answers change the controls; a page closed mid-way settles; a late drill does not pass", () => {
  const o = by("kaveri"); let s = D.fresh(o);
  assert.ok(D.controls(s).some((c) => c.id === "PRV-12")); s = D.apply(s, o, { t: "answer", k: "cctv" }).s; assert.ok(!D.controls(s).some((c) => c.id === "PRV-12"));
  assert.ok(!D.docTabs(o, s).some(([k]) => k === "cctv"));
  s = play(play(s, o, { t: "connectWa" }), o, { t: "connectZs" });
  s = D.apply(D.apply(s, o, { t: "send" }).s, o, { t: "sign", id: s.env[0].id }).s; s = D.settle(s, o);
  assert.equal(D.summary(s).read, o.people.length); assert.equal(s.env[0].st, "Completed");
  s = play(s, o, { t: "drill" }); D.drillSteps(o).forEach(([k]) => { s = play(s, o, { t: "step", k, on: true }); }); s.breach.start -= 73 * 36e5;
  s = play(s, o, { t: "closeDrill" }); assert.ok(!s.run["PRV-08"]);
  assert.equal(D.usable({ ...s, ppl: [] }, o), false);
  const r = D.fresh(o, new Date("2026-12-16T12:00:00")).dsr[1]; assert.equal(D.dueIn(r, new Date("2026-12-16T12:00:00")), 15);
});
test("every menu page has a screen", () => {
  const src = readFileSync(new URL("../components/dpdp/pages.js", import.meta.url), "utf8"), map = src.slice(src.indexOf("export const PAGES"));
  for (const n of D.NAV) assert.match(map, new RegExp(`\\b${n.id}:`));
});
