// FlowIQ Privacy (DPDP execution): the control library, the plan and every step a user can take.
// No screen code here. apply() takes a company's record and an action and returns the new record, the message to show and, when a
// reply comes back later (WhatsApp, Zoho Sign), the follow-up step. Messages, signatures and requests are simulated.
export const DEADLINE = "2027-05-13";
export const QUESTIONS = [
  ["customers", "Individual customers (B2C)"], ["web", "Website forms, chat or cookies"], ["marketing", "Marketing on WhatsApp, SMS or email"],
  ["cctv", "CCTV at store, office or factory"], ["vendors", "Outside vendors process personal data"], ["abroad", "Data stored or accessed outside India"],
  ["children", "Data of children under 18"],
];
// when(A): the control applies for these answers. tasks: what has to be done to put it in place.
export const LIB = [
  { id:"PRV-01", area:"Notice", risk:"Personal data collected without a clear, itemised notice", ref:"s.5 · Rule 3", ctl:"Notice for each group at or before collection — on WhatsApp, website and store — versioned, delivery logged", type:"Preventive", own:"Privacy contact", freq:"On every collection", ev:"Notice version + WhatsApp delivery log", when:A => true, tasks:["Approve notice texts for each group","Get WhatsApp notice template approved by Meta","Start delivery logging"]},
  { id:"PRV-02", area:"Consent", risk:"Consent missing, bundled with other terms, or hard to withdraw", ref:"s.6", ctl:"Separate consent per purpose with a one-tap reply; withdrawal by replying STOP; consent register", type:"Preventive", own:"Marketing head", freq:"Continuous", ev:"Consent register extract", when:A => A.customers || A.marketing || A.web, tasks:["Set up the consent register","Connect WhatsApp replies to the register"]},
  { id:"PRV-03", area:"Marketing", risk:"Messages sent to people who never agreed or opted out", ref:"s.6(4)–(6)", ctl:"Campaign lists filtered against the consent register before every send", type:"Preventive", own:"Marketing head", freq:"Every campaign", ev:"Campaign list vs register check", when:A => A.marketing, tasks:["Clean marketing lists against the consent register"]},
  { id:"PRV-04", area:"Children", risk:"Child's data processed without verifiable parental consent", ref:"s.9 · Rule 10", ctl:"Age gate and verifiable parental consent before processing", type:"Preventive", own:"Product head", freq:"On collection", ev:"Parental consent records", when:A => A.children, tasks:["Implement age gate and parental-consent flow"]},
  { id:"PRV-05", area:"Security", risk:"Personal data exposed through weak access or no encryption", ref:"s.8(5) · Rule 6", ctl:"Encryption or masking, role-based access, backups and continuity plan", type:"Preventive", own:"IT head", freq:"Quarterly review", ev:"Access review + encryption evidence", when:A => true, tasks:["Run access review on CRM, store and order systems","Confirm encryption and backups"]},
  { id:"PRV-06", area:"Security", risk:"No trail to investigate misuse or a breach", ref:"Rule 6 · Rule 8(3)", ctl:"Access and processing logs kept for at least one year and reviewed monthly", type:"Detective", own:"IT head", freq:"Monthly", ev:"Log retention setting + review record", when:A => true, tasks:["Set log retention to at least one year"]},
  { id:"PRV-07", area:"Processors", risk:"Vendor misuses or leaks data it processes for us", ref:"s.8(2)", ctl:"Data-processing agreement with each processor, signed on Zoho Sign", type:"Preventive", own:"Legal / Finance", freq:"On onboarding + annual", ev:"Signed agreement + Zoho Sign completion certificate", when:A => A.vendors, tasks:["List processors","Send data-processing agreements on Zoho Sign"]},
  { id:"PRV-08", area:"Breach", risk:"Breach not reported in time", ref:"s.8(6) · Rule 7", ctl:"Playbook: tell affected people without delay (WhatsApp + email); detailed report to the Board within 72 hours", type:"Corrective", own:"IT head + CFO", freq:"Annual drill", ev:"Drill record, messages sent, Board report", when:A => true, tasks:["Approve the breach playbook and WhatsApp breach template","Run a breach drill"]},
  { id:"PRV-09", area:"Retention", risk:"Data kept after its purpose ends", ref:"s.8(7) · Rule 8", ctl:"Retention schedule; erase when purpose ends unless another law needs it; erasure logged", type:"Preventive", own:"IT head", freq:"Monthly erasure run", ev:"Erasure log", when:A => true, tasks:["Approve the retention schedule","Schedule the monthly erasure run"]},
  { id:"PRV-10", area:"Rights", risk:"Requests to access, correct or erase are missed or late", ref:"ss.11–14 · Rule 14", ctl:"Requests taken on WhatsApp, website and email; identity check; reply within 90 days", type:"Preventive", own:"Privacy contact", freq:"Continuous", ev:"Request log with response dates", when:A => true, tasks:["Publish the request channels (WhatsApp keyword, web form, email)"]},
  { id:"PRV-11", area:"Contact", risk:"People do not know whom to contact about their data", ref:"s.8(9) · Rule 9", ctl:"Privacy contact published on website, notices and WhatsApp profile", type:"Preventive", own:"Management", freq:"On change", ev:"Website page + notice text", when:A => true, tasks:["Name the privacy contact and publish details"]},
  { id:"PRV-12", area:"CCTV", risk:"Recording without notice; footage kept or viewed freely", ref:"s.5 · s.8(5)", ctl:"Signage at cameras; footage deleted on a fixed cycle; viewing logged", type:"Preventive", own:"Admin head", freq:"Monthly", ev:"Signage photos + DVR retention setting", when:A => A.cctv, tasks:["Put up CCTV notices and set footage retention"]},
  { id:"PRV-13", area:"Transfers", risk:"Data sent to a country the Government restricts", ref:"s.16 · Rule 15", ctl:"Register of overseas storage and access, checked against any notified restrictions", type:"Detective", own:"IT head", freq:"Half-yearly", ev:"Transfer register", when:A => A.abroad, tasks:["Build the overseas transfer register"]},
  { id:"PRV-14", area:"Accuracy", risk:"Wrong customer data used for decisions or shared", ref:"s.8(3)", ctl:"Customers can update details by WhatsApp; corrections logged", type:"Detective", own:"Customer service", freq:"Continuous", ev:"Correction log", when:A => A.customers, tasks:["Enable the 'update my details' WhatsApp flow"]},
  { id:"PRV-15", area:"Governance", risk:"No one accountable; policy not approved", ref:"s.8(1)", ctl:"Privacy policy approved by the board and signed on Zoho Sign; staff trained yearly", type:"Preventive", own:"Management", freq:"Annual", ev:"Signed board approval + training record", when:A => true, tasks:["Board approves the privacy policy on Zoho Sign","Run staff privacy training"]}];
