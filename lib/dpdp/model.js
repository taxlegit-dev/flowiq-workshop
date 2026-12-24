// FlowIQ Privacy (DPDP execution): the control library, the work queue and every step a user can take. No screen code here.
// apply() takes a company's record and an action and returns the new record, the message to show and, for the sample companies, the simulated
// reply that follows. For a list the user scanned ("own"), nothing is simulated: the user sends from their own phone or mail and confirms it.
import { DOCS, KINDS, REFUSE, VQ, docText, fmt, heldOf, plainName, replyText } from "./texts.js";
import { hostOf } from "./site.js";
import { UCS, todo } from "./findings.js";
import { CLOSES, DOCCTL, DONE_WORD, PF, WITH_OWN_TASK, audLabel, docState, gaps, isOut, library, missing, startProf } from "./library.js";
export const DEADLINE = "2027-05-13";
export const QUESTIONS = [
  ["customers", "Individual customers (B2C)"], ["web", "Website forms, chat or cookies"], ["marketing", "Marketing on WhatsApp, SMS or email"],
  ["cctv", "CCTV at store, office or factory"], ["vendors", "Outside vendors process personal data"], ["abroad", "Data stored or accessed outside India"],
  ["children", "Data of children under 18"],
];
// when(A): the control applies for these answers. tasks: what has to be done to put it in place.
export const LIB = [
  { id:"PRV-01", area:"Notice", risk:"Personal data collected without a clear, itemised notice", ref:"s.5 · Rule 3", ctl:"Notice for each group at or before collection — on WhatsApp, website and store — versioned, delivery logged", type:"Preventive", own:"Privacy contact", freq:"On every collection", ev:"Notice version + WhatsApp delivery log", when:A => true, tasks:["Approve notice texts for each group","Get WhatsApp notice template approved by Meta","Send the privacy notice to everyone in the books"]},
  { id:"PRV-02", area:"Consent", risk:"Consent missing, bundled with other terms, or hard to withdraw", ref:"s.6", ctl:"Separate consent per purpose with a one-tap reply; withdrawal by replying STOP; consent register", type:"Preventive", own:"Marketing head", freq:"Continuous", ev:"Consent register extract", when:A => A.customers || A.marketing || A.web, tasks:["Ask for consent, purpose by purpose","Connect WhatsApp replies to the register"]},
  { id:"PRV-03", area:"Marketing", risk:"Messages sent to people who never agreed or opted out", ref:"s.6(4)–(6)", ctl:"Campaign lists filtered against the consent register before every send", type:"Preventive", own:"Marketing head", freq:"Every campaign", ev:"Campaign list vs register check", when:A => A.marketing, tasks:["Download a campaign list checked against the consent register"]},
  { id:"PRV-04", area:"Children", risk:"Child's data processed without verifiable parental consent", ref:"s.9 · Rule 10", ctl:"Age gate and verifiable parental consent before processing", type:"Preventive", own:"Product head", freq:"On collection", ev:"Parental consent records", when:A => A.children, tasks:["Implement age gate and parental-consent flow"]},
  { id:"PRV-05", area:"Security", risk:"Personal data exposed through weak access or no encryption", ref:"s.8(5) · Rule 6", ctl:"Encryption or masking, role-based access, backups and continuity plan", type:"Preventive", own:"IT head", freq:"Quarterly review", ev:"Access review + encryption evidence", when:A => true, tasks:["Run access review on CRM, store and order systems","Confirm encryption and backups"]},
  { id:"PRV-06", area:"Security", risk:"No trail to investigate misuse or a breach", ref:"Rule 6 · Rule 8(3)", ctl:"Access and processing logs kept for at least one year and reviewed monthly", type:"Detective", own:"IT head", freq:"Monthly", ev:"Log retention setting + review record", when:A => true, tasks:["Set log retention to at least one year"]},
  { id:"PRV-07", area:"Processors", risk:"Vendor misuses or leaks data it processes for us", ref:"s.8(2)", ctl:"Data-processing agreement with each processor, signed on Zoho Sign", type:"Preventive", own:"Legal / Finance", freq:"On onboarding + annual", ev:"Signed agreement + Zoho Sign completion certificate", when:A => A.vendors, tasks:["Answer the risk questions for each vendor","Get every data-processing agreement signed"]},
  { id:"PRV-08", area:"Breach", risk:"Breach not reported in time", ref:"s.8(6) · Rule 7", ctl:"Playbook: tell affected people without delay (WhatsApp + email); CERT-In within 6 hours if it is a cyber incident; detailed report to the Board within 72 hours", type:"Corrective", own:"IT head + CFO", freq:"Annual drill", ev:"Drill record, messages sent, Board report", when:A => true, tasks:["Read and accept the breach steps","Run a breach drill"]},
  { id:"PRV-09", area:"Retention", risk:"Data kept after its purpose ends", ref:"s.8(7) · Rule 8", ctl:"Retention schedule; erase when purpose ends unless another law needs it; erasure logged", type:"Preventive", own:"IT head", freq:"Monthly erasure run", ev:"Erasure log", when:A => true, tasks:["Approve how long each kind of data is kept","Run the first monthly clean-up"]},
  { id:"PRV-10", area:"Rights", risk:"Requests to access, correct or erase are missed or late", ref:"ss.11–14 · Rule 14", ctl:"Requests taken on WhatsApp, website and email; identity check; reply within 90 days", type:"Preventive", own:"Privacy contact", freq:"Continuous", ev:"Request log with response dates", when:A => true, tasks:["Publish how people can send a request"]},
  { id:"PRV-11", area:"Contact", risk:"People do not know whom to contact about their data", ref:"s.8(9) · Rule 9", ctl:"Privacy contact published on website, notices and WhatsApp profile", type:"Preventive", own:"Management", freq:"On change", ev:"Website page + notice text", when:A => true, tasks:["Name the privacy contact"]},
  { id:"PRV-12", area:"CCTV", risk:"Recording without notice; footage kept or viewed freely", ref:"s.5 · s.8(5)", ctl:"Signage at cameras; footage deleted on a fixed cycle; viewing logged", type:"Preventive", own:"Admin head", freq:"Monthly", ev:"Signage photos + DVR retention setting", when:A => A.cctv, tasks:["Put up CCTV notices and set footage retention"]},
  { id:"PRV-13", area:"Transfers", risk:"Data sent to a country the Government restricts", ref:"s.16 · Rule 15", ctl:"Register of overseas storage and access, checked against any notified restrictions", type:"Detective", own:"IT head", freq:"Half-yearly", ev:"Transfer register", when:A => A.abroad, tasks:["Build the overseas transfer register"]},
  { id:"PRV-14", area:"Accuracy", risk:"Wrong customer data used for decisions or shared", ref:"s.8(3)", ctl:"Customers can update details by WhatsApp; corrections logged", type:"Detective", own:"Customer service", freq:"Continuous", ev:"Correction log", when:A => A.customers, tasks:["Enable the 'update my details' WhatsApp flow"]},
  { id:"PRV-15", area:"Governance", risk:"No one accountable; policy not approved", ref:"s.8(1)", ctl:"Privacy policy approved by the board and signed on Zoho Sign; staff trained yearly", type:"Preventive", own:"Management", freq:"Annual", ev:"Signed board approval + training record", when:A => true, tasks:["Get the privacy policy approved and signed","Run staff privacy training"]}];
export const PHASES = [["Discover & map", "2027-01-31"], ["Notices & consent", "2027-03-15"], ["Rights, vendors & breach", "2027-04-15"], ["Test & evidence", "2027-05-10"]];
export const NAV = [
  ["", "all", "All companies", "building"], ["", "next", "Do next", "checkc"], ["", "findings", "Findings", "pulse"],
  ["Work", "people", "People & data", "users"], ["Work", "messages", "Messages", "chat"], ["Work", "docs", "Documents", "file"], ["Work", "site", "Website check", "search"], ["Work", "requests", "Requests", "inbox"], ["Work", "breach", "Breach room", "alert"], ["Work", "vendors", "Vendors", "wallet"],
  ["Prove", "controls", "Controls & proof", "shield"], ["Prove", "reports", "Reports", "report"], ["Set up", "company", "Company details", "list"], ["", "settings", "Settings", "sliders"],
].map(([group, id, label, icon], i) => ({ group: group || (id === "settings" ? "Set up" : ""), id, label, icon, i }));
export const WA_TEMPLATES = [["privacy_notice_v2", "Utility"], ["consent_updates_v2", "Marketing"], ["request_code_v1", "Authentication"], ["request_reply_v1", "Utility"], ["breach_alert_v1", "Utility"]];

