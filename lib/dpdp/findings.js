// DPDP findings: what a company's own records show, use case by use case (D01-D15, the P1 set of the use-case plan).
// Each finding carries a label (Verified, Potential risk, Evidence missing, Recommendation), the rows behind it, the law,
// what has been done, the next steps and an owner. Nothing here is a confirmed violation: before 13 May 2027 a gap is a readiness gap.
import { DEADLINE, TOLD, addDays, dueIn, dueOn, fmt, iso, people, plural, reach, risk } from "./model.js";

export const LABELS = ["Verified", "Potential risk", "Evidence missing", "Recommendation"];
export const LABEL_HELP = {
  "Verified": "The company's own records prove it.",
  "Potential risk": "A pattern points to it. A person must confirm it before it counts.",
  "Evidence missing": "The duty applies, but no proof was found.",
  "Recommendation": "Good practice or a draft to approve. Not a gap.",
};
const OTHER = "Up to ₹50 crore for other breaches of the Act or Rules";
const SECURITY = "Up to ₹250 crore for failing to take reasonable security safeguards";
// The P1 use cases: name, group, law, who usually owns the fix, and the day (from the start) it should be done by.
export const UCS = {
  D01: { name: "People and personal data in the books", group: "Know the data", law: "s.5 · s.8 · Rule 3", own: "Accounts", by: 4, pen: OTHER,
    why: "A notice, a reply to a request and security all start from knowing whose data the company holds and what it holds about them." },
  D05: { name: "Purpose and lawful basis", group: "Basis, notice and consent", law: "s.4 · s.6 · s.7", own: "Privacy contact", by: 10, pen: OTHER,
    why: "Data may be used only with consent or for a listed legitimate use, such as data given for a sale, a legal duty or employment. Offers need consent." },
  D06: { name: "People with no notice on record", group: "Basis, notice and consent", law: "s.5 · Rule 3", own: "Privacy contact", by: 12, pen: OTHER,
    why: "Each person must be told, in a standalone notice, what data is held, why, and how to withdraw consent, use their rights and complain." },
  D07: { name: "Offers without consent", group: "Basis, notice and consent", law: "s.6", own: "Marketing head", by: 21, pen: OTHER,
    why: "Offers and updates need consent for that purpose, and must stop as soon as someone withdraws it." },
  D09: { name: "Requests near the 90-day limit", group: "Accuracy and rights", law: "ss.11–14 · Rule 14", own: "Privacy contact", by: 0, pen: OTHER,
    why: "Requests and grievances must be answered within 90 days. After that the person can complain to the Data Protection Board." },
  D10: { name: "Published contact and request route", group: "Accuracy and rights", law: "s.8(9) · Rules 9, 14", own: "IT head", by: 6, pen: OTHER,
    why: "A contact for data questions and the way to make a request must be published prominently, and named in every notice." },
  D13: { name: "Logins and the edit log", group: "Security and access", law: "s.8(5) · Rule 6 · Companies (Accounts) Rules", own: "IT head", by: 30, pen: SECURITY,
    why: "Rule 6 asks for access control, a record of who accessed data and logs kept for a year. Companies must also keep an audit trail in their accounting software." },
  D15: { name: "Vendors handling personal data", group: "Vendors and transfers", law: "s.8(2) · s.8(5) · Rule 6", own: "Legal / Finance", by: 26, pen: SECURITY,
    why: "A vendor may process personal data only under a valid contract with security terms. The company stays responsible for what the vendor does." },
};
export const UC_ORDER = ["D01", "D05", "D06", "D07", "D09", "D10", "D13", "D15"];

const due = (s, uc) => iso(addDays(new Date(s.start), UCS[uc].by));
const list = (a, n = 3) => (a.length <= n ? a.join(", ") : `${a.slice(0, n).join(", ")} and ${a.length - n} more`);
const held = (p) => (p.tb?.held?.length ? p.tb.held : p.held || []);
const src = (o) => (o.own ? "Your Tally file" : "Tally");
const readNote = (o) => [o.tally?.ledgers && `${o.tally.ledgers} ledgers`, o.tally?.vouchers && `${o.tally.vouchers} vouchers`].filter(Boolean).join(", ");