export const PHASES = [["Discover & map", "2027-01-31"], ["Notices & consent", "2027-03-15"], ["Rights, processors & breach", "2027-04-15"], ["Test & evidence", "2027-05-10"]];
export const NAV = [
  ["", "all", "All companies", "building"], ["", "setup", "Tally answers", "sliders"], ["", "home", "Readiness", "grid"],
  ["Build", "map", "Data map", "layers"], ["Build", "rcm", "Risk & control matrix", "table"], ["Build", "check", "Checklist", "checkc"],
  ["Run", "consent", "Notice & consent", "chat"], ["Run", "docs", "Notices & policy", "file"], ["Run", "rights", "Rights requests", "inbox"],
  ["Run", "breach", "Breach drill", "alert"], ["Run", "vendors", "Processor agreements", "wallet"], ["Run", "evidence", "Evidence", "shield"],
  ["Connect", "int", "WhatsApp & Zoho Sign", "sync"],
].map(([group, id, label, icon]) => ({ group, id, label, icon }));
export const PLAYBOOK = [
  "Contain: disable the account, reset access, keep the logs", "Assess: what data, how many people, likely impact",
  "Tell affected customers without delay on WhatsApp and email: what happened, likely impact, what we are doing, what they should do, whom to contact",
  "Board: initial intimation without delay; detailed report within 72 hours", "Record and learn: root cause, fixes, evidence",
];
export const drillSteps = (o) => [
  ["contain", "Contain the incident", "IT head"], ["assess", "Assess data and people affected", "IT head"], ["people", `Notify ${o.affected} on WhatsApp + email`, "Customer service"],
  ["board1", "Initial intimation to the Board", "CFO"], ["board2", "Detailed report to the Board", "CFO"], ["lessons", "Root cause and fixes recorded", "IT head"],
];
export const WA_TEMPLATES = [["privacy_notice_v1", "Utility"], ["consent_offers_v1", "Marketing"], ["request_otp_v1", "Authentication"], ["request_reply_v1", "Utility"], ["breach_alert_v1", "Utility"]];