/* ---- dates and small helpers */
export { fmt, plainName };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const iso = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const at0 = (d) => new Date(`${d}T00:00:00`);
export const dayGap = (d, now = new Date()) => Math.round((at0(d) - at0(iso(now))) / 864e5);
export const stamp = () => new Date().toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const plural = (n, w, many) => `${n} ${n === 1 ? w : many || `${w}s`}`;
export const people = (n) => plural(n, "person", "people");
export const daysLeft = (now = new Date()) => Math.max(0, dayGap(DEADLINE, now));
export const RIGHTS_DAYS = 90;
export const dueOn = (r) => iso(addDays(at0(r.got), RIGHTS_DAYS));
export const dueIn = (r, now = new Date()) => dayGap(dueOn(r), now);
export const shortName = (o) => plainName(o).replace(/ & Home| & Industrial| & Valves/, "");
const site = (o) => `${o.name.split(" ")[0].toLowerCase()}.example`;
const mark = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); };
export const mask = (v) => (!v ? "" : v.includes("@") ? `${v[0]}•••@${v.split("@")[1]}` : `••••••${v.slice(-4)}`);

/* ---- one company's record */
const UNSURE = /traders|distributors|agencies|solutions|enterprises|logistics|nursing|diagnostics|packaging|estates|c&f|services|transport/i;
const freshPerson = (p) => ({ notice: "Not sent", offers: "Not asked", ...p });
export function peopleOf(o) {
  if (o.own) return o.people.map(freshPerson);
  let n = 0;
  return o.people.map((p, i) => { const doubt = p.kind !== "Individual" && UNSURE.test(p.n) && n++ < 6; return freshPerson({ id: `p${i + 1}`, n: p.n, k: p.k, kind: p.kind, cls: doubt ? "doubt" : "person", why: doubt ? "A business name; the sample has no PAN to confirm the owner" : "Found by name in the ledgers", held: [], ...(p.tb ? { tb: p.tb } : {}) }); });
}
export function fresh(o, now = new Date()) {
  const ppl = peopleOf(o), pid = (n) => ppl.find((p) => p.n === n)?.id;
  return {
    v: 2, own: !!o.own, start: iso(now), seq: 1, A: { ...o.A }, ppl, done: {}, run: {}, work: {}, extra: [], msgs: [], docs: {}, lib: {}, prof: startProf(o), scans: [], files: [], retain: null, breach: null, past: [], campaign: "",
    int: { wa: false, zs: false }, fd: {}, hooks: [], info: o.own ? { name: "", email: "", wa: "", web: "", saved: false } : { name: "Privacy contact", email: `privacy@${site(o)}`, wa: "", web: `${site(o)}/privacy`, saved: false },
    risks: o.risks.filter(([t]) => t !== "Vendors with access").map(([t, w, f], i) => ({ id: `R${i + 1}`, t, w, f })),
    ev: [{ at: stamp(), ctl: "PRV-15", item: `Programme built from ${o.own ? "your file" : "Tally"}: ${[o.tally.ledgers && `${o.tally.ledgers} ledgers`, o.tally.vouchers && `${o.tally.vouchers} vouchers`].filter(Boolean).join(", ")} read, ${people(ppl.length)} found`, src: "Scan", h: mark(o.key) }],
    dsr: o.dsr.map(({ ago, ...r }) => ({ ...r, pid: pid(r.who), got: iso(addDays(now, -ago)), st: "Open" })),
    env: o.procs.map((p, i) => ({ id: `V${i + 1}`, n: p.n, p: p.role, g: p.data, st: "Draft", q: {} })),
  };
}
// Scanning a newer file keeps everything already done for the people who are still in it.
export function merge(old, o) {
  const s = structuredClone(old), was = new Map(s.ppl.map((p) => [p.id, p])), next = peopleOf(o), ids = new Set(next.map((p) => p.id));
  const added = next.filter((p) => !was.has(p.id)).length, gone = s.ppl.filter((p) => !ids.has(p.id) && !p.gone).length;
  s.ppl = [...next.map((p) => { const w = was.get(p.id); return w ? { ...w, mob: p.mob || w.mob, em: p.em || w.em, held: p.held, gone: undefined } : p; }), ...s.ppl.filter((p) => !ids.has(p.id)).map((p) => ({ ...p, gone: true }))];
  o.procs.filter((p) => !s.env.some((v) => v.n === p.n)).forEach((p) => s.env.push({ id: `V${s.env.length + 1}`, n: p.n, p: p.role, g: p.data, st: "Draft", q: {} }));
  s.risks = o.risks.map(([t, w, f], i) => ({ id: `R${i + 1}`, t, w, f, done: s.risks.find((r) => r.t === t)?.done }));
  s.ev.unshift({ at: stamp(), ctl: "PRV-15", item: `New scan: ${added} added, ${gone} no longer in the file`, src: "Scan", h: mark(`scan${Date.now()}`) });
  return { s, added, gone };
}
export const reach = (s) => s.ppl.filter((p) => p.cls === "person" && !p.gone);
export const TOLD = ["Read", "Emailed", "Sent by you", "Given in print"];
const phaseOf = (a) => (/Notice|Consent|Marketing|Children|Contact|CCTV/.test(a) ? 1 : /Processors|Breach|Rights|Transfers|Accuracy/.test(a) ? 2 : /Security|Retention/.test(a) ? 3 : 0);
export const controls = (s) => LIB.filter((c) => c.when(s.A));

/* Tasks that finish by themselves when the work behind them is done. Everything else is closed by a person, with proof. */
// Parties were found, and every one of them turned out to be a company: there is no one in the books to tell or ask.
const allFirms = (s) => s.ppl.some((p) => !p.gone) && s.ppl.every((p) => p.gone || p.cls === "firm");
const AUTO = {
  "PRV-01-1": (s) => s.docs.cust?.st === "Approved" || !!s.lib.C1, "PRV-01-2": (s) => s.int.wa, "PRV-01-3": (s) => (reach(s).length > 0 || allFirms(s)) && reach(s).every((p) => TOLD.includes(p.notice)) && !s.ppl.some((p) => p.cls === "doubt" && !p.gone),
  "PRV-02-1": (s) => allFirms(s) || reach(s).some((p) => p.offers !== "Not asked"), "PRV-02-2": (s) => s.int.wa, "PRV-03-1": (s) => !!s.campaign,
  "PRV-07-1": (s) => s.env.length > 0 && s.env.every((v) => VQ.every(([k]) => v.q[k] !== undefined)), "PRV-07-2": (s) => s.env.length > 0 && s.env.every((v) => v.st === "Completed"),
  "PRV-08-2": (s) => s.run["PRV-08"]?.res === "Pass", "PRV-09-1": (s) => !!s.retain, "PRV-11-1": (s) => s.info.saved, "PRV-15-1": (s) => s.docs.policy?.st === "Approved" || s.lib.G1?.st === "Signed",
};
export const isAuto = (id) => Object.hasOwn(AUTO, id);
export const isDone = (s, id) => (isAuto(id) ? !!AUTO[id](s) : !!s.done[id]);
// Where each task is done, what its button says and how many days from the start it is due. Others fall due with their phase.
const DO = {
  "PRV-11-1": ["Add contact", { p: "contact" }, 2], "PRV-01-1": ["Open notice", { go: "docs", doc: "C1" }, 5], "PRV-01-2": ["Connect", { p: "connect", k: "wa" }, 3], "PRV-01-3": ["Prepare message", { p: "send", kind: "notice" }, 7],
  "PRV-02-1": ["Prepare message", { p: "send", kind: "consent" }, 21], "PRV-02-2": ["Connect", { p: "connect", k: "wa" }, 3], "PRV-03-1": ["Get list", { p: "campaign" }, 28], "PRV-07-1": ["Check vendors", { go: "vendors" }, 14], "PRV-07-2": ["Open vendors", { go: "vendors" }, 35],
  "PRV-08-2": ["Start drill", { p: "incident", mode: "drill" }, 42], "PRV-09-1": ["Review periods", { p: "retain" }, 30], "PRV-10-1": ["Get the text", { p: "channels" }, 10], "PRV-15-1": ["Open policy", { go: "docs", doc: "G1" }, 18],
};
export const tasks = (s) => controls(s).flatMap((c) => c.tasks.map((t, i) => ({ id: `${c.id}-${i + 1}`, c: c.id, t, ph: c.id === "PRV-15" && i === 0 ? 0 : phaseOf(c.area), own: c.own })))
  .filter((t) => !(s.own && ["PRV-01-2", "PRV-02-2"].includes(t.id)));
