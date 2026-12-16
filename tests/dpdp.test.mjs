// FlowIQ Privacy (DPDP): its place among the products, its data, the file scan, the work queue and every flow a user can run.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRODUCTS, WORKSPACES, isStandalone, validPick } from "../lib/workspaces.js";
import * as D from "../lib/dpdp/model.js";
import * as S from "../lib/dpdp/scan.js";
import * as T from "../lib/dpdp/texts.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), raw = read("../lib/dpdp/companies.json"), list = JSON.parse(raw), by = (k) => list.find((o) => o.key === k);
const play = (s, o, a) => { let r = D.apply(s, o, { by: "Tester", ...a }); while (r.then) r = D.apply(r.s, o, r.then[0]); return r.s; };
const file = { name: "proof.pdf", size: 100, sha: "ab".repeat(32) }, ownCo = () => S.toCompany("My Co", S.readFile(S.SAMPLE_CSV));

test("DPDP is a product without roles; the other products keep theirs", () => {
  assert.ok(isStandalone("dpdp")); assert.ok(!PRODUCTS.dpdp.roles);
  assert.ok(validPick({ ws: "dpdp", role: null })); assert.ok(validPick({ ws: "vcfo", role: "owner" })); assert.ok(!validPick({ ws: "vcfo", role: null })); assert.ok(!validPick({ ws: "toString" }));
  assert.deepEqual(Object.keys(WORKSPACES), ["vcfo", "bi", "aoa", "cpa", "audit"]); assert.deepEqual(PRODUCTS.dpdp.cos, list.map((o) => o.key));
});
test("no contact details or tool names in the sample data", () => {
  assert.doesNotMatch(raw, /@/); assert.doesNotMatch(raw, /(?<!\d)[6-9]\d{9}(?!\d)/); assert.doesNotMatch(raw, /claude|cowork/i);
  for (const o of list) for (const r of o.dsr) assert.ok(o.people.some((p) => p.n === r.who), `${o.key}: ${r.who}`);
});
for (const o of list) test(`${o.key}: working through the queue empties it and proves every control`, () => {
  let s = D.fresh(o); const keep = JSON.stringify(s); D.apply(s, o, { t: "info", v: { name: "a", email: "b", wa: "", web: "" } }); assert.equal(JSON.stringify(s), keep, "an action never changes the record it was given");
  assert.equal(D.summary(s).pct, 0); assert.equal(play(s, o, { t: "send", kind: "notice", ch: "whatsapp", body: "x" }).msgs.length, 0, "nothing goes out before WhatsApp is connected");
  let guard = 0;
  while (D.queue(s, o).length && guard++ < 200) {
    const x = D.queue(s, o)[0], p = x.panel, before = JSON.stringify(s);
    assert.match(x.due, /^\d{4}-\d\d-\d\d$/); assert.ok(x.own && x.act && x.title);
    if (p.p === "confirm") s.ppl.filter((q) => q.cls === "doubt").forEach((q, i) => { s = play(s, o, { t: "person", id: q.id, cls: i % 2 ? "firm" : "person" }); });
    else if (p.p === "contact") s = play(s, o, { t: "info", v: { name: "Asha", email: "p@x.in", wa: "", web: "x.in" } });
    else if (p.p === "connect") s = play(s, o, { t: "connect", k: p.k });
    else if (p.p === "doc") { s = play(s, o, { t: "connect", k: "zs" }); s = play(s, o, { t: "docApprove", tab: p.tab }); }
    else if (p.p === "send") { const a = D.audience(s, p.kind, p.who || "", p.ch || "whatsapp"); assert.ok(a.to.length, `${x.title}: someone to send to`); assert.ok(a.to.every((q) => q.cls === "person")); s = play(s, o, { t: "send", kind: p.kind, who: p.who || "", ch: p.ch || "whatsapp", lang: "en", body: T.template(p.kind, "en", o, s) }); }
    else if (p.p === "campaign") s = play(s, o, { t: "campaign" });
    else if (p.p === "channels") s = play(s, o, { t: "task", id: "PRV-10-1", note: "website" });
    else if (p.p === "retain") s = play(s, o, { t: "retain", rows: T.retentionRows(o) });
    else if (p.go === "vendors") { for (const v of s.env.map((v) => v.id)) { for (const [k] of T.VQ) s = play(s, o, { t: "vAsk", id: v, k, v: true }); s = play(s, o, { t: "vSend", id: v, text: "x" }); s = play(s, o, { t: "vRemind", id: v }); } }
    else if (p.p === "request") { const r = s.dsr.find((y) => y.id === p.id); if (r.st === "Open") s = play(s, o, { t: "rqVerify", id: r.id, how: "self", note: "called" }); else if (r.st === "Identity checked") { const z = { ...r, outcome: "Done", fix: "new phone", items: T.eraseItems(null, o) }; const reply = T.replyText(z, o, s); assert.doesNotMatch(reply, /undefined/); s = play(s, o, { t: "rqDraft", id: r.id, outcome: "Done", fix: z.fix, items: r.type === "Erasure" ? z.items : undefined, reply }); } else s = play(s, o, { t: "rqClose", id: r.id }); }
    else if (p.p === "incident") { s = play(s, o, { t: "incident", mode: "drill", start: Date.now(), what: o.breach, data: "names", cyber: true, aud: D.reach(s).map((q) => q.id), who: "x" }); }
    else if (p.go === "breach") { assert.ok(!play(s, o, { t: "closeBreach" }).breach.closed || D.steps(s).every(([k]) => s.breach.s[k])); const k = D.steps(s).find(([k]) => !s.breach.s[k]); s = k ? play(s, o, { t: "step", k: k[0], note: "done" }) : play(s, o, { t: "closeBreach" }); }
    else if (p.p === "test") s = play(s, o, { t: "test", id: p.id, n: 5, exc: 0, note: "checked" });
    else s = play(s, o, { t: p.p, id: p.id, note: "done" });
    assert.notEqual(JSON.stringify(s), before, `${x.key} moves forward`);
  }
  assert.deepEqual(D.queue(s, o).map((x) => x.key), []); const n = D.summary(s);
  assert.deepEqual([n.pct, n.proven, n.open, n.unsigned, n.failed, n.doubt, n.told], [100, n.controls, 0, 0, 0, 0, n.people]);
  assert.ok(s.ev.every((e) => /^PRV-\d\d$/.test(e.ctl) && e.h.length === 8)); assert.ok(D.usable(JSON.parse(JSON.stringify(s)), o));
  for (const [k] of D.REPORTS.slice(1)) { const R = D.report(k, s, o); assert.ok(R.rows.every((r) => r.length === R.head.length && r.every((c) => c !== undefined)), k); }
  assert.doesNotMatch(JSON.stringify(D.advice(s, o)), /undefined/);
});
test("consent: only people who agreed get updates; STOP works at once; no reply is not consent", () => {
  const o = by("vardhan"); let s = play(D.fresh(o), o, { t: "connect", k: "wa" }); s = play(s, o, { t: "send", kind: "consent", ch: "whatsapp", body: "x" });
  const a = D.audience(s, "offer"); assert.ok(a.to.length > 1 && a.to.every((p) => p.offers === "Agreed")); const p = a.to[0]; assert.ok(s.ppl.some((x) => x.offers === "Asked"));
  s = play(s, o, { t: "reply", id: p.id, v: "Withdrawn" }); assert.ok(!D.audience(s, "offer").to.some((x) => x.id === p.id)); assert.ok(!D.audience(s, "consent").to.some((x) => x.id === p.id), "nobody is asked again after STOP");
});
test("erasure opens a Tally task, stops messages and keeps what the law needs; refusals need a reason", () => {
  const o = by("vardhan"); let s = D.fresh(o); const r = s.dsr.find((x) => x.type === "Erasure"); s = play(s, o, { t: "rqVerify", id: r.id, how: "self", note: "called" });
  const z = { ...r, outcome: "Done in part", items: T.eraseItems(null, o) }, reply = T.replyText(z, o, s); assert.match(reply, /must keep: invoices/);
  s = play(s, o, { t: "rqDraft", id: r.id, outcome: z.outcome, items: z.items, reply }); s = play(s, o, { t: "rqClose", id: r.id }); assert.equal(s.extra.length, 1); assert.equal(s.ppl.find((p) => p.id === r.pid).offers, "Withdrawn");
  assert.match(T.replyText({ ...r, outcome: "Refused", reason: "Law" }, o, s), /Reason: Law/);
});
test("a failed control test opens a fix and the control stays unproven", () => {
  const o = by("kaveri"); let s = D.fresh(o); assert.equal(play(s, o, { t: "test", id: "PRV-06", n: 5, exc: 0, note: "x" }).run["PRV-06"], undefined); s = play(s, o, { t: "task", id: "PRV-06-1" }); assert.ok(!s.done["PRV-06-1"], "no proof, not done");
  s = play(s, o, { t: "task", id: "PRV-06-1", note: "set", file }); assert.equal(s.files.length, 1); s = play(s, o, { t: "test", id: "PRV-06", n: 5, exc: 2, note: "two systems" }); const c = D.LIB.find((x) => x.id === "PRV-06");
  assert.equal(D.ctlStatus(s, c), "Failed test"); assert.ok(s.extra.some((x) => x.c === "PRV-06")); s = play(s, o, { t: "test", id: "PRV-06", n: 5, exc: 0, note: "ok" }); assert.equal(D.ctlStatus(s, c), "Tested"); s = play(s, o, { t: "undo", id: "PRV-06-1" }); assert.equal(D.ctlStatus(s, c), "Not started");
});
test("breach clocks: late reports are named and a late drill does not pass", () => {
  const o = by("aravali"); let s = D.fresh(o); s = play(s, o, { t: "incident", mode: "drill", start: Date.now() - 73 * 36e5, what: "x", data: "y", cyber: true, aud: [s.ppl[0].id], who: "1 person" });
  assert.match(T.boardText("board2", o, s), /not done yet/); D.steps(s).forEach(([k]) => { s = play(s, o, { t: "step", k, note: "ok" }); }); s = play(s, o, { t: "closeBreach" }); assert.equal(s.breach.late.length, 2); assert.equal(s.run["PRV-08"].res, "Fail");
  s = play(s, o, { t: "incident", mode: "real", start: Date.now(), what: "x", data: "y", cyber: false, aud: [], who: "" }); assert.equal(s.past.length, 1); assert.ok(!D.steps(s).some(([k]) => k === "certin")); assert.equal(D.queue(s, o)[0].key, "incident");
});
test("scan: PAN and GSTIN tell people from companies and are not kept", () => {
  const o = ownCo(), p = (n) => o.people.find((x) => x.n === n); assert.equal(o.people.length, 5); assert.equal(o.firms, 1); assert.equal(p("Asha Verma").cls, "person"); assert.equal(p("Sharma Traders").cls, "person"); assert.equal(p("Royal Stationers").cls, "doubt"); assert.equal(p("Ravi Kumar").k, "Employee");
  assert.doesNotMatch(JSON.stringify(o), /ABCPV1234K|AAAPS1234C|ABCPK9999L|00112233|44556677/); assert.deepEqual(o.procs.map((v) => v.n), ["CityFast Courier Services"]);
  const C = (n, pan, gstin) => S.classify({ n, pan, gstin, group: "Sundry Debtors" }).cls; assert.equal(C("Verma Family", "ABCHV1234K"), "doubt"); assert.equal(C("Om Sons", "ABCFV1234K"), "firm"); assert.equal(C("Delta Pvt Ltd"), "firm"); assert.equal(C("Mr Anil Rao"), "person"); assert.equal(C("Anil Rao"), "doubt");
});
test("scan: Tally XML with sub-groups, UTF-16, payroll staff; messy CSV; clear errors", () => {
  const x = `<ENVELOPE><TALLYMESSAGE><GROUP NAME="Retail &amp; Walk-in"><PARENT>Sundry Debtors</PARENT></GROUP><LEDGER NAME="Meena &amp; Co" RESERVEDNAME=""><PARENT>Retail &amp; Walk-in</PARENT><INCOMETAXNUMBER>ABCPM1234K</INCOMETAXNUMBER><LEDGERMOBILE>+91 90000 00011</LEDGERMOBILE></LEDGER><LEDGER NAME="Rent"><PARENT>Indirect Expenses</PARENT></LEDGER><COSTCENTRE NAME="Sunil"><FORPAYROLL>Yes</FORPAYROLL></COSTCENTRE></TALLYMESSAGE></ENVELOPE>`;
  const b = new Uint8Array(2 + x.length * 2); b[0] = 255; b[1] = 254; [...x].forEach((c, i) => { b[2 + i * 2] = c.charCodeAt(0) & 255; b[3 + i * 2] = c.charCodeAt(0) >> 8; });
  const o = S.toCompany("X", S.readFile(S.decode(b.buffer))); assert.deepEqual(o.people.map((p) => [p.n, p.k, p.cls]), [["Meena & Co", "Customer", "person"], ["Sunil", "Employee", "person"]]); assert.equal(o.people[0].mob, "9000000011");
  const c = S.readFile('My Company\n\nParticulars;Under;Mobile No\n"Rao; Anil";Sundry Debtors;090000 00012, 011-223344\nTotal;;\n'); assert.deepEqual([c.length, c[0].n], [1, "Rao; Anil"]); assert.equal(S.toCompany("X", c).people[0].mob, "9000000012");
  assert.throws(() => S.readFile("a,b\n1,2"), /No name column/); assert.throws(() => S.toCompany("X", S.readFile("Name,Group\nRent,Indirect Expenses\n")), /No customers/); assert.equal(S.role("TDS Payable"), "");
});
test("own list: nothing is simulated, the user sends and confirms; a newer scan keeps the work", () => {
  const o = ownCo(); let s = D.fresh(o); assert.ok(!D.tasks(s).some((t) => t.id === "PRV-01-2")); const a = D.audience(s, "notice", "", "whatsapp"); assert.equal(a.to.length, 3);
  const r = D.apply(s, o, { t: "send", kind: "notice", ch: "whatsapp", body: "Hi {name}", by: "Me" }); assert.equal(r.then, undefined); s = r.s; assert.equal(D.summary(s).told, 0); const m = s.msgs[0]; assert.ok(D.queue(s, o).some((x) => x.key === m.id));
  m.to.forEach((t, i) => { s = play(s, o, { t: "mark", id: m.id, pid: t.id, st: i ? "Sent" : "Skipped" }); }); assert.equal(D.summary(s).told, 2); assert.doesNotMatch(JSON.stringify(s.ev), /simulated/);
  const o2 = S.toCompany("My Co", S.readFile(S.SAMPLE_CSV.replace(/Sharma Traders.*\n/, "Neha Jain,Sundry Debtors,ABCPJ1234K,,9000000009,,,\n"))), g = D.merge(s, o2); assert.deepEqual([g.added, g.gone], [1, 1]); assert.equal(D.summary(g.s).told, 1); assert.ok(g.s.ppl.find((p) => p.n === "Sharma Traders").gone); assert.ok(!D.reach(g.s).some((p) => p.n === "Sharma Traders"));
  assert.equal(D.usable({ ...s, v: 1 }, o), false); assert.equal(D.usable({ ...s, own: false }, o), false);
});
test("messages fill every blank in both languages; exports are safe to open", () => {
  const o = by("aravali"), s = D.fresh(o); s.breach = { start: Date.now(), what: "A list was shared", data: "Names", s: {} };
  for (const k of Object.keys(T.KINDS)) for (const [l] of T.LANGS) assert.doesNotMatch(T.fill(T.template(k, l, o, s), s.ppl[0], o, s), /undefined|\{\w+\}/, `${k} ${l}`);
  for (const [k] of T.DOCS) assert.doesNotMatch(T.docText(k, o, s), /undefined/); assert.match(T.agreement(s.env[0], o, s), /24 hours/);
  assert.equal(D.toCSV({ head: ["a"], rows: [["=1+1"], ['x"y'], [-5]] }), 'a\r\n\'=1+1\r\n"x""y"\r\n-5'); const ics = D.toICS(D.queue(s, o), o); assert.equal(ics.match(/BEGIN:VEVENT/g).length, ics.match(/END:VEVENT/g).length); assert.match(ics, /DTSTART;VALUE=DATE:\d{8}/);
});
test("every menu page has a screen and every queue button has a panel", () => {
  const pages = read("../components/dpdp/pages.js"), panels = read("../components/dpdp/panels.js"), a = pages.slice(pages.indexOf("export const PAGES")), b = panels.slice(panels.indexOf("export const PANELS"));
  for (const n of D.NAV) assert.match(a, new RegExp(`\\b${n.id}:`)); for (const o of list) for (const x of D.queue(D.fresh(o), o)) if (x.panel.p) assert.match(b, new RegExp(`\\b${x.panel.p}:`)); else assert.ok(D.NAV.some((n) => n.id === x.panel.go));
});