/* ---- dates and small helpers */
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const iso = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
export const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const stamp = () => new Date().toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const daysLeft = (now = new Date()) => Math.max(0, Math.ceil((new Date(`${DEADLINE}T00:00:00`) - now) / 864e5));
export const RIGHTS_DAYS = 90;
export const dueOn = (r) => addDays(`${r.got}T00:00:00`, RIGHTS_DAYS);
export const dueIn = (r, now = new Date()) => Math.ceil((dueOn(r) - now) / 864e5);
export const plainName = (o) => o.name.replace(/ \(Housing Society\)/, "");
export const shortName = (o) => plainName(o).replace(/ & Home| & Industrial| & Valves/, "");
const site = (o) => `${o.name.split(" ")[0].toLowerCase()}.example`;
export const mail = (o) => `privacy@${site(o)}`;
const mark = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); };

/* ---- one company's record */
export function fresh(o, now = new Date()) {
  return {
    A: { ...o.A }, done: {}, run: {}, int: { wa: false, zs: false }, hooks: [], breach: null, polSigned: false,
    ev: [{ at: stamp(), ctl: "PRV-15", item: `DPDP programme generated from Tally: ${o.tally.ledgers ? `${o.tally.ledgers} ledgers, ` : ""}${o.tally.vouchers} vouchers read`, src: "FlowIQ · Tally", h: mark(o.key) }],
    ppl: o.people.map((p) => ({ n: p.n, k: p.k, kind: p.kind, notice: "Not sent", offers: "Not asked" })),
    dsr: o.dsr.map(({ ago, ...r }, i) => ({ ...r, got: iso(addDays(now, -ago)), st: i === 2 ? "Identity checked" : "Open" })),
    env: o.procs.map((p, i) => ({ n: p.n, p: p.role, g: p.data, st: "Draft", id: `ZS-${52310 + i * 7 + o.name.length}` })),
  };
}
const phaseOf = (a) => (/Notice|Consent|Marketing|Children|Contact|CCTV/.test(a) ? 1 : /Processors|Breach|Rights|Transfers|Accuracy/.test(a) ? 2 : /Security|Retention/.test(a) ? 3 : 0);
export const controls = (s) => LIB.filter((c) => c.when(s.A));
export const tasks = (s) => controls(s).flatMap((c) => c.tasks.map((t, i) => ({ id: `${c.id}-${i + 1}`, c: c.id, t, ph: c.id === "PRV-15" && i === 0 ? 0 : phaseOf(c.area), own: c.own })));
export function ctlStatus(s, c) {
  const d = c.tasks.filter((_, i) => s.done[`${c.id}-${i + 1}`]).length;
  return s.run[c.id] ? "Tested" : d === c.tasks.length ? "Implemented" : d ? "In progress" : "Designed";
}
// Counts shown on the readiness page, the portfolio and the menu.
export function summary(s) {
  const T = tasks(s), C = controls(s), done = T.filter((t) => s.done[t.id]).length, open = s.dsr.filter((r) => r.st !== "Closed");
  return {
    tasks: T.length, done, pct: Math.round((done / Math.max(1, T.length)) * 100), controls: C.length, placed: C.filter((c) => ["Implemented", "Tested"].includes(ctlStatus(s, c))).length,
    read: s.ppl.filter((p) => p.notice === "Read").length, unsent: s.ppl.filter((p) => p.notice === "Not sent").length, agreed: s.ppl.filter((p) => p.offers === "Agreed").length,
    open: open.length, due30: open.filter((r) => dueIn(r) < 30).length, closed: s.dsr.length - open.length, unsigned: s.env.filter((e) => e.st !== "Completed").length,
    toConnect: (s.int.wa ? 0 : 1) + (s.int.zs ? 0 : 1),
  };
}