const ctlTasks = (s, c) => tasks(s).filter((t) => t.c === c.id);
export function ctlStatus(s, c) {
  const T = ctlTasks(s, c), d = T.filter((t) => isDone(s, t.id)).length, all = d === T.length, r = s.run[c.id];
  return r?.res === "Fail" ? "Failed test" : r && all ? "Tested" : all ? "Ready to test" : d ? "In progress" : "Not started";
}
export const risk = (v) => { const a = VQ.map(([k]) => v.q[k]); if (a.some((x) => x === undefined)) return "Not checked"; const no = a.filter((x) => !x).length; return no === 0 ? "Low" : no <= 2 ? "Medium" : "High"; };

// Counts shown on the home page, the portfolio and the menu.
export function summary(s, now = new Date()) {
  const T = tasks(s), C = controls(s), done = T.filter((t) => isDone(s, t.id)).length, open = s.dsr.filter((r) => r.st !== "Closed"), L = reach(s);
  return {
    tasks: T.length, done, pct: Math.round((done / Math.max(1, T.length)) * 100), controls: C.length, proven: C.filter((c) => ctlStatus(s, c) === "Tested").length, people: L.length, told: L.filter((p) => TOLD.includes(p.notice)).length,
    failed: L.filter((p) => p.notice === "Failed").length, doubt: s.ppl.filter((p) => p.cls === "doubt" && !p.gone).length, agreed: L.filter((p) => p.offers === "Agreed").length, open: open.length, due30: open.filter((r) => dueIn(r, now) < 30).length,
    late: open.filter((r) => dueIn(r, now) < 0).length, closed: s.dsr.length - open.length, unsigned: s.env.filter((e) => e.st !== "Completed").length,
  };
}

/* ---- the work queue: every open piece of work, with an owner, a date and one button */
// When each group of documents should be out (days from the start) and who usually does it.
const AUD_DUE = { cust: [12, "Privacy contact"], web: [16, "IT head"], emp: [20, "Admin head"], vend: [26, "Legal / Finance"], gov: [32, "Management"] };
export const OWNERS = ["Privacy contact", "Accounts", "IT head", "Marketing head", "Legal / Finance", "Admin head", "Management", "Customer service"];
export function queue(s, o, now = new Date()) {
  const q = [], from = (n) => iso(addDays(at0(s.start), n));
  const add = (key, page, title, sub, due, own, act, panel, x = {}) => { const w = s.work[key] || {}; q.push({ key, page, title, sub, due: w.due || due, own: w.own || own, act, panel, ...x }); };
  const n = summary(s, now), b = s.breach;
  if (b && !b.closed) { const k = steps(s).find(([id]) => !b.s[id]); add("incident", "breach", b.mode === "real" ? "Incident open: follow the steps" : "Breach drill running", k ? `Next: ${k[1]}` : "All steps done. Close it.", iso(now), "IT head", "Open", { go: "breach" }, { hot: b.mode === "real" }); }
  s.dsr.filter((r) => r.st !== "Closed").forEach((r) => add(r.id, "requests", `${{ Open: "Check identity", "Identity checked": "Prepare a reply", "Response ready": "Approve the reply" }[r.st]}: ${r.type.toLowerCase()} request`, `${r.who} · ${r.id} · by law within 90 days`, dueOn(r), "Privacy contact", { Open: "Verify", "Identity checked": "Prepare reply", "Response ready": "Review reply" }[r.st], { p: "request", id: r.id }));
  if (n.doubt) add("doubt", "people", `Confirm ${plural(n.doubt, "party", "parties")} FlowIQ is unsure about`, "Person or company? They get no notice until you decide", from(2), "Accounts", "Confirm", { p: "confirm" });
  if (n.failed) add("failed", "messages", `${plural(n.failed, "notice")} could not be delivered`, "Send by email or hand over a printed copy", from(8), "Customer service", "Send again", { p: "send", kind: "notice", who: "failed", ch: "email" });
  s.msgs.filter((m) => m.own && m.to.some((t) => !["Sent", "Skipped"].includes(t.st))).forEach((m) => add(m.id, "messages", `Finish sending: ${KINDS[m.kind].l.toLowerCase()}`, `${m.to.filter((t) => !["Sent", "Skipped"].includes(t.st)).length} of ${m.to.length} still to send`, iso(addDays(new Date(m.ms), 2)), "Privacy contact", "Continue", { p: "batch", id: m.id }));
  tasks(s).filter((t) => !isDone(s, t.id)).forEach((t) => { const d = DO[t.id]; if (t.id === "PRV-01-3" && !reach(s).some((p) => p.notice === "Not sent")) return; if (t.id === "PRV-08-2" && b && !b.closed) return;
    add(t.id, "controls", t.t, `${t.c} · ${LIB.find((c) => c.id === t.c).area}`, d ? from(d[2]) : PHASES[t.ph][1], t.own, d ? d[0] : "Add proof", d ? d[1] : { p: "task", id: t.id }); });
  const gap = missing(s).length; if (gap) add("company", "company", `Fill ${plural(gap, "company detail")}`, "They stay highlighted in the documents until you do", from(4), "Accounts", "Fill in", { go: "company" });
  const lib = library(o, s).filter((d) => !WITH_OWN_TASK.includes(d.id) && !isOut(docState(s, d).st));
  Object.entries(AUD_DUE).forEach(([k, [n, own]]) => { const L = lib.filter((d) => d.aud === k); if (L.length) add(`L-${k}`, "docs", `Send out ${plural(L.length, "document")}: ${audLabel(k, o).toLowerCase()}`, L.slice(0, 2).map((d) => d.title).join(", ") + (L.length > 2 ? ` and ${L.length - 2} more` : ""), from(n), own, "Open", { go: "docs", doc: L[0].id }); });
  const web = s.scans[0], bad = web ? web.checks.filter((c) => c.st === "fail").length : 0;
  if (!web && s.A.web) add("site", "site", "Check the website for DPDP issues", "Notice, cookie consent, trackers, forms and contact", from(6), "IT head", "Run check", { go: "site" });
  if (bad) add("site", "site", `Fix ${plural(bad, "website issue")} and check again`, `${hostOf(web.url)} scored ${web.score} of 100`, from(24), "IT head", "Open", { go: "site" });
  s.risks.filter((r) => !r.done).forEach((r, i) => add(r.id, "people", r.f, `Found in the books: ${r.t.toLowerCase()}`, from(12 + i * 2), "Accounts", "Add proof", { p: "risk", id: r.id }));
  s.extra.filter((t) => !t.done).forEach((t) => add(t.id, t.page || "controls", t.t, t.sub || "Added by you", t.due, t.own, "Add proof", { p: "extra", id: t.id }));
  controls(s).filter((c) => ["Ready to test", "Failed test"].includes(ctlStatus(s, c)) && c.id !== "PRV-08").forEach((c) => { const failed = ctlStatus(s, c) === "Failed test"; add(`T-${c.id}`, "controls", failed ? `Test again: ${c.area.toLowerCase()} (${c.id})` : `Test the control: ${c.area.toLowerCase()}`, failed ? `Last test failed: ${s.run[c.id].note}` : `${c.id} · all its tasks are done`, failed ? iso(addDays(at0(s.run[c.id].day), 14)) : PHASES[3][1], c.own, "Run test", { p: "test", id: c.id }); });
  s.env.filter((v) => v.renew && dayGap(v.renew, now) < 30).forEach((v) => add(`N-${v.id}`, "vendors", `Renew the agreement with ${v.n}`, `Signed ${fmt(v.signed)}`, v.renew, "Legal / Finance", "Open", { p: "vendor", id: v.id }));
  todo(s, o, now).forEach((x) => add(x.key, x.page, x.title, x.sub, x.due, x.own, x.act, x.panel));
  return q.map((x) => ({ ...x, in: dayGap(x.due, now) })).sort((a, c) => (c.hot ? 1 : 0) - (a.hot ? 1 : 0) || a.in - c.in);
}
export const waiting = (s) => [
  ...s.env.filter((v) => ["Sent", "Viewed"].includes(v.st)).map((v) => ({ key: v.id, t: v.n, sub: `Agreement ${v.st.toLowerCase()}${v.rem ? ` · reminded ${plural(v.rem, "time")}` : ""}`, panel: { p: "vendor", id: v.id } })),
  ...(s.docs.policy?.st === "Sent" ? [{ key: "policy", t: "Directors", sub: "Privacy policy sent for signature", panel: { p: "doc", tab: "policy" } }] : []),
  ...(reach(s).some((p) => p.offers === "Asked") ? [{ key: "asked", t: people(reach(s).filter((p) => p.offers === "Asked").length), sub: "Asked for consent, no reply yet. No reply means no consent", panel: { go: "messages" } }] : []),
];
// The three to five things that matter most now, with the reason.
export function advice(s, o, now = new Date()) {
  const n = summary(s, now), A = [];
  if (s.breach?.mode === "real" && !s.breach.closed) A.push(["Finish the open incident first", "The law asks you to tell people and the Board without delay. A late report can cost up to ₹200 crore.", { go: "breach" }]);
  if (n.late) A.push([`Answer ${plural(n.late, "late request")}`, "The 90-day limit has passed.", { go: "requests" }]);
  else if (n.due30) A.push([`Answer ${plural(n.due30, "request")} due within 30 days`, "People can complain to the Board if you miss the 90-day limit.", { go: "requests" }]);
  if (!s.info.saved) A.push(["Name a privacy contact", "Every notice, reply and report needs a contact that works.", { p: "contact" }]);
  if (n.doubt) A.push([`Confirm ${plural(n.doubt, "party", "parties")}`, "Until you decide, these people get no notice.", { p: "confirm" }]);
  if (n.people - n.told) A.push([`Tell ${people(n.people - n.told)} what you hold`, "A notice is the first duty that people will see.", { p: "send", kind: "notice" }]);
  const hi = s.env.filter((v) => risk(v) === "High" && v.st !== "Completed"); if (hi.length) A.push([`Sign with ${hi[0].n}${hi.length > 1 ? ` and ${hi.length - 1} more` : ""}`, "High risk, and you stay responsible for what a vendor does with the data.", { go: "vendors" }]);
  else if (n.unsigned) A.push([`Sign agreements with ${plural(n.unsigned, "vendor")}`, "You stay responsible for what a vendor does with the data.", { go: "vendors" }]);
  if (!s.run["PRV-08"] && !s.breach) A.push(["Practise a breach", "72 hours is short if nobody has done it before.", { p: "incident", mode: "drill" }]);
  return A.slice(0, 5).map(([t, why, panel]) => ({ t, why, panel }));
}

