// FlowIQ Privacy findings (lib/dpdp/findings.js): each P1 use case on the four sample companies, its label,
// its evidence, and what a person's decision or a fix does to it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as D from "../lib/dpdp/model.js";
import * as Fd from "../lib/dpdp/findings.js";
const list = JSON.parse(readFileSync(new URL("../lib/dpdp/companies.json", import.meta.url), "utf8")), by = (k) => list.find((o) => o.key === k);
const play = (s, o, a) => { let r = D.apply(s, o, { by: "Tester", ...a }); while (r.then) r = D.apply(r.s, o, r.then[0]); return r.s; };
const ids = (s, o) => Fd.findings(s, o).map((f) => f.id);
const one = (s, o, id) => Fd.findings(s, o).find((f) => f.id === id);

test("every finding has a known use case, a label, evidence, steps and an owner", () => {
  for (const o of list) for (const f of Fd.findings(D.fresh(o), o)) {
    assert.ok(Fd.UCS[f.uc], f.id); assert.ok(Fd.LABELS.includes(f.label), f.id); assert.ok(f.title && f.issue && f.own && f.due, f.id);
    assert.ok(f.ev && f.ev.rows.length && f.ev.rows.every((r) => r.length === f.ev.head.length), `${f.id} evidence`); assert.ok(f.steps.length, f.id);
    assert.doesNotMatch(JSON.stringify(f.ev), /\b[A-Z]{5}\d{4}[A-Z]\b|(?<!\d)[6-9]\d{9}(?!\d)|@/, `${f.id}: no personal values in evidence`);
  }
});
test("D01: parties with a company PAN or GSTIN in Tally are not counted as people once marked", () => {
  const o = by("vardhan"); let s = D.fresh(o); const f = one(s, o, "D01-firm-pan");
  assert.equal(f.label, "Verified"); assert.equal(f.n, 32); const before = D.reach(s).length;
  f.act.run.forEach((a) => { s = play(s, o, a); });
  assert.ok(!ids(s, o).includes("D01-firm-pan")); assert.equal(D.reach(s).length, before - 32);
  assert.ok(!one(by("aravali") && D.fresh(by("aravali")), by("aravali"), "D01-firm-pan"), "no Tally PANs for the society sample");
});
test("D06: notices sent close the gap; D09: requests inside 30 days are shown with their due date", () => {
  const o = by("kaveri"); let s = D.fresh(o); assert.equal(one(s, o, "D06-none").n, D.reach(s).length);
  const r = s.dsr.find((x) => D.dueIn(x) <= 30); assert.ok(one(s, o, `D09-${r.id}`)); assert.equal(one(s, o, `D09-${r.id}`).due, D.dueOn(r));
  s = play(s, o, { t: "rqVerify", id: r.id, how: "self", note: "called" }); s = play(s, o, { t: "rqDraft", id: r.id, outcome: "Done", items: [], reply: "Done" }); s = play(s, o, { t: "rqClose", id: r.id }); assert.ok(!ids(s, o).includes(`D09-${r.id}`));
});
test("D10 and D15 follow the work done elsewhere", () => {
  const o = by("aravali"); let s = D.fresh(o); assert.ok(ids(s, o).includes("D10-contact"));
  s = play(s, o, { t: "info", v: { name: "Asha", email: "p@x.in", wa: "", web: "" } }); assert.ok(!ids(s, o).includes("D10-contact"));
  const v = s.env[0]; assert.equal(one(s, o, `D15-${v.id}`).label, "Potential risk");
});
test("decisions: confirm, not an issue needs a reason, proof closes D13, approve closes D05, undo puts it back", () => {
  const o = by("vardhan"); let s = D.fresh(o); const v = s.env[0], f = one(s, o, `D15-${v.id}`);
  s = play(s, o, { t: "fd", uc: "D15", id: f.id, title: f.title, st: "Confirmed" }); assert.equal(Fd.labelOf(one(s, o, f.id)), "Verified");
  const kept = JSON.stringify(s.fd); s = play(s, o, { t: "fd", uc: "D15", id: f.id, st: "Not an issue", why: " " }); assert.equal(JSON.stringify(s.fd), kept, "no reason, no change");
  s = play(s, o, { t: "fd", uc: "D15", id: f.id, st: "Not an issue", why: "Courier sees only parcel labels we print" }); assert.equal(Fd.statusOf(one(s, o, f.id)), "Dismissed");
  assert.ok(!Fd.openOnes(Fd.findings(s, o)).some((x) => x.id === f.id));
  s = play(s, o, { t: "fd", uc: "D13", id: "D13-users", st: "Fixed" }); assert.ok(ids(s, o).includes("D13-users"), "proof is required");
  s = play(s, o, { t: "fd", uc: "D13", id: "D13-users", st: "Fixed", note: "Named users created, edit log on" }); assert.ok(!ids(s, o).includes("D13-users"));
  s = play(s, o, { t: "fd", uc: "D05", id: "D05-register", st: "Approved" }); assert.ok(!ids(s, o).includes("D05-register"));
  s = play(s, o, { t: "fd", uc: "D05", id: "D05-register", st: "" }); assert.ok(ids(s, o).includes("D05-register"));
  assert.ok(s.ev.some((e) => e.src.startsWith("Findings")), "every decision is in the evidence log");
});
test("Do next carries the findings that have no other task, each opening its panel", () => {
  for (const o of list) { const q = D.queue(D.fresh(o), o).filter((x) => x.page === "findings"); assert.ok(q.length, o.key);
    for (const x of q) { assert.equal(x.panel.p, "finding"); assert.ok(["D01", "D05", "D13"].includes(x.panel.id.slice(0, 3))); } }
});
test("old saved work opens with findings and the Tally evidence added", () => {
  const o = by("vardhan"), s = D.fresh(o); delete s.fd; s.ppl = s.ppl.map(({ tb, ...p }) => p); assert.ok(D.usable(s, o));
  const t = D.settle(s, o); assert.deepEqual(t.fd, {}); assert.ok(one(t, o, "D01-firm-pan"));
});