/* ---- texts */
export const waNotice = (o, who) => (o.soc
  ? `Hi ${who}, ${shortName(o)} managing committee here. We keep your name, flat number, phone and dues to run the society's accounts and send you bills and notices. Read our privacy notice: ${site(o)}/privacy\n\nMay we add you to the residents' WhatsApp group for society updates?`
  : `Hi ${who}, ${shortName(o)} here. We keep your name, phone, address, GST/PAN and transactions to run our business with you and meet tax law. Read our privacy notice: ${site(o)}/privacy\n\nWould you also like product updates and offers on WhatsApp?`);
export const waBreach = (o, start) => `Dear ${o.soc ? "resident" : "customer"}, on ${fmt(start)} we found that ${o.breach.charAt(0).toLowerCase()}${o.breach.slice(1)}. Your name and contact details may have been seen. No payment details were involved. We have contained it. Please ignore calls asking for OTPs or payment. Questions: reply HELP or write to ${mail(o)}.`;
export const docTabs = (o, s) => [["cust", o.soc ? "Members" : "Customers & vendors"], ["web", "Website"], ["cctv", "CCTV"], ["policy", "Privacy policy"]].filter(([k]) => (k === "cctv" ? s.A.cctv : k === "web" ? s.A.web : true));
export function docOf(o, tab) {
  const nm = plainName(o);
  return {
    cust: [`Privacy notice for ${o.soc ? "members and residents" : "customers and vendors"}`, [
      ["Who we are", `${nm} decides how your personal data is used. Privacy contact: ${mail(o)} · WhatsApp +91 ••••• •••••`],
      ["What we collect", o.soc ? "Name, flat number, phone, family members registered with the society, dues and payment history." : "Name, phone, address, GSTIN/PAN of proprietors, orders and payment history."],
      ["Why", o.soc ? "To bill maintenance, collect dues, send notices and keep the society's accounts. Residents' WhatsApp group only if you agree." : "To supply and invoice you, collect payments and keep tax records. Product updates only if you say yes."],
      ["Who we share it with", `Vendors who work for us: ${o.procs.slice(0, 4).map((p) => p.n).join(", ")}; tax authorities when law requires.`],
      ["How long", "Tax records as long as the law requires; offers until you withdraw."],
      ["Your rights", "Ask what we hold, correct it, erase it, withdraw consent, nominate someone, or raise a grievance — WhatsApp the word PRIVACY or write to us. We respond within 90 days."],
      ["Complaints", "If not satisfied, you may complain to the Data Protection Board of India."]]],
    web: ["Website consent banner and form", [["Banner", "We use cookies to understand how visitors use our site. [Accept analytics] [Reject] [Choose]"], ["Enquiry form", "☐ Contact me about this enquiry.  ☐ Send me offers on WhatsApp (optional)."]]],
    cctv: ["CCTV notice (signage)", [["Sign text", `This area is under CCTV for safety and security. Footage is kept for 30 days unless needed for an incident. Contact: ${mail(o)}`]]],
    policy: ["Privacy policy (board approval)", [["Scope", "All personal data handled by the company, its staff and processors."], ["Accountability", "Privacy contact named; controls in the DPDP risk and control matrix; yearly review."], ["Approval", "Approved by the board of directors and signed on Zoho Sign."]]],
  }[tab];
}

