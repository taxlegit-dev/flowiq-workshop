// Website DPDP readiness: the requirement list, and the rules that turn the AI's reading of a site into a checked record. No network or screen code here.
// Section and rule numbers live only here. The AI chooses a status for a requirement; it can never add one or change its legal reference.
//
// see "site": a website can show it.  see "internal": a website cannot show it, so the user answers `ask`.
// always: applies to every website that collects personal data.  noIsNA: answering No means the requirement does not apply.
export const AREAS = ["Privacy notice", "Consent", "People's rights", "Security", "Retention and sharing", "Children", "Governance"];
export const REQS = [
  { id: "N1", area: "Privacy notice", see: "site", always: true, high: true, ref: "s.5 · Rule 3", title: "A privacy notice is published and easy to find", look: "A privacy notice or policy linked from the homepage or footer.", ask: "Do you have a published privacy notice?" },
  { id: "N2", area: "Privacy notice", see: "site", always: true, ref: "Rule 3", title: "The notice is in clear, plain language and stands on its own", look: "The notice can be understood without reading the terms of use or other documents.", ask: "Is your privacy notice separate from your terms and easy to understand?" },
  { id: "N3", area: "Privacy notice", see: "site", always: true, high: true, ref: "s.5 · Rule 3", title: "The notice lists each kind of personal data collected", look: "An itemised description that matches the fields in the site's forms. A vague 'we may collect information' is partial at best.", ask: "Does your notice list every kind of personal data you collect?" },
  { id: "N4", area: "Privacy notice", see: "site", always: true, high: true, ref: "s.5 · Rule 3", title: "The notice gives the purpose for each kind of data", look: "Specific purposes, and the goods or services the data is used to provide.", ask: "Does your notice explain why you collect each kind of data?" },
  { id: "N5", area: "Privacy notice", see: "site", always: true, high: true, ref: "s.5(1)", title: "Notice is given at or before each form collects data", look: "A link to the notice, or the notice itself, beside every form that collects personal data.", ask: "Is the notice shown or linked at every form?" },
  { id: "N6", area: "Privacy notice", see: "site", always: true, ref: "s.5(3) · s.6(3)", title: "The notice can be read in English or an Indian language of choice", look: "An option to read the notice and consent request in languages of the Eighth Schedule as well as English.", ask: "Can people read the notice in an Indian language if they choose?" },
  { id: "C1", area: "Consent", see: "site", always: true, high: true, ref: "s.6(1)", title: "Consent is a clear, affirmative action", look: "An unticked checkbox or equivalent choice. Pre-ticked boxes and 'by using this site you agree' do not count.", ask: "Do people actively agree before you use their data?" },
  { id: "C2", area: "Consent", see: "site", high: true, ref: "s.6(1)", title: "Marketing consent is separate and optional", look: "Newsletter, offers, WhatsApp or SMS consent asked separately from the main request. Applies when the site takes contacts for marketing.", ask: "Is consent for marketing asked separately and left optional?" },
  { id: "C3", area: "Consent", see: "site", always: true, ref: "s.6(1)", title: "Forms ask only for data the purpose needs", look: "Compare the fields of each form with its stated purpose.", ask: "Have you removed form fields you do not need?" },
  { id: "C4", area: "Consent", see: "site", always: true, high: true, ref: "s.6(4) · Rule 3", title: "Consent can be withdrawn as easily as it was given", look: "A link or simple method to withdraw consent, described in the notice.", ask: "Can people withdraw consent as easily as they gave it?" },
  { id: "C5", area: "Consent", see: "site", ref: "s.4 · s.6", title: "Trackers that identify people run only after notice and consent", look: "Applies when analytics, advertising or similar trackers are found. Look for a cookie choice with a real option to refuse.", ask: "Do trackers wait until the visitor agrees?" },
  { id: "R1", area: "People's rights", see: "site", always: true, ref: "s.11 · Rule 14", title: "People are told how to see the data held about them", look: "A described way to ask for a summary of personal data and who it was shared with.", ask: "Do you tell people how to ask for their data?" },
  { id: "R2", area: "People's rights", see: "site", always: true, ref: "s.12 · Rule 14", title: "People are told how to correct or erase their data", look: "A described way to ask for correction, completion, updating and erasure.", ask: "Do you tell people how to correct or erase their data?" },
  { id: "R3", area: "People's rights", see: "site", always: true, ref: "s.14 · Rule 14", title: "People are told they can nominate someone", look: "Mention of the right to nominate a person to act on death or incapacity.", ask: "Do you tell people they can nominate someone to use their rights?" },
  { id: "R4", area: "People's rights", see: "site", always: true, high: true, ref: "s.13 · Rule 14", title: "A grievance route and response time are published", look: "How to raise a grievance and how soon it is answered, within 90 days.", ask: "Do you publish how to complain and how soon you reply?" },
  { id: "R5", area: "People's rights", see: "site", always: true, ref: "s.5(1) · Rule 3", title: "People are told how to complain to the Data Protection Board", look: "Mention of the Data Protection Board of India and how to complain to it.", ask: "Does your notice explain how to complain to the Data Protection Board?" },
  { id: "R6", area: "People's rights", see: "site", always: true, high: true, ref: "s.8(9) · Rule 9", title: "A contact for data questions is published", look: "Contact details of a person who can answer questions about personal data. A general enquiry address is partial.", ask: "Do you publish a contact for questions about personal data?" },
  { id: "S1", area: "Security", see: "site", always: true, high: true, ref: "s.8(5) · Rule 6", title: "Pages and forms use an encrypted connection", look: "Checked by FlowIQ from the page addresses.", ask: "Do all your pages use HTTPS?" },
  { id: "T1", area: "Retention and sharing", see: "site", always: true, ref: "s.8(7) · Rule 8", title: "The notice says how long data is kept", look: "Retention periods, or the rule used to decide when data is erased.", ask: "Does your notice say how long data is kept?" },
  { id: "V1", area: "Retention and sharing", see: "site", always: true, ref: "s.11(1)", title: "Recipients of personal data are named", look: "Payment gateways, analytics, hosting, couriers and others who receive the data. Compare with the third parties found on the site.", ask: "Do you keep and share a list of who receives personal data?" },
  { id: "X1", area: "Retention and sharing", see: "site", ref: "s.16 · Rule 15", title: "Transfers outside India are identified", look: "Applies when overseas services or offices are seen. Look for a statement about storage or access abroad.", ask: "Have you listed the personal data stored or accessed outside India?" },
  { id: "K1", area: "Children", see: "site", high: true, ref: "s.9(1) · Rule 10", title: "A parent's verifiable consent is taken for under-18s", look: "Applies when children are likely users or the site takes children's data.", ask: "Do you take verifiable parental consent before using a child's data?" },
  { id: "K2", area: "Children", see: "site", high: true, ref: "s.9(3)", title: "Children are not tracked or shown targeted ads", look: "Applies when children are likely users. Compare with the trackers found.", ask: "Have you switched off tracking and targeted ads for children?" },
  { id: "I1", area: "Consent", see: "internal", always: true, high: true, ref: "s.6(10)", title: "Consent records can be produced as proof", ask: "Do you keep a record of who agreed to what, and when?" },
  { id: "I2", area: "Retention and sharing", see: "internal", always: true, high: true, ref: "s.8(2)", title: "Every vendor that handles personal data is under contract", ask: "Do you have a signed data-processing contract with each vendor?" },
  { id: "I3", area: "Security", see: "internal", always: true, high: true, ref: "s.8(5) · Rule 6", title: "Access control, encryption or masking, and backups are in place", ask: "Are access limits, encryption or masking, and backups in place?" },
  { id: "I4", area: "Security", see: "internal", always: true, ref: "Rule 6 · Rule 8(3)", title: "Access and processing logs are kept for at least one year", ask: "Do you keep access and processing logs for at least one year?" },
  { id: "I5", area: "Security", see: "internal", always: true, high: true, ref: "s.8(6) · Rule 7", title: "A breach plan covers affected people and the Board", ask: "Do you have a plan to tell affected people without delay and send the Board full details within 72 hours?" },
  { id: "I6", area: "Retention and sharing", see: "internal", always: true, ref: "s.8(7) · Rule 8", title: "Data is actually erased when its purpose ends", ask: "Do you erase data once it is no longer needed, unless a law requires it?" },
  { id: "I7", area: "People's rights", see: "internal", always: true, ref: "ss.11–14 · Rule 14", title: "Requests are logged and answered in time", ask: "Do you log rights requests and answer grievances within 90 days?" },
  { id: "I8", area: "Governance", see: "internal", always: true, ref: "s.8(3)", title: "Data used for decisions or shared is accurate", ask: "Do you check that data is accurate before using it for decisions or sharing it?" },
  { id: "I9", area: "Governance", see: "internal", always: true, ref: "s.8(4)", title: "Someone is responsible and staff are trained", ask: "Is one person responsible for privacy, and are staff trained?" },
  { id: "I10", area: "Privacy notice", see: "internal", always: true, ref: "s.5(2)", title: "People whose data you already hold also receive the notice", ask: "Have you planned a notice to existing customers and contacts?" },
  { id: "I11", area: "Children", see: "internal", always: true, noIsNA: true, ref: "s.9(1) · Rule 11", title: "A lawful guardian's consent is verified where a person with disability has one", ask: "Could you hold data of people with a disability who act through a lawful guardian? If so, do you verify the guardian?", yes: "Yes, and we verify", no: "Does not apply" },
  { id: "I12", area: "Governance", see: "internal", always: true, noIsNA: true, ref: "s.10 · Rule 13", title: "Significant Data Fiduciary duties are met", ask: "Has the Government notified you as a Significant Data Fiduciary? If so, do you have a Data Protection Officer, an auditor and yearly assessments?", yes: "Yes, all in place", no: "Not notified" },
];
export const REQ = Object.fromEntries(REQS.map((r) => [r.id, r]));
export const STATUS = { missing: "Missing", partial: "Partly in place", confirm: "Needs your confirmation", met: "In place", na: "Does not apply" };
export const ANSWERS = ["yes", "no", "unsure"];
const AI_STATUS = { met: "met", partial: "partial", missing: "missing", unclear: "confirm" };