/* ---- who gets a message, and who is left out and why */
export function audience(s, kind, who = "", ch = "whatsapp") {
  const out = {}, to = [], no = (r) => { out[r] = (out[r] || 0) + 1; };
  const inc = kind === "breach" ? new Set(s.breach?.aud || []) : null;
  s.ppl.filter((p) => !p.gone).forEach((p) => {
    if (inc && !inc.has(p.id)) return;
    if (p.cls === "firm") return no("companies, not people");
    if (p.cls === "doubt" && kind !== "breach") return no("not confirmed yet");
    if (["Customer", "Vendor", "Member", "Employee", "Lender"].includes(who) && p.k !== who) return;
    if (who === "failed" && p.notice !== "Failed") return;
    if (kind === "notice" && who !== "failed" && who !== "again" && TOLD.includes(p.notice)) return no("already told");
    if (kind === "notice" && !who && p.notice === "Failed") return no("failed earlier; send again by email or print");
    if (kind === "consent" && p.offers === "Agreed") return no("already agreed");
    if (kind === "consent" && ["Declined", "Withdrawn"].includes(p.offers)) return no("said no or STOP");
    if (kind === "consent" && p.offers === "Asked") return no("asked, no reply yet");
    if (kind === "offer" && p.offers !== "Agreed") return no("have not agreed");
    if (s.own && ch === "whatsapp" && !p.mob) return no("no mobile number");
    if (s.own && ch === "email" && !p.em) return no("no email address");
    to.push(p);
  });
  return { to, out: Object.entries(out) };
}

/* ---- breach steps */
export const steps = (s) => [["contain", "Stop it and keep the logs", "IT head"], ["assess", "Work out whose data and what harm", "IT head"], ...(s.breach?.cyber ? [["certin", "Report to CERT-In", "IT head", 6]] : []),
  ["people", "Tell the people affected", "Customer service"], ["board1", "First intimation to the Board", "Privacy contact"], ["board2", "Detailed report to the Board", "Privacy contact", 72], ["lessons", "Fix the cause and record it", "IT head"]];
export const STEP_TEXT = { certin: "certin", board1: "board1", board2: "board2" };