/* ---- actions */
export function apply(rec, o, a) {
  const s = structuredClone(rec);
  const evidence = (ctl, item, src) => s.ev.unshift({ at: stamp(), ctl, item, src, h: mark(ctl + item + Date.now()) });
  const hook = (src, ev, detail) => s.hooks.unshift({ at: stamp(), src, ev, detail });
  const out = (say, then) => ({ s, say, then });
  switch (a.t) {
    case "answer": s.A[a.k] = !s.A[a.k]; return out();
    case "generate": evidence("PRV-15", "DPDP programme regenerated with updated answers", "FlowIQ"); return out(`Programme generated: ${controls(s).length} controls and ${tasks(s).length} tasks`);
    case "task": {
      const t = tasks(s).find((x) => x.id === a.id); if (!t) return out();
      if (a.on) { s.done[a.id] = true; evidence(t.c, `Task done: ${t.t}`, "Checklist"); } else { delete s.done[a.id]; delete s.run[t.c]; }
      return out();
    }
    case "test": {
      const c = LIB.find((x) => x.id === a.id); if (!c || ctlStatus(s, c) !== "Implemented") return out();
      s.run[a.id] = true; evidence(a.id, "Control tested: operating effectively", "FlowIQ Controls"); return out(`${a.id} tested. Evidence logged.`);
    }
    case "connectWa": s.int.wa = true; hook("WhatsApp", "account.connected", "WABA verified; 5 templates submitted and approved"); evidence("PRV-01", "WhatsApp notice template privacy_notice_v1 approved", "WhatsApp"); return out("WhatsApp connected. Templates approved.");
    case "connectZs": s.int.zs = true; hook("Zoho Sign", "oauth.connected", "Account linked; webhook registered"); return out("Zoho Sign connected");
    case "send": {
      if (!s.int.wa) return out("Connect WhatsApp first");
      const L = s.ppl.filter((p) => p.notice === "Not sent"); if (!L.length) return out();
      L.forEach((p) => { p.notice = "Delivered"; p.offers = "Asked"; hook("WhatsApp", "message.delivered", `privacy_notice_v1 → ${p.n}`); });
      return out(`Notice sent to ${plural(L.length, "person").replace("persons", "people")} on WhatsApp`, [{ t: "replies" }, 1700]);
    }
    case "replies": {
      const L = s.ppl.filter((p) => p.notice === "Delivered"), what = o.soc ? "the residents' group" : "updates"; if (!L.length) return out();
      L.forEach((p, i) => {
        p.notice = "Read"; if (i % 3 === 2) return;
        p.offers = i % 2 ? "Declined" : "Agreed"; const yes = p.offers === "Agreed";
        hook("WhatsApp", "button.reply", `${p.n}: ${yes ? (o.soc ? "Yes, add me" : "Yes, send updates") : "No thanks"}`);
        evidence(yes ? "PRV-02" : "PRV-01", `${p.n} ${yes ? `gave consent for ${what}` : `read the notice and declined ${what}`}`, "WhatsApp");
      });
      return out("Replies coming in. Consent register updated.");
    }
    case "stop": {
      const p = s.ppl[a.i]; if (!p || p.offers !== "Agreed") return out();
      p.offers = "Withdrawn"; hook("WhatsApp", "message.received", `${p.n}: STOP`);
      evidence("PRV-02", `${p.n} withdrew consent for ${o.soc ? "the residents' group" : "updates"} (replied STOP); removed from the list`, "WhatsApp + consent register"); return out(`${p.n} replied STOP. Removed at once.`);
    }
    case "right": {
      const r = s.dsr.find((x) => x.id === a.id); if (!r) return out();
      if (a.k !== "draft" && !s.int.wa) return out("Connect WhatsApp first");
      if (a.k === "verify" && r.st === "Open") { r.st = "Identity checked"; hook("WhatsApp", "template.sent", `request_otp_v1 → ${r.who}`); evidence("PRV-10", `${r.id} identity verified by WhatsApp OTP`, "WhatsApp"); return out(`${r.id}: identity verified`); }
      if (a.k === "draft" && r.st === "Identity checked") { r.st = "Response ready"; return out("Data gathered from CRM, Tally and order system. Reply drafted for approval."); }
      if (a.k === "close" && r.st === "Response ready") { r.st = "Closed"; hook("WhatsApp", "template.sent", `request_reply_v1 → ${r.who}`); evidence("PRV-10", `${r.id} ${r.type.toLowerCase()} request answered on ${r.ch}`, "Rights inbox"); return out("Reply approved and sent"); }
      return out();
    }
    case "sign": {
      const v = s.env.find((x) => x.id === a.id); if (!v || v.st !== "Draft") return out(); if (!s.int.zs) return out("Connect Zoho Sign first");
      v.st = "Sent"; hook("Zoho Sign", "request.sent", `${v.id} → ${v.n}`); return out(`Agreement sent to ${v.n} on Zoho Sign`, [{ t: "viewed", id: v.id }, 1200]);
    }
    case "viewed": { const v = s.env.find((x) => x.id === a.id); if (v?.st !== "Sent") return out(); v.st = "Viewed"; hook("Zoho Sign", "request.viewed", v.id); return out("", [{ t: "signed", id: v.id }, 1400]); }
    case "signed": {
      const v = s.env.find((x) => x.id === a.id); if (!v || !["Sent", "Viewed"].includes(v.st)) return out();
      v.st = "Completed"; hook("Zoho Sign", "request.completed", `${v.id} · certificate downloaded`); evidence("PRV-07", `Data-processing agreement signed with ${v.n} (${v.id})`, "Zoho Sign"); return out(`${v.n} signed. Certificate filed.`);
    }
    case "policy": if (!s.int.zs) return out("Connect Zoho Sign first"); if (s.polSigned) return out(); s.polSigned = "sent"; hook("Zoho Sign", "request.sent", "Privacy policy → 3 directors"); return out("Sent to directors on Zoho Sign", [{ t: "policySigned" }, 2000]);
    case "policySigned": if (s.polSigned !== "sent") return out(); s.polSigned = true; hook("Zoho Sign", "request.completed", "Privacy policy approved by board"); evidence("PRV-15", "Privacy policy approved and signed by the board", "Zoho Sign"); return out("Board approval signed and filed as evidence");
    case "drill": s.breach = { start: Date.now(), s: {} }; evidence("PRV-08", "Breach drill started", "Breach playbook"); return out();
    case "step": if (!s.breach || s.breach.closed) return out(); if (a.on) { s.breach.s[a.k] = stamp(); if (a.k === "people" && s.int.wa) hook("WhatsApp", "broadcast.sent", `breach_alert_v1 → ${o.affected}`); } else delete s.breach.s[a.k]; return out();
    case "closeDrill": {
      if (!s.breach || s.breach.closed || !drillSteps(o).every(([k]) => s.breach.s[k])) return out();
      const inTime = Date.now() - s.breach.start <= 72 * 36e5; s.breach.closed = true;
      if (inTime) s.run["PRV-08"] = true;
      evidence("PRV-08", inTime ? "Breach drill completed within 72 hours" : "Breach drill completed after the 72-hour limit", "Breach playbook"); return out(inTime ? "Drill closed. Evidence logged." : "Drill closed after the 72-hour limit. Run it again to pass.");
    }
    default: return out();
  }
}
// Replies still on their way when the page was closed are taken as received.
export function settle(rec, o) {
  let s = rec;
  if (s.ppl.some((p) => p.notice === "Delivered")) s = apply(s, o, { t: "replies" }).s;
  s.env.filter((v) => ["Sent", "Viewed"].includes(v.st)).forEach((v) => { s = apply(s, o, { t: "signed", id: v.id }).s; });
  if (s.polSigned === "sent") s = apply(s, o, { t: "policySigned" }).s;
  return s;
}
// A saved record is used only if it still matches the company's people, vendors and requests.
const same = (a, b, k) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x?.[k] === b[i][k]);
export const usable = (rec, o) => !!(rec && rec.A && rec.done && rec.run && rec.int && Array.isArray(rec.ev) && Array.isArray(rec.hooks)
  && same(rec.ppl, o.people, "n") && same(rec.env, o.procs, "n") && same(rec.dsr, o.dsr, "id"));