const cut = (v, n) => { const s = String(v ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };
export const norm = (s) => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

// Finds the page a quote was taken from. A quote that is on no page is not evidence.
export function findQuote(quote, pages, hint) {
  const q = norm(quote); if (q.length < 4) return null;
  const order = [...pages].sort((a, b) => (b.url === hint) - (a.url === hint));
  return order.find((p) => ` ${norm(p.block)} `.includes(` ${q} `)) || null;
}

// The AI's answer -> checked items, one per requirement, in our order.
export function check(ai, pages, facts) {
  const said = new Map((Array.isArray(ai?.items) ? ai.items : []).filter((x) => x && REQ[x.id]).map((x) => [x.id, x]));
  return REQS.map((r) => {
    const x = said.get(r.id) || {}, it = { id: r.id, st: "confirm", find: cut(x.finding, 320), fix: cut(x.fix, 320), quote: "", page: "" };
    if (r.id === "S1") {
      const bad = facts.insecure;
      return { ...it, st: bad.length ? "missing" : "met", find: bad.length ? `${bad.length} of the pages or forms checked do not use HTTPS.` : "Every page and form checked uses HTTPS.", fix: bad.length ? "Install a certificate and redirect every page and form to HTTPS." : "", page: bad[0] || pages[0]?.url || "" };
    }
    if (!r.always && x.applies === false) return { ...it, st: "na", fix: "" };
    if (r.see === "internal") return { ...it, find: it.find || "A website cannot show this." };
    it.st = AI_STATUS[x.status] || "confirm";
    const at = x.quote ? findQuote(x.quote, pages, x.page) : null;
    if (at) { it.quote = cut(x.quote, 240); it.page = at.url; }
    // "In place" and "partly" need words that are really on the site.
    else if (it.st === "met" || it.st === "partial") { it.st = "confirm"; it.find = "We could not match this to wording on the pages checked. Please confirm it."; }
    if (it.st === "confirm" && !it.find) it.find = "The pages checked do not settle this.";
    if (it.st === "met") it.fix = "";
    return it;
  });
}

// The user's answers settle only the items that were left for them to confirm. The AI's own findings are never overwritten.
export function answer(record, answers) {
  const items = record.items.map((it) => {
    const r = REQ[it.id], a = answers?.[it.id];
    if (!(it.st === "confirm" || it.ans) || !ANSWERS.includes(a)) return it;
    return { ...it, ans: a, st: a === "unsure" ? "confirm" : a === "yes" ? "met" : r.noIsNA ? "na" : "missing" };
  });
  return { ...record, items, sum: totals(items) };
}

// In place = met + half of partly, over everything that applies. Unconfirmed items count as not in place, so the score is never flattering.
export function totals(items) {
  const n = { met: 0, partial: 0, missing: 0, confirm: 0, na: 0 }; items.forEach((i) => { n[i.st]++; });
  const base = items.length - n.na;
  return { ...n, total: items.length, applies: base, score: base ? Math.round(((n.met + n.partial / 2) / base) * 100) : 0 };
}
const ORDER = { missing: 0, partial: 1, confirm: 2, met: 3, na: 4 };
export const ranked = (items) => [...items].sort((a, b) => ORDER[a.st] - ORDER[b.st] || (REQ[b.id].high ? 1 : 0) - (REQ[a.id].high ? 1 : 0));
export const firstFixes = (items, n = 5) => ranked(items).filter((i) => i.st === "missing" || i.st === "partial").slice(0, n);
export const fixOf = (it) => it.fix || (it.st === "missing" ? `Put this in place: ${REQ[it.id].title.charAt(0).toLowerCase()}${REQ[it.id].title.slice(1)}.` : "");

// The checklist as plain text, for one cell of the sheet.
export const asText = (record) => record.items.map((i) => `[${STATUS[i.st]}${i.ans ? ", user's answer" : ""}] ${REQ[i.id].title} (${REQ[i.id].ref})${i.st === "missing" || i.st === "partial" ? ` - ${fixOf(i)}` : ""}`).join("\n");

export function shareText(record, pdfUrl) {
  const s = record.sum, top = firstFixes(record.items, 3);
  return [`*DPDP readiness: ${record.host}*`, `${s.score}% in place. ${s.met} in place, ${s.partial} partly, ${s.missing} missing, ${s.confirm} to confirm.`,
    top.length ? `\nFix first:\n${top.map((i) => `- ${REQ[i.id].title}`).join("\n")}` : "", pdfUrl ? `\nFull checklist (PDF): ${pdfUrl}` : "", "\nA working guide, not legal advice."].filter(Boolean).join("\n");
}

// What people type -> a web address, or an error they can act on.
export function cleanUrl(v) {
  let s = String(v || "").trim(); if (!s) throw new Error("Enter your website address.");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
  let u; try { u = new URL(s); } catch { throw new Error("This does not look like a website address. Example: www.yourcompany.com"); }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/i.test(u.hostname) || s.length > 300) throw new Error("Enter a public website address. Example: www.yourcompany.com");
  u.hash = ""; return u.href;
}