/* ---- reports */
export const REPORTS = [["summary", "Management summary"], ["actions", "Open actions"], ["people", "People register"], ["consent", "Consent register"], ["requests", "Request register"], ["vendors", "Vendor register"], ["controls", "Risk and control matrix"], ["evidence", "Evidence log"]];
export function report(kind, s, o, now = new Date()) {
  const L = s.ppl.filter((p) => !p.gone);
  return {
    actions: { head: ["Due", "Days", "Work", "Detail", "Owner"], rows: queue(s, o, now).map((x) => [fmt(x.due), x.in, x.title, x.sub, x.own]) },
    people: { head: ["Name", "Role", "Type", "Person?", "Data held", "Notice", "Notice date", "Consent for updates"], rows: L.map((p) => [p.n, p.k, p.kind, { person: "Yes", firm: "No", doubt: "To confirm" }[p.cls], heldOf(p), p.cls === "person" ? p.notice : "", p.nAt || "", p.cls === "person" ? p.offers : ""]) },
    consent: { head: ["Name", "Purpose", "Status", "When", "How"], rows: L.filter((p) => p.offers !== "Not asked").map((p) => [p.n, o.soc ? "Residents' group" : "Product updates", p.offers, p.oAt || "", p.oBy || ""]) },
    requests: { head: ["Request", "From", "Type", "Received", "Reply by", "Stage", "Result", "Closed"], rows: s.dsr.map((r) => [r.id, r.who, r.type, fmt(r.got), fmt(dueOn(r)), r.st, r.outcome || "", r.closed || ""]) },
    vendors: { head: ["Vendor", "Work", "Data", "Risk", "Agreement", "Signed", "Renew by"], rows: s.env.map((v) => [v.n, v.p, v.g, risk(v), v.st, v.signed ? fmt(v.signed) : "", v.renew ? fmt(v.renew) : ""]) },
    controls: { head: ["Control", "Area", "Risk", "What we do", "Law", "Owner", "Frequency", "Status", "Last test"], rows: controls(s).map((c) => [c.id, c.area, c.risk, c.ctl, c.ref, c.own, c.freq, ctlStatus(s, c), s.run[c.id] ? `${s.run[c.id].res} · ${s.run[c.id].at}` : ""]) },
    evidence: { head: ["When", "Control", "Evidence", "Source", "Fingerprint"], rows: s.ev.map((e) => [e.at, e.ctl, e.item, e.src, e.h]) },
  }[kind];
}
// A cell that starts like a formula is kept as text when the file is opened in Excel.
export const toCSV = ({ head, rows }) => [head, ...rows].map((r) => r.map((c) => { let v = String(c ?? ""); if (/^[=+\-@\t]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) v = `'${v}`; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(",")).join("\r\n");
// Calendar file: one all-day entry per open action with a reminder the day before.
export function toICS(items, o) {
  const e = (x) => String(x).replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n"), d = (x) => x.replace(/-/g, ""), st = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FlowIQ//Privacy//EN", ...items.flatMap((x) => ["BEGIN:VEVENT", `UID:${o.key}-${x.key}@flowiq-privacy`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${d(x.due)}`, `DTEND;VALUE=DATE:${d(iso(addDays(at0(x.due), 1)))}`, `SUMMARY:${e(`DPDP: ${x.title}`)}`, `DESCRIPTION:${e(`${plainName(o)} · owner ${x.own}`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
}

/* ---- actions */
const FD_CTL = { D01: "PRV-01", D05: "PRV-15", D06: "PRV-01", D07: "PRV-02", D09: "PRV-10", D10: "PRV-11", D13: "PRV-06", D15: "PRV-07" };
const proofOf = (a) => [a.note, a.file && `file ${a.file.name}`].filter(Boolean).join(" · ");
export function apply(rec, o, a) {
  const s = structuredClone(rec), sim = s.own ? "" : " (simulated)";
  const evidence = (ctl, item, src, by) => s.ev.unshift({ at: stamp(), ctl, item, src: by ? `${src} · ${by}` : src, h: mark(ctl + item + Date.now()) });
  const hook = (src, ev, detail) => { s.hooks.unshift({ at: stamp(), src, ev, detail }); s.hooks.length = Math.min(s.hooks.length, 200); };
  const out = (say, then) => ({ s, say, then });
  const id = (p) => `${p}${s.seq++}`, P = (x) => s.ppl.find((p) => p.id === x);
  const libDone = (d, st, item, src) => { s.lib[d.id] = { st, at: stamp(), by: a.by || s.lib[d.id]?.by }; evidence(d.ctl, item, src, a.by); const c = CLOSES[d.id]; if (c && !s.done[c]) s.done[c] = { at: stamp(), by: a.by, proof: `${d.id} ${st.toLowerCase()}` }; return out(`${d.id} ${st.toLowerCase()}. Proof filed.`); };
  const goneOut = (k) => { const x = k === "notice" ? "C1" : k === "consent" ? "C2" : ""; if (s.lib[x]?.st === "Approved") s.lib[x] = { st: "Sent", at: stamp(), by: a.by }; };
  const keep = (f, ctl) => { if (f) s.files.unshift({ ...f, ctl, at: stamp() }); };
  switch (a.t) {
    /* set up */
    case "answer": s.A[a.k] = !s.A[a.k]; evidence("PRV-15", `Business answer changed: ${QUESTIONS.find(([k]) => k === a.k)[1]} = ${s.A[a.k] ? "yes" : "no"}`, "Settings", a.by); return out();
    case "info": s.info = { name: a.v.name.trim(), email: a.v.email.trim(), wa: a.v.wa.trim(), web: a.v.web.trim(), saved: true }; if (s.prof.officer) s.prof.officerName = s.info.name; else s.prof.officer = s.info.name; s.prof.email = s.info.email; s.prof.phone = s.info.wa; evidence("PRV-11", `Privacy contact set: ${s.info.name}, ${s.info.email}`, "Settings", a.by); return out("Privacy contact saved. Every text now uses it.");
    case "prof": { // one company detail; the contact used in messages follows it
      if (!PF.some(([k]) => k === a.k)) return out(); const v = String(a.v || "").trim().slice(0, 200); if (v === (s.prof[a.k] || "")) return out(); s.prof[a.k] = v;
      if (a.k === "email") s.info.email = v; if (a.k === "phone") s.info.wa = v; if (["officer", "officerName"].includes(a.k)) s.info.name = s.prof.officerName || s.prof.officer || s.info.name;
      if (s.prof.officerName && s.prof.email && !s.info.saved) { s.info.saved = true; evidence("PRV-11", `Privacy contact set: ${s.info.name}, ${s.info.email}`, "Company details", a.by); } else evidence("PRV-15", `Company detail changed: ${PF.find(([k]) => k === a.k)[1]}`, "Company details", a.by);
      return out("Saved. All documents updated."); }
    /* documents */
    case "libApprove": { const d = library(o, s).find((x) => x.id === a.id); if (!d || d.id === "V1" || s.lib[d.id]) return out(); if (gaps(d.body())) return out("Fill the highlighted company details first");
      const told = (d.id === "C1" && reach(s).length > 0 && reach(s).every((p) => TOLD.includes(p.notice))) || (d.id === "C2" && reach(s).some((p) => p.offers !== "Not asked"));
      s.lib[d.id] = { st: told ? "Sent" : "Approved", at: stamp(), by: a.by }; evidence(d.ctl, `${d.id} ${d.title} approved (version 1.0)`, "Documents", a.by); return out("Approved. Now send it out."); }
    case "libSend": { const d = library(o, s).find((x) => x.id === a.id); if (s.lib[a.id]?.st !== "Approved" || !d) return out(); const word = DONE_WORD[d.ch], zoho = ["Zoho Sign", "Board"].includes(d.ch);
      if (s.own) { if (!proofOf(a)) return out("Add a note or a file as proof"); keep(a.file, d.ctl); return libDone(d, word, `${d.id} ${d.title} ${word.toLowerCase()}: ${proofOf(a)}`, "Documents"); }
      if (zoho) { if (!s.int.zs) return out("Connect Zoho Sign first"); s.lib[d.id] = { st: "Out for signature", at: stamp(), by: a.by, wait: true }; hook("Zoho Sign", "request.sent", `${d.id} ${d.title}`); return out(`${d.id} sent for signature${sim}`, [{ t: "libSigned", id: d.id }, 2200]); }
      if (d.ch === "WhatsApp") { if (!s.int.wa) return out("Connect WhatsApp first"); hook("WhatsApp", "broadcast.sent", `${d.id} → ${people(reach(s).length)}`); }
      return libDone(d, word, `${d.id} ${d.title} ${word.toLowerCase()}${d.ch === "WhatsApp" ? sim : ""}`, d.ch); }
    case "libSigned": { const d = library(o, s).find((x) => x.id === a.id); if (!s.lib[a.id]?.wait) return out(); if (!d) { delete s.lib[a.id]; return out(); } hook("Zoho Sign", "request.completed", `${d.id} ${d.title}`); return libDone(d, "Signed", `${d.id} ${d.title} signed${sim}`, "Zoho Sign"); }
    /* website check */
    case "scan": { const r = a.result; if (!r?.checks) return out(); s.scans = [{ ...r, at: stamp() }, ...s.scans].slice(0, 8); const bad = r.checks.filter((c) => c.st === "fail").length; evidence("PRV-01", `Website check of ${hostOf(r.url)}: ${r.score} of 100, ${bad} to fix`, r.src, a.by); return out(`Check finished: ${r.score} of 100`); }
    /* resets */
    case "reset": { if (!canReset(s, a.page)) return out(); const f = fresh(o); RESETS[a.page].forEach((k) => { s[k] = f[k]; });
      if (a.page === "breach") delete s.run["PRV-08"]; if (a.page === "requests") s.extra = s.extra.filter((t) => t.page !== "requests"); if (a.page === "controls") s.extra = []; if (a.page === "company" || a.page === "settings") { const p = seedProf(s, o); if (a.page === "company") s.info = { ...f.info, web: s.info.web || f.info.web }; else s.prof = { ...s.prof, officerName: p.officerName, email: p.email, phone: p.phone }; }
      evidence("PRV-15", `Page reset: ${NAV.find((n) => n.id === a.page).label}`, "Reset", a.by); return out("Page reset"); }
    case "undoItem": { const f = fresh(o), put = (k) => { const i = s[k].findIndex((x) => x.id === a.id), w = f[k].find((x) => x.id === a.id); if (i >= 0 && w) s[k][i] = w; };
      if (a.k === "doc") { if (a.id !== "V1") delete s.lib[a.id]; } else if (a.k === "scan") s.scans.shift(); else if (a.k === "prof") return apply(s, o, { t: "prof", k: a.id, v: f.prof[a.id] || "", by: a.by }); else if (a.k === "answer") s.A[a.id] = !!o.A[a.id];
      else if (s.own) return out(); else if (a.k === "person") put("ppl"); else if (a.k === "request") { put("dsr"); s.extra = s.extra.filter((t) => t.sub !== `From ${a.id}` && !t.sub?.startsWith(`From ${a.id} `)); } else if (a.k === "vendor") put("env"); else if (a.k === "test") delete s.run[a.id]; else return out();
      evidence("PRV-15", `Reset: ${a.name || a.id}`, "Reset", a.by); return out("Reset"); }
    case "connect":
      if (s.own) return out();
      s.int[a.k] = !a.off;
      if (a.k === "wa") hook("WhatsApp", a.off ? "account.disconnected" : "account.connected", a.off ? "Sample connection off" : "5 templates approved"); else hook("Zoho Sign", a.off ? "oauth.disconnected" : "oauth.connected", a.off ? "Sample connection off" : "Account linked");
      if (!a.off) evidence(a.k === "wa" ? "PRV-01" : "PRV-07", `${a.k === "wa" ? "WhatsApp" : "Zoho Sign"} connected${sim}`, "Settings", a.by); return out(`${a.k === "wa" ? "WhatsApp" : "Zoho Sign"} sample connection ${a.off ? "switched off" : "ready"}`);
    /* people */
    case "person": { const p = P(a.id); if (!p) return out(); p.cls = a.cls; p.kind = { firm: "Company or body", person: p.kind === "Business name, owner not known" ? "Proprietorship (individual)" : p.kind === "Company or body" || p.kind === "Looks like a person" ? "Individual" : p.kind, doubt: p.kind }[a.cls]; p.why = `Decided by ${a.by || "you"}`; evidence("PRV-01", `${p.n} marked as ${a.cls === "firm" ? "a company, not a person" : a.cls === "person" ? "a person" : "to be confirmed"}`, "People", a.by); return out(); }
    case "contact": { const p = P(a.id); if (!p) return out(); p.mob = a.mob; p.em = a.em; if (a.mob && !p.held?.includes("phone")) p.held = [...(p.held || []), "phone"]; if (a.em && !p.held?.includes("email")) p.held = [...(p.held || []), "email"]; if (p.notice === "Failed") p.notice = "Not sent"; evidence("PRV-14", `Contact details updated for ${p.n}`, "People", a.by); return out("Contact saved here. Update Tally too, so the next scan agrees."); }
    case "look": { const p = P(a.id); if (p) evidence("PRV-06", `Full contact details of ${p.n} viewed`, "People", a.by); return out(); }
    /* messages */
    case "send": {
      const { to } = audience(s, a.kind, a.who, a.ch), K = KINDS[a.kind]; if (!to.length || !a.body?.trim()) return out("There is nobody to send this to");
      if (!s.own && a.ch === "whatsapp" && !s.int.wa) return out("Connect WhatsApp first");
      const m = { id: id("M"), ms: Date.now(), at: stamp(), kind: a.kind, ch: a.ch, lang: a.lang, body: a.body, by: a.by, own: s.own && a.ch !== "print", to: to.map((p) => ({ id: p.id, st: s.own && a.ch !== "print" ? "To send" : a.ch === "print" ? "Printed" : "Sent" })) };
      s.msgs.unshift(m);
      to.forEach((p) => { if (a.kind === "notice" && !m.own) { p.notice = a.ch === "print" ? "Given in print" : a.ch === "email" ? "Emailed" : "Sent"; p.nAt = m.at; } if (a.kind === "consent" && !m.own) { p.offers = "Asked"; p.oAt = m.at; } });
      evidence(K.ctl, `${K.l} approved for ${people(to.length)} by ${{ whatsapp: "WhatsApp", email: "email", print: "printed copy" }[a.ch]}${m.own ? "" : sim}`, "Messages", a.by);
      if (!m.own) goneOut(a.kind);
      if (a.kind === "breach" && s.breach && !m.own) s.breach.s.people = { ms: Date.now(), at: m.at, by: a.by, note: `${people(to.length)} told by ${{ whatsapp: "WhatsApp", email: "email", print: "letter" }[a.ch]}` };
      if (a.ch === "whatsapp" && !s.own) { hook("WhatsApp", "messages.accepted", `${K.l} → ${people(to.length)}`); return out(`Sent to ${people(to.length)}${sim}`, [{ t: "delivered", id: m.id }, 1600]); }
      return out(m.own ? "Approved. Now send each one from your phone or mail." : a.ch === "print" ? `Marked as printed for ${people(to.length)}` : `Emailed to ${people(to.length)}${sim}`);
    }
    case "delivered": {
      const m = s.msgs.find((x) => x.id === a.id); if (!m || m.own || m.ch !== "whatsapp" || m.to.every((t) => t.st !== "Sent")) return out();
      let bad = 0; m.to.forEach((t, i) => { const p = P(t.id); t.st = m.kind === "notice" && i % 9 === 7 ? "Failed" : "Read"; if (t.st === "Failed") bad++; if (m.kind === "notice" && p) p.notice = t.st; if (m.kind === "consent" && p?.offers === "Asked") { const v = ["Agreed", "Declined", "Asked"][i % 3]; if (v !== "Asked") { p.offers = v; p.oAt = stamp(); p.oBy = "WhatsApp reply (simulated)"; hook("WhatsApp", "message.received", `${p.n}: ${v === "Agreed" ? "YES" : "NO"}`); } } });
      hook("WhatsApp", "messages.read", `${m.to.length - bad} read${bad ? `, ${bad} failed` : ""}`); evidence(KINDS[m.kind].ctl, `${KINDS[m.kind].l}: ${m.to.length - bad} read${bad ? `, ${bad} not delivered` : ""}${m.kind === "consent" ? "; replies saved in the consent register" : ""}${sim}`, "WhatsApp");
      return out(bad ? `${m.to.length - bad} read, ${bad} not delivered. The failed ones are in Do next.` : m.kind === "consent" ? "Replies received. Consent register updated." : "All read");
    }
    case "mark": { // your own list: you sent it from your phone or mail
      const m = s.msgs.find((x) => x.id === a.id), t = m?.to.find((x) => x.id === a.pid), p = P(a.pid); if (!t || !m.own) return out(); t.st = a.st;
      if (a.st === "Sent" && p) { if (m.kind === "notice") { p.notice = "Sent by you"; p.nAt = stamp(); } if (m.kind === "consent" && p.offers === "Not asked") { p.offers = "Asked"; p.oAt = stamp(); } }
      if (m.to.every((x) => ["Sent", "Skipped"].includes(x.st)) && !m.fin) { m.fin = true; goneOut(m.kind); const n = m.to.filter((x) => x.st === "Sent").length; evidence(KINDS[m.kind].ctl, `${KINDS[m.kind].l} sent to ${people(n)} by ${a.by || "the user"} using ${m.ch === "email" ? "email" : "WhatsApp"}`, "Messages", a.by); if (m.kind === "breach" && s.breach) s.breach.s.people = { ms: Date.now(), at: stamp(), by: a.by, note: `${people(n)} told` }; return out("All done. Proof filed."); }
      return out();
    }
    case "reply": { const p = P(a.id); if (!p) return out(); p.offers = a.v; p.oAt = stamp(); p.oBy = a.how || "Recorded by you"; evidence("PRV-02", `${p.n}: ${{ Agreed: "gave consent for updates", Declined: "said no to updates", Withdrawn: "withdrew consent (STOP); off the list at once" }[a.v]}`, "Consent register", a.by); return out(`${p.n}: ${a.v.toLowerCase()}`); }
    case "campaign": { const L = reach(s).filter((p) => p.offers === "Agreed"); s.campaign = stamp(); evidence("PRV-03", `Campaign list downloaded: ${people(L.length)} who agreed, everyone else left out`, "Consent register", a.by); return out(); }
    /* notices and policy */
    case "docSave": { const d = s.docs[a.tab] || { v: 0, log: [] }; d.v += 1; d.text = a.text; d.st = "Draft"; d.at = stamp(); d.log = [{ v: d.v, at: d.at, by: a.by, what: "Text changed" }, ...d.log].slice(0, 20); s.docs[a.tab] = d; return out(`Saved as version ${d.v}`); }
    case "docApprove": {
      const d = s.docs[a.tab] || { v: 1, log: [], text: docText(a.tab, o, s) }; if (!d.text) d.text = docText(a.tab, o, s);
      if (a.tab === "policy" && !s.own && !a.file) { if (!s.int.zs) return out("Connect Zoho Sign first"); d.st = "Sent"; d.at = stamp(); s.docs.policy = d; hook("Zoho Sign", "request.sent", "Privacy policy"); return out(`Sent for signature${sim}`, [{ t: "policySigned" }, 1800]); }
      d.st = "Approved"; d.at = stamp(); d.by = a.by; d.log = [{ v: d.v, at: d.at, by: a.by, what: "Approved" }, ...d.log]; s.docs[a.tab] = d; keep(a.file, a.tab === "policy" ? "PRV-15" : "PRV-01"); evidence(a.tab === "policy" ? "PRV-15" : a.tab === "cctv" ? "PRV-12" : "PRV-01", `${DOCS.find(([k]) => k === a.tab)[1]} version ${d.v} approved${a.file ? ` · file ${a.file.name}` : ""}`, "Notices", a.by); return out("Approved. Proof filed.");
    }
    case "policySigned": { const d = s.docs.policy; if (d?.st !== "Sent") return out(); d.st = "Approved"; d.at = stamp(); d.log = [{ v: d.v, at: d.at, by: "Directors", what: "Signed" }, ...d.log]; hook("Zoho Sign", "request.completed", "Privacy policy"); evidence("PRV-15", `Privacy policy version ${d.v} signed${sim}`, "Zoho Sign"); return out("Policy signed. Proof filed."); }
    case "retain": s.retain = { rows: a.rows, at: stamp(), by: a.by }; evidence("PRV-09", `Retention periods approved for ${plural(a.rows.length, "kind")} of data`, "Retention", a.by); return out("Retention periods approved");
    /* requests */
    case "rqNew": { const r = { id: `DR-${200 + s.seq++}`, who: a.who, pid: a.pid, type: a.type, ch: a.ch, note: a.note, got: a.got, st: "Open" }; s.dsr.unshift(r); evidence("PRV-10", `${r.id} received: ${r.type.toLowerCase()} from ${r.who}`, "Requests", a.by); return out(`${r.id} saved. Reply by ${fmt(dueOn(r))}.`); }
    case "rqVerify": { const r = s.dsr.find((x) => x.id === a.id); if (r?.st !== "Open") return out(); if (a.how === "code" && (s.own || !s.int.wa)) return out("Connect WhatsApp first, or confirm identity yourself"); r.st = "Identity checked"; r.how = a.how === "code" ? `WhatsApp code${sim}` : a.note; if (a.how === "code") hook("WhatsApp", "code.verified", r.who); evidence("PRV-10", `${r.id} identity confirmed: ${r.how}`, "Requests", a.by); return out("Identity confirmed"); }
    case "rqDraft": { const r = s.dsr.find((x) => x.id === a.id); if (!r || !["Identity checked", "Response ready"].includes(r.st)) return out(); Object.assign(r, { st: "Response ready", outcome: a.outcome, reason: a.reason, items: a.items, fix: a.fix, reply: a.reply }); return out("Reply ready for approval"); }
    case "rqBack": { const r = s.dsr.find((x) => x.id === a.id); if (r?.st === "Response ready") r.st = "Identity checked"; return out(); }
    case "rqRefuseId": { const r = s.dsr.find((x) => x.id === a.id); if (r?.st !== "Open") return out(); Object.assign(r, { st: "Response ready", outcome: "Refused", reason: REFUSE[0] }); r.reply = replyText(r, o, s); return out("Refusal drafted for approval"); }
    case "rqClose": {
      const r = s.dsr.find((x) => x.id === a.id); if (r?.st !== "Response ready") return out(); r.st = "Closed"; r.closed = stamp(); r.by = a.by; r.reply = a.reply || r.reply; const p = P(r.pid);
      evidence("PRV-10", `${r.id} ${r.type.toLowerCase()} answered (${r.outcome.toLowerCase()})${s.own ? "" : sim}`, "Requests", a.by);
      if (r.outcome !== "Refused" && p) { if (["Erasure", "Withdraw consent"].includes(r.type) && p.offers !== "Not asked") { p.offers = "Withdrawn"; p.oAt = stamp(); p.oBy = r.id; } else if (["Erasure", "Withdraw consent"].includes(r.type)) { p.offers = "Withdrawn"; p.oAt = stamp(); p.oBy = r.id; } }
      const rm = (r.items || []).filter((x) => x.d === "Remove").map((x) => x.l.charAt(0).toLowerCase() + x.l.slice(1));
      if (r.outcome !== "Refused" && r.type === "Erasure" && rm.length) s.extra.push({ id: id("X"), c: "PRV-09", page: "requests", t: `Remove in Tally for ${r.who}: ${rm.join(", ")}`, sub: `From ${r.id} · also ask vendors to delete`, due: iso(addDays(new Date(), 7)), own: "Accounts" });
      if (r.outcome !== "Refused" && r.type === "Correction") s.extra.push({ id: id("X"), c: "PRV-14", page: "requests", t: `Correct in Tally for ${r.who}: ${r.fix || "details given"}`, sub: `From ${r.id}`, due: iso(addDays(new Date(), 3)), own: "Accounts" });
      return out(s.own ? "Closed. Proof filed." : `Reply sent${sim}. Proof filed.`);
    }
    /* vendors */
    case "vNew": s.env.push({ id: id("V"), n: a.n, p: a.p, g: a.g, st: "Draft", q: {} }); evidence("PRV-07", `Vendor added: ${a.n}`, "Vendors", a.by); return out(`${a.n} added`);
    case "vAsk": { const v = s.env.find((x) => x.id === a.id); if (v) { v.q[a.k] = a.v; if (VQ.every(([k]) => v.q[k] !== undefined)) evidence("PRV-07", `${v.n}: risk ${risk(v).toLowerCase()}`, "Vendors", a.by); } return out(); }
    case "vDrop": { const v = s.env.find((x) => x.id === a.id); if (v && v.st !== "Completed") { s.env = s.env.filter((x) => x.id !== a.id); evidence("PRV-07", `${v.n} removed: does not handle personal data for us`, "Vendors", a.by); } return out(); }
    case "vSend": { const v = s.env.find((x) => x.id === a.id); if (!v || v.st !== "Draft") return out(); if (!s.own && !s.int.zs) return out("Connect Zoho Sign first"); v.st = "Sent"; v.text = a.text; v.sent = iso(new Date()); evidence("PRV-07", `Agreement sent to ${v.n}${sim}`, s.own ? "Vendors" : "Zoho Sign", a.by); if (s.own) return out("Marked as sent. Attach the signed copy when it comes back."); hook("Zoho Sign", "request.sent", v.n); return out(`Agreement sent to ${v.n}${sim}`, [{ t: "vViewed", id: v.id }, 2500]); }
    case "vViewed": { const v = s.env.find((x) => x.id === a.id); if (v?.st !== "Sent" || s.own) return out(); v.st = "Viewed"; hook("Zoho Sign", "request.viewed", v.n); return out(); }
    case "vRemind": { const v = s.env.find((x) => x.id === a.id); if (!["Sent", "Viewed"].includes(v?.st)) return out(); v.rem = (v.rem || 0) + 1; hook(s.own ? "You" : "Zoho Sign", "request.reminded", v.n); return s.own ? out("Reminder noted") : out(`Reminder sent to ${v.n}${sim}`, [{ t: "vSigned", id: v.id }, 1800]); }
    case "vSigned": { const v = s.env.find((x) => x.id === a.id); if (!v || v.st === "Completed" || (s.own && !a.file)) return out(); v.st = "Completed"; v.signed = iso(new Date()); v.renew = iso(addDays(new Date(), 365)); keep(a.file, "PRV-07"); if (!s.own && !a.file) hook("Zoho Sign", "request.completed", v.n); evidence("PRV-07", `Agreement signed by ${v.n}${a.file ? ` · file ${a.file.name}` : sim}`, a.file ? "Vendors" : "Zoho Sign", a.by); return out(`${v.n} signed. Renewal set for ${fmt(v.renew)}.`); }
    /* tasks, risks, tests, files */
    case "work": s.work[a.key] = { ...s.work[a.key], ...(a.own ? { own: a.own } : {}), ...(a.due ? { due: a.due } : {}) }; return out("Saved");
    /* findings: a person's decision on one finding (confirm, not an issue, in progress, approve, proof) */
    case "fd": { const u = UCS[String(a.uc)]; if (!u || !a.id) return out(); s.fd ||= {}; const ctl = FD_CTL[a.uc] || "PRV-15";
      if (!a.st) { delete s.fd[a.id]; evidence(ctl, `${a.title || a.id}: decision undone`, "Findings", a.by); return out("Decision undone."); }
      if (a.st === "Not an issue" && !String(a.why || "").trim()) return out("Say why it is not an issue");
      if (a.st === "Fixed" && !proofOf(a)) return out("Add a note or a file as proof");
      s.fd[a.id] = { st: a.st, why: String(a.why || "").trim().slice(0, 300), proof: proofOf(a), by: a.by, at: stamp() }; keep(a.file, ctl);
      evidence(ctl, `${a.title || a.id}: ${a.st.toLowerCase()}${a.why ? ` (${String(a.why).trim().slice(0, 120)})` : ""}${proofOf(a) ? ` · ${proofOf(a)}` : ""}`, "Findings", a.by);
      return out({ Confirmed: "Confirmed. It now counts as verified.", "Not an issue": "Marked as not an issue. The reason is kept.", "In progress": "Marked in progress.", Approved: "Approved. Proof filed.", Fixed: "Proof filed.", Done: "Done. Proof filed." }[a.st] || "Saved."); }
    case "task": { const t = tasks(s).find((x) => x.id === a.id); if (!t || isAuto(a.id)) return out(); if (!proofOf(a)) return out("Add a note or a file as proof"); s.done[a.id] = { at: stamp(), by: a.by, proof: proofOf(a) }; keep(a.file, t.c); evidence(t.c, `${t.t}: ${proofOf(a)}`, "Task", a.by); return out("Done. Proof filed."); }
    case "undo": { const c = a.id.slice(0, 6); delete s.done[a.id]; delete s.run[c]; evidence(c, `Task opened again: ${tasks(s).find((x) => x.id === a.id)?.t}`, "Task", a.by); return out("Opened again"); }
    case "risk": { const r = s.risks.find((x) => x.id === a.id); if (!r) return out(); if (!proofOf(a)) return out("Add a note or a file as proof"); r.done = { at: stamp(), by: a.by, proof: proofOf(a) }; keep(a.file, "PRV-05"); evidence("PRV-05", `${r.t}: ${proofOf(a)}`, "Risk found in the books", a.by); return out("Risk closed. Proof filed."); }
    case "extraNew": s.extra.push({ id: id("X"), c: a.c || "PRV-15", t: a.title, due: a.due, own: a.own }); return out("Task added");
    case "extra": { const t = s.extra.find((x) => x.id === a.id); if (!t) return out(); if (!proofOf(a)) return out("Add a note or a file as proof"); t.done = { at: stamp(), by: a.by, proof: proofOf(a) }; keep(a.file, t.c); evidence(t.c, `${t.t}: ${proofOf(a)}`, "Task", a.by); return out("Done. Proof filed."); }
    case "test": {
      const c = LIB.find((x) => x.id === a.id); if (!c || !["Ready to test", "Failed test", "Tested"].includes(ctlStatus(s, c))) return out("Finish this control's tasks first");
      if (!(a.n > 0) || a.exc < 0 || a.exc > a.n || !a.note?.trim()) return out("Enter the sample size, exceptions and what you checked");
      s.run[a.id] = { res: a.exc > 0 ? "Fail" : "Pass", n: a.n, exc: a.exc, note: a.note, at: stamp(), day: iso(new Date()), by: a.by }; keep(a.file, a.id); evidence(a.id, `Control test ${a.exc > 0 ? "failed" : "passed"}: ${a.n} checked, ${plural(a.exc, "exception")}. ${a.note}${a.file ? ` · file ${a.file.name}` : ""}`, "Control test", a.by);
      if (a.exc > 0) s.extra.push({ id: id("X"), c: a.id, t: `Fix ${plural(a.exc, "exception")} in ${c.area.toLowerCase()}`, sub: `${a.id} test · ${a.note}`, due: iso(addDays(new Date(), 10)), own: c.own });
      return out(a.exc > 0 ? "Test failed. A fix task is in Do next." : "Test passed. Proof filed.");
    }
    case "file": keep(a.file, a.ctl); evidence(a.ctl, `File added: ${a.file.name}${a.note ? ` · ${a.note}` : ""}`, "Proof", a.by); return out("Proof filed");
    /* breach */
    case "incident": if (s.breach) s.past.unshift(s.breach); s.breach = { mode: a.mode, start: a.start, opened: Date.now(), what: a.what, data: a.data, impact: a.impact, who: a.who, cyber: !!a.cyber, aud: a.aud, s: {} }; evidence("PRV-08", `${a.mode === "real" ? "Incident" : "Breach drill"} opened: ${a.what}`, "Breach room", a.by); return out(a.mode === "real" ? "Incident opened. The clocks are running." : "Drill started. The clocks are running.");
    case "step": { const b = s.breach; if (!b || b.closed || !steps(s).some(([k]) => k === a.k)) return out(); if (!a.note?.trim()) return out("Write what was done"); b.s[a.k] = { ms: Date.now(), at: stamp(), by: a.by, note: a.note }; evidence("PRV-08", `${steps(s).find(([k]) => k === a.k)[1]}: ${a.note}`, "Breach room", a.by); return out("Step recorded"); }
    case "closeBreach": {
      const b = s.breach; if (!b || b.closed || !steps(s).every(([k]) => b.s[k])) return out("Finish every step first");
      const late = steps(s).filter(([k, , , h]) => h && b.s[k].ms - b.start > h * 36e5); b.closed = stamp(); b.late = late.map((x) => x[1]);
      if (b.mode === "drill") s.run["PRV-08"] = { res: late.length ? "Fail" : "Pass", n: 1, exc: late.length, note: late.length ? `Late: ${b.late.join(", ")}` : "All steps in time", at: stamp(), day: iso(new Date()), by: a.by };
      evidence("PRV-08", `${b.mode === "real" ? "Incident" : "Drill"} closed${late.length ? `; late: ${b.late.join(", ")}` : "; all reports in time"}`, "Breach room", a.by); return out(late.length ? "Closed, but a report was late." : "Closed. Proof filed.");
    }
    default: return out();
  }
}
// A contact saved before company details existed is carried into them.
const seedProf = (s, o) => { const p = startProf(o); if (s.info.saved) { if (p.officer) p.officerName = s.info.name; else p.officer = s.info.name; p.email = s.info.email || p.email; p.phone = s.info.wa || p.phone; } return p; };
// What "Reset" puts back on each page. For a company you scanned, real records (people told, requests, signatures, proof) are never reset.
export const RESETS = { findings: ["fd"], people: ["A", "ppl", "risks", "fd"], messages: ["ppl", "msgs", "docs", "campaign"], docs: ["lib"], site: ["scans"], requests: ["dsr"], breach: ["breach", "past"], vendors: ["env"], controls: ["done", "run", "retain", "files"], company: ["prof"], settings: ["int", "hooks", "info"] };
export const canReset = (s, page) => !!RESETS[page] && (!s.own || ["docs", "site", "company"].includes(page));
// Simulated replies still on their way when the page was closed are taken as received.
export function settle(rec, o) {
  let s = rec; if (!s.fd) s = { ...s, fd: {} }; if (!s.own && s.ppl.some((p, i) => !p.tb && o.people[i]?.tb)) s = { ...s, ppl: s.ppl.map((p, i) => (p.tb || !o.people[i]?.tb ? p : { ...p, tb: o.people[i].tb })) }; if (!s.lib || !s.prof || !s.scans) s = { ...s, lib: s.lib || {}, prof: s.prof || seedProf(s, o), scans: s.scans || [] };
  if (s.own) return s;
  s.msgs.filter((m) => m.ch === "whatsapp" && m.to.some((t) => t.st === "Sent")).forEach((m) => { s = apply(s, o, { t: "delivered", id: m.id }).s; });
  if (s.docs.policy?.st === "Sent") s = apply(s, o, { t: "policySigned" }).s;
  Object.keys(s.lib).filter((k) => s.lib[k].wait).forEach((k) => { s = apply(s, o, { t: "libSigned", id: k }).s; });
  return s;
}
// A saved record is used only if it has the current shape and still matches the company.
// Records saved before the document library get its empty parts in settle().
export const usable = (r, o) => !!(r && r.v === 2 && !!r.own === !!o.own && r.A && r.done && r.run && r.int && r.info && r.docs && r.work && ["ev", "hooks", "ppl", "env", "dsr", "msgs", "extra", "risks", "files", "past"].every((k) => Array.isArray(r[k]))
  && (o.own || (r.ppl.length === o.people.length && r.ppl.every((p, i) => p.n === o.people[i].n))));