// Every finding for one company record (s) and its company facts (o), most serious first.
export function findings(s, o, now = new Date()) {
  const F = [], L = reach(s), base = `${o.own ? "Your file" : src(o)}${readNote(o) ? `: ${readNote(o)}` : ""}${o.asof ? `, books to ${fmt(o.asof)}` : ""}`;
  const add = (uc, key, f) => F.push({ id: `${uc}-${key}`, uc, own: UCS[uc].own, due: due(s, uc), assess: base, looked: [], done: [], steps: [], ...f });

  /* D01 · who is a person, and what is held about them */
  const live = s.ppl.filter((p) => !p.gone);
  const firmPan = live.filter((p) => p.cls === "person" && p.tb?.id === "company");
  if (firmPan.length) add("D01", "firm-pan", { label: "Verified", sev: "medium", n: firmPan.length,
    title: `${plural(firmPan.length, "party", "parties")} counted as people have a company PAN or GSTIN in Tally`,
    issue: "These parties are counted as people, so they would get a privacy notice. Their PAN or GSTIN in Tally belongs to a company or firm, not to an individual.",
    ev: { head: ["Party", "Role", "In Tally", "Fields held"], rows: firmPan.map((p) => [p.n, p.k, "PAN or GSTIN of a company or firm", held(p).join(", ") || "none"]) },
    steps: ["Mark them as companies: they are not Data Principals.", "Keep the contact person's phone and email safe: those still belong to an individual."],
    act: { l: "Mark as companies", run: firmPan.map((p) => ({ t: "person", id: p.id, cls: "firm" })) } });
  const byName = live.filter((p) => p.cls === "person" && !p.tb?.id && /Proprietorship|Business name/i.test(p.kind || "") && !/^Decided by/.test(p.why || "") && !/PAN|employee|title/i.test(p.why || ""));
  if (byName.length) add("D01", "by-name", { label: "Potential risk", sev: "low", n: byName.length,
    title: `${plural(byName.length, "party", "parties")} counted as people from their names only`,
    issue: "Nothing in the books proves these parties are individuals. They may be proprietors, or businesses.",
    ev: { head: ["Party", "Role", "Why FlowIQ thinks so", "Fields held"], rows: byName.map((p) => [p.n, p.k, p.why || "Found by name", held(p).join(", ") || "none"]) },
    looked: ["A PAN or GSTIN on the ledger"], steps: ["Confirm each one as a person or a company.", "Add the PAN to the ledger in Tally where you have it."],
    act: { l: "Confirm as people", run: byName.map((p) => ({ t: "person", id: p.id, cls: "person" })) } });
  const doubt = live.filter((p) => p.cls === "doubt");
  if (doubt.length) add("D01", "doubt", { label: "Potential risk", sev: "medium", n: doubt.length,
    title: `${plural(doubt.length, "party", "parties")} may or may not be a person`,
    issue: "FlowIQ cannot tell from the books whether these are individuals. Until you decide, they get no notice.",
    ev: { head: ["Party", "Role", "Why it is unclear"], rows: doubt.map((p) => [p.n, p.k, p.why || p.kind]) },
    steps: ["Confirm each one as a person or a company."], act: { l: "Confirm", panel: { p: "confirm" } } });
  const verified = L.filter((p) => p.tb?.id === "person" || /PAN belongs to an individual/.test(p.why || ""));
  const counts = ["phone", "email", "address", "PAN", "GSTIN", "bank account"].map((k) => [k, L.filter((p) => held(p).includes(k) || (k === "PAN" && held(p).includes("PAN/GSTIN"))).length]).filter(([, v]) => v);
  if (L.length) add("D01", "map", { label: "Recommendation", sev: "low", n: L.length,
    title: `Personal data held about ${people(L.length)}: approve the data map`,
    issue: `${people(L.length)} are counted as Data Principals, ${verified.length} of them proven by an individual's PAN or GSTIN. The data map below is what every notice and reply will rely on.`,
    ev: { head: ["Field held", "People"], rows: counts.length ? counts.map(([k, v]) => [k, String(v)]) : [["Names only", String(L.length)]] },
    done: s.fd?.["D01-map"]?.st === "Approved" ? [`Data map approved by ${s.fd["D01-map"].by} on ${s.fd["D01-map"].at}`] : [],
    steps: ["Check the groups in People & data → Data map.", "Approve it. Scan again when new parties are added."], decide: "Approve", hideWhen: "Approved",
    act: { l: "Open the data map", panel: { go: "people" } } });

  /* D05 · purpose and lawful basis, from the data map */
  if (o.groups?.length) {
    const offers = s.A.marketing, onConsent = o.groups.some((g) => /consent/i.test(g[4] || "")) || L.some((p) => ["Agreed", "Asked", "Withdrawn", "Said no"].includes(p.offers));
    add("D05", "register", { label: "Recommendation", sev: "low", n: o.groups.length,
      title: `Approve the purpose and basis for ${plural(o.groups.length, "group")} of people`,
      issue: "Each kind of data needs a purpose and a lawful basis. FlowIQ has drafted them from the books; a person must approve them.",
      ev: { head: ["Who", "Personal data", "Used for", "Basis proposed"], rows: o.groups.map((g) => [g[0], g[2], g[3], g[4]]) },
      steps: ["Check each basis with your CA.", "Approve the register.", offers && !onConsent ? "Add offers and updates as a separate purpose on consent." : "Review it once a year or when a new use starts."].filter(Boolean),
      decide: "Approve", hideWhen: "Approved", act: { l: "Open the data map", panel: { go: "people" } } });
    if (offers && !onConsent) add("D05", "offers", { label: "Potential risk", sev: "medium",
      title: "Offers or updates are sent, but no group of people is on consent",
      issue: "The business sends marketing messages, yet every purpose in the data map rests on the sale or a legal duty. Offers need consent.",
      ev: { head: ["Answer or record", "What it shows"], rows: [["Marketing on WhatsApp, SMS or email", "Yes (People & data → Your business)"], ["Groups with consent as the basis", "None"]] },
      steps: ["List who gets offers.", "Ask them for consent before the next campaign."], act: { l: "Ask for consent", panel: { p: "send", kind: "consent" } } });
  }

  /* D06 · notices */
  const untold = L.filter((p) => !TOLD.includes(p.notice)), failed = L.filter((p) => p.notice === "Failed");
  if (untold.length) add("D06", "none", { label: "Evidence missing", sev: untold.length === L.length ? "high" : "medium", n: untold.length,
    title: `${untold.length} of ${people(L.length)} have no privacy notice on record`,
    issue: "No delivered notice of the current version is recorded for these people.",
    ev: { head: ["Person", "Role", "Notice", "Can reach by"], rows: untold.map((p) => [p.n, p.k, p.notice, [p.mob && "WhatsApp", p.em && "email"].filter(Boolean).join(", ") || (held(p).includes("phone") ? "phone in Tally" : "print")]) },
    looked: ["A delivery receipt, a read receipt or a signed copy for each person"],
    done: L.length - untold.length ? [`${L.length - untold.length} of ${people(L.length)} already told`] : [],
    steps: ["Approve the privacy notice (Documents).", "Send it by WhatsApp or email.", "Hand a printed copy to people with no phone or email, and record it."],
    act: { l: "Send privacy notice", panel: { p: "send", kind: "notice" } } });
  if (failed.length) add("D06", "failed", { label: "Verified", sev: "medium", n: failed.length,
    title: `${plural(failed.length, "notice")} could not be delivered`,
    issue: "The message to these people failed, so they have still not been told.",
    ev: { head: ["Person", "Role"], rows: failed.map((p) => [p.n, p.k]) },
    steps: ["Send again by email, or hand over a printed copy."], act: { l: "Send again", panel: { p: "send", kind: "notice", who: "failed", ch: "email" } } });

  /* D07 · consent for offers */
  if (s.A.marketing && L.length) {
    const agreed = L.filter((p) => p.offers === "Agreed"), asked = L.filter((p) => p.offers === "Asked"), gone = L.filter((p) => ["Withdrawn", "Said no"].includes(p.offers));
    if (!agreed.length && !asked.length) add("D07", "none", { label: "Evidence missing", sev: "medium", n: L.length,
      title: "Marketing is sent, but no one's consent is recorded",
      issue: "The business sends offers or updates, and the consent register is empty. Without a record, the company cannot prove consent.",
      ev: { head: ["Record", "Found"], rows: [["People asked for consent", "0"], ["People who agreed", "0"], ["People who withdrew", String(gone.length)]] },
      looked: ["A consent register entry with the wording, time and channel for each person"],
      steps: ["Ask for consent, purpose by purpose.", "Send offers only to people who agreed; filter every campaign list."],
      act: { l: "Ask for consent", panel: { p: "send", kind: "consent" } } });
    if (asked.length) add("D07", "asked", { label: "Recommendation", sev: "low", n: asked.length,
      title: `${people(asked.length)} asked for consent have not replied`,
      issue: "No reply is not consent. They must not get offers until they agree.",
      ev: { head: ["Person", "Role"], rows: asked.map((p) => [p.n, p.k]) }, steps: ["Leave them out of every campaign until they agree."], act: { l: "Get a checked campaign list", panel: { p: "campaign" } } });
    if (gone.length) add("D07", "stopped", { label: "Verified", sev: "low", n: gone.length,
      title: `${people(gone.length)} said no or withdrew consent`,
      issue: "Any list used for offers must leave them out, including lists kept outside FlowIQ.",
      ev: { head: ["Person", "Consent"], rows: gone.map((p) => [p.n, p.offers]) }, steps: ["Remove them from lists kept elsewhere (marketing tools, Excel)."], decide: "Done", hideWhen: "Done",
      act: { l: "Get a checked campaign list", panel: { p: "campaign" } } });
  }

  /* D09 · requests */
  s.dsr.filter((r) => r.st !== "Closed").forEach((r) => { const d = dueIn(r, now); if (d > 30) return;
    add("D09", r.id, { label: "Verified", sev: d < 0 ? "high" : d <= 14 ? "high" : "medium", due: dueOn(r), own: "Privacy contact",
      title: `${r.type} request from ${r.who} ${d < 0 ? `is ${plural(-d, "day")} past the 90-day limit` : `is due in ${plural(d, "day")}`}`,
      issue: `${r.who} asked on ${fmt(r.got)} (${r.ch}): "${r.note}". The reply is due by ${fmt(dueOn(r))}.`,
      ev: { head: ["Request", "Received", "Channel", "Stage", "Due"], rows: [[r.id, fmt(r.got), r.ch, r.st, fmt(dueOn(r))]] },
      done: r.st !== "Open" ? [`Stage reached: ${r.st}`] : [],
      steps: [r.st === "Open" ? "Check the person's identity." : "Prepare and approve the reply.", r.type === "Erasure" ? "Mask contact details; keep the accounting entries the law requires, and say why in the reply." : "Send the reply and record it."],
      act: { l: "Open the request", panel: { p: "request", id: r.id } } }); });

  /* D10 · contact and request route */
  if (!s.info.saved) add("D10", "contact", { label: "Evidence missing", sev: "high",
    title: "No privacy contact is named",
    issue: "Notices, replies and the website all need a contact for data questions. None is recorded.",
    ev: { head: ["Record", "Found"], rows: [["Privacy contact name", s.info.name ? "a draft, not confirmed" : "none"], ["Email", s.info.email ? "a draft, not confirmed" : "none"]] },
    steps: ["Name the privacy contact and their email.", "Publish them on the website and in every notice."], act: { l: "Add contact", panel: { p: "contact" } } });
  if (s.A.web) {
    const web = s.scans?.[0], need = ["R6", "R4", "R1", "R2", "N1"], bad = web ? web.checks.filter((c) => need.includes(c.id) && c.st === "fail") : [];
    if (!web) add("D10", "site", { label: "Evidence missing", sev: "medium",
      title: "The website has not been checked for the contact and request route",
      issue: "The business has a website, but no check of its privacy page, contact and request route is recorded.",
      ev: { head: ["Record", "Found"], rows: [["Website check", "none"]] }, steps: ["Run the website check.", "Fix what it lists and check again."], act: { l: "Run website check", panel: { go: "site" } } });
    else if (bad.length) add("D10", "site", { label: "Verified", sev: "medium", n: bad.length,
      title: `The website is missing ${plural(bad.length, "item")} on contact and rights`,
      issue: `The check of ${web.url} found gaps in how people can reach the company about their data.`,
      ev: { head: ["Check", "Result"], rows: bad.map((c) => [c.title, "Not found"]) }, done: [`Website scored ${web.score} of 100`],
      steps: ["Publish the contact and request page.", "Link it from the notice and the WhatsApp profile.", "Check again."], act: { l: "Open website check", panel: { go: "site" } } });
  }

  /* D13 · who can see and change records */
  const users = o.tally?.users || [];
  if (!users.length) add("D13", "users", { label: "Evidence missing", sev: "medium",
    title: "Tally records show no user names: who changed what cannot be traced",
    issue: "The entered-by and altered-by fields are blank in the data FlowIQ read. Tally security or the edit log may be off, or everyone may share one login.",
    ev: { head: ["Field in the Tally data", "Found"], rows: [["Entered by (vouchers and masters)", "blank"], ["Altered by", "blank"], ["Edit log setting", "not in the data"]] },
    looked: ["Named Tally users", "The edit log setting", "A record of the last access review"],
    steps: ["Give each person their own Tally login.", "Hide PAN and bank fields from staff who do not need them.", "Turn on the edit log and keep it.", "Review access every quarter and record it here."],
    decide: "Add proof", hideWhen: "Fixed", act: null });
  else {
    const generic = users.filter((u) => /^(admin|administrator|dev|deva|accounts?|user\d*|manager|owner|tally|data ?entry)$/i.test(u));
    if (generic.length || users.length === 1) add("D13", "users", { label: generic.length ? "Verified" : "Potential risk", sev: "medium", n: users.length,
      title: generic.length ? `Entries are made under shared logins: ${list(generic)}` : `Every entry is made under one login: ${users[0]}`,
      issue: "A login that several people use, or one login for everyone, means no one can tell who saw or changed a record.",
      ev: { head: ["Tally user", "Kind"], rows: users.map((u) => [u, generic.includes(u) ? "generic name" : "named"]) },
      looked: ["The edit log setting", "A record of the last access review"],
      steps: ["Give each person their own Tally login.", "Hide PAN and bank fields from staff who do not need them.", "Turn on the edit log and keep it.", "Review access every quarter and record it here."],
      decide: "Add proof", hideWhen: "Fixed", act: null });
  }
  /* D15 · vendors */
  s.env.filter((v) => v.st !== "Completed").forEach((v) => { const p = (o.procs || []).find((x) => x.n === v.n), r = risk(v), checked = r !== "Not checked";
    add("D15", v.id, { label: checked ? "Evidence missing" : "Potential risk", sev: r === "High" || /courier|software|security|payroll/i.test(v.p) ? "high" : "medium",
      title: checked ? `No signed agreement with ${v.n} (${r.toLowerCase()} risk)` : `${v.n} probably handles personal data, and no agreement is on file`,
      issue: `${v.n} (${v.p.toLowerCase()}) sees ${v.g.charAt(0).toLowerCase()}${v.g.slice(1)}. ${checked ? "The risk questions are answered, but no agreement is signed." : "Confirm what it sees by answering the risk questions."}`,
      ev: { head: ["Vendor", "What it does", "Personal data it sees", "In Tally", "Agreement"], rows: [[v.n, v.p, v.g, p?.bills ? `${plural(p.bills.n, "entry", "entries")}, ${fmt(p.bills.from)} to ${fmt(p.bills.to)}` : "expense ledger", v.st]] },
      looked: ["A signed processor agreement"], done: checked ? [`Risk questions answered: ${r}`] : [],
      steps: checked ? ["Send the processor agreement for signature.", "Remind until signed; renew every year."] : ["Answer the five risk questions.", "Send the processor agreement for signature."],
      act: { l: checked ? "Send agreement" : "Check vendor", panel: { p: "vendor", id: v.id } } }); });

  const rank = { high: 0, medium: 1, low: 2 };
  return F.map((f) => ({ ...f, dec: s.fd?.[f.id] || null }))
    .filter((f) => !(f.hideWhen && f.dec?.st === f.hideWhen))
    .sort((a, b) => UC_ORDER.indexOf(a.uc) - UC_ORDER.indexOf(b.uc) || rank[a.sev] - rank[b.sev]);
}

// Shown as a finding is now: a dismissed one sits apart; a confirmed potential risk counts as verified.
export const statusOf = (f) => (f.dec?.st === "Not an issue" ? "Dismissed" : f.dec?.st === "In progress" ? "In progress" : "Open");
export const labelOf = (f) => (f.label === "Potential risk" && f.dec?.st === "Confirmed" ? "Verified" : f.label);
export const openOnes = (L) => L.filter((f) => statusOf(f) !== "Dismissed");

// Findings that need a decision and have no other line in Do next (notices, requests, vendors, contact and unsure parties have one).
export const todo = (s, o, now = new Date()) => openOnes(findings(s, o, now))
  .filter((f) => ["D01", "D05", "D13"].includes(f.uc) && f.id !== "D01-doubt" && !f.dec && (f.label !== "Recommendation" || f.decide))
  .map((f) => ({ key: `F-${f.id}`, page: "findings", title: f.title, sub: `${f.uc} · ${UCS[f.uc].name} · ${labelOf(f)}`, due: f.due, own: f.own, act: "Open", panel: { p: "finding", id: f.id } }));

export const readiness = () => `Before ${fmt(DEADLINE)} these are readiness gaps, not breaches.`;
