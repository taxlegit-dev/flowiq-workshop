// FlowIQ Privacy: the document library. 29 DPDP documents for customers, vendors, employees, the website and the company, filled in from the books,
// the answers and the company details. body() gives [heading, html] pairs: every value that comes from a person or a file goes through esc().
// The wording follows the approved design. It is a draft for legal review, not legal advice.
import { fmt, plainName } from "./texts.js";
import { EXTRA } from "./samples.js";

export const AUD = [["cust", "Customers"], ["vend", "Vendors"], ["emp", "Employees"], ["web", "Website"], ["gov", "Company"]];
export const audLabel = (k, o) => (k === "cust" && o.soc ? "Members & residents" : AUD.find(([a]) => a === k)[1]);
export const PF = [["legal", "Legal name"], ["kind", "Type of entity"], ["addr", "Registered address"], ["reg", "CIN / registration no."], ["web", "Website"], ["email", "Privacy email"], ["officer", "Grievance officer (designation)"], ["officerName", "Grievance officer (name)"], ["phone", "Privacy phone / WhatsApp"], ["host", "Where data is stored"], ["eff", "Effective date"]];
export const isOptional = (s, k) => k === "phone" || k === "kind" || (k === "web" && !s.A.web);
export const missing = (s) => PF.filter(([k]) => !s.prof[k] && !isOptional(s, k));
export const DONE_WORD = { "Zoho Sign": "Signed", WhatsApp: "Sent", Website: "Published", Signage: "Displayed", Paper: "Signed", Email: "Sent", Board: "Signed", Internal: "Done" };
export const NEXT_STEP = { "Zoho Sign": "Send on Zoho Sign", WhatsApp: "Send on WhatsApp", Website: "Mark as published", Signage: "Mark as displayed", Paper: "Mark as signed", Email: "Mark as sent", Board: "Send for approval on Zoho Sign", Internal: "Mark as done" };
export const DOCCTL = {C1:"PRV-01", C2:"PRV-02", C3:"PRV-02", C4:"PRV-10", C5:"PRV-04", C6:"PRV-14", C7:"PRV-01", V1:"PRV-07", V2:"PRV-07", V3:"PRV-09", V4:"PRV-01", V5:"PRV-05", E1:"PRV-01", E2:"PRV-02", E3:"PRV-05", E4:"PRV-14", E5:"PRV-05", E6:"PRV-01", W1:"PRV-01", W2:"PRV-02", W3:"PRV-02", W4:"PRV-11", G1:"PRV-15", G2:"PRV-09", G3:"PRV-08", G4:"PRV-11", G5:"PRV-12", G6:"PRV-15", G7:"PRV-15"};
// Documents of the library that finish a checklist task when they go out.
export const CLOSES = { C4: "PRV-10-1", G3: "PRV-08-1", G6: "PRV-15-2" };
const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// What the books say beyond the people: employees, tenants, a sample web page. For a scanned file it is worked out from the ledgers.
export const extra = (o) => (o.own ? { emp: { has: !!o.staff, signals: ["Employee ledgers in your file"], pfesi: false, data: ["Name, address, phone, email and emergency contact", "Bank account for salary", "Attendance and leave records", "Salary and deduction records (amounts stay with payroll)"], shares: [], agency: [] }, prof: { legal: o.name, kind: o.soc ? "Housing society" : "", addr: "", reg: "", web: "", email: "", officer: "", officerName: "", phone: "", host: "", eff: "2027-04-01" }, src: { legal: "From your file" }, site: null } : EXTRA[o.key]);
export const startProf = (o) => ({ ...extra(o).prof });

// How long each kind of data is kept: the periods the company approved, or these starting points.
export function keepRows(o, s) {
  if (s.retain?.rows) return s.retain.rows;
  const r = [
    [o.soc ? "Member and flat records, dues and receipts" : "Customer and vendor ledgers, invoices, payments", "8 years from the end of the financial year (books of account, GST)", "Law"],
    ["Marketing / WhatsApp consent and its withdrawal", "While consent lasts; proof of consent kept for 8 years", "Consent"],
    ["Rights requests and grievances", "3 years after closure", "Accountability"],
    ["Access and security logs of systems holding personal data", "At least 1 year (Rule 6(1)(e), Rule 8(3))", "Law"]];
  if (extra(o).emp.has) r.push(["Employee records, payroll, PF/ESI papers", "During employment and 8 years after exit, or longer where a labour law requires", "Law"], ["Job applications not selected", "6 months, then deleted", "Purpose over"]);
  if (s.A.cctv) r.push(["CCTV footage", "30 days, unless kept for an incident", "Safety"]);
  if (o.soc) r.push(["Visitor and vehicle logs", "90 days", "Safety"], ["Tenant registration and police verification", "While the tenancy lasts and 1 year after", "Bye-laws / police"]);
  if (s.A.web) r.push(["Website analytics", "14 months, only with cookie consent", "Consent"]);
  return r.map(([l, keep, why]) => ({ l, keep, why }));
}

// The documents this company needs, in order. Vendors, answers and details are read from the record, so a change shows in all of them at once.
export function library(o, s) {
  const X = extra(o), co = { ...o, emp: X.emp, tenant: X.tenant, people: s.ppl.filter((p) => p.cls !== "firm" && !p.gone), procs: s.env.map((v) => ({ n: v.n, role: v.p, data: v.g })) };
  if (o.own) co.emp = { ...X.emp, agency: co.procs.filter((p) => /Security|Facility/.test(p.role)).map((p) => p.n) };
  const O = () => co, S = { A: s.A, prof: s.prof, dv: 0 };
  const F = (k, label) => { const v = S.prof[k]; return v ? `<b class="fv">${esc(k === "eff" ? fmt(v) : v)}</b>` : `<mark class="tc">[${esc(label || PF.find((p) => p[0] === k)[1])}]</mark>`; };
  const NM = () => F("legal");
  const contactLine = () => `${F("officer")}${S.prof.officerName ? ` (${esc(S.prof.officerName)})` : ""}, ${F("email")}${S.prof.phone ? `, ${esc(S.prof.phone)}` : ""}`;
  const ul = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  const tbl = (h, r) => `<table class="dt"><thead><tr>${h.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${r.map((c) => `<tr>${c.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const sigs = (a, b) => `<div class="sig"><div>${a}</div><div>${b}</div></div>`;
  const tick = (t) => `<p>☐ ${t}</p>`;
  const procNames = (cust) => O().procs.filter((p) => !cust || (O().soc ? !/Insurer/.test(p.role) : !/Insurer|Facility/.test(p.role))).map((p) => esc(p.n.replace(/^Vendor behind '(.+)'$/, "our $1 provider")));
  const retention = () => keepRows(o, s).map((r) => [r.l, r.keep, r.why]);
  const RIGHTS = () => ul([
    "<b>Access</b> — a summary of your personal data we hold, what we do with it and who we share it with (s.11)",
    "<b>Correction, completion, updating and erasure</b> — fix what is wrong or ask us to delete what we no longer need (s.12)",
    "<b>Withdraw consent</b> at any time, as easily as you gave it; this does not affect what was done before (s.6(4))",
    "<b>Grievance</b> — complain to our grievance officer; we reply within 90 days at the latest (s.13, Rule 14)",
    "<b>Nominate</b> someone to exercise these rights if you die or are unable to (s.14)",
    "If you are not satisfied with our reply, you may complain to the <b>Data Protection Board of India</b> (s.13(3))"]);
  const DOCS = [
 /* ----- customers / members */
 {id:"C1", aud:"cust", t:() => O().soc ? "Privacy notice for members and residents" : "Privacy notice for customers", law:"s.5 · Rule 3", ch:"WhatsApp", need:() => true, why:() => O().why.customers,
  body:() => { const o = O(), soc = o.soc;
   const rows = soc ? [["Name, flat number, phone, email", "Maintenance billing, receipts, notices", "Membership under the bye-laws (s.7(a))"], ["Family members and tenants registered with the society", "Access cards, security, emergency contact", "Membership; safety"], ["Dues and payment history", "Accounts, audit, recovery of dues", "Law (accounts) and bye-laws"], ["Visitor and vehicle entries, CCTV", "Security of residents", "Safety (s.7(a)); signage at gates"], ["WhatsApp number in residents' group", "Society updates in the group", "Your consent (s.6) — optional"]]
     : [["Name, phone, email, delivery address", "Take, deliver and service your orders", "Your order (s.7(a))"], ["GSTIN / PAN of proprietors", "Tax invoices and GST returns", "Law"], ["Order and payment history", "Accounts, collections and payment reminders", "Your order; law (books of account)"], ...(S.A.web ? [["Payment details (handled by the payment gateway)", "Online payment", "Your order"]] : []), ["WhatsApp / SMS number for offers", "Offers and new products", "Your consent (s.6) — optional"]];
   return [["Who we are", `${NM()} (“we”) decides why and how your personal data is used. Questions or complaints: ${contactLine()}.`],
    ["What we collect, why, and on what basis", tbl(["Personal data", "Purpose", "Basis"], rows)],
    ["Who we share it with", `Only those who help us serve you, under written contracts that bind them to our instructions and security standards: ${procNames(1).join(", ") || "none at present"}. Government authorities when the law requires.`],
    ["How long we keep it", tbl(["Data", "Kept for"], retention().slice(0, 3).map(r => [esc(r[0]), esc(r[1])]))],
    ["Your rights", RIGHTS()],
    ["How to use your rights", `WhatsApp <b>PRIVACY</b> to our number or write to ${F("email")}. Reply <b>STOP</b> to any offer message to withdraw consent for offers. We confirm your identity with a one-time code before acting.`],
    ["Language", "This notice is available in English and Hindi. Ask us for any other language in the Eighth Schedule of the Constitution (s.5(3))."]]; }},
 {id:"C2", aud:"cust", t:() => "Consent form (itemised, opt-in)", law:"s.6 · Rule 3", ch:"WhatsApp", need:() => S.A.marketing, why:() => O().why.marketing,
  body:() => { const o = O(); const items = o.soc ? ["Add my number to the residents' WhatsApp group for society updates", "Show my name and flat number in the members' directory shared with other members", "Send me event and festival updates"] : ["Send me offers and new product updates on WhatsApp", "Send me offers by SMS", "Send me offers by email"];
   return [["About this form", `${NM()} asks for your consent only for the purposes below. Each is separate and optional; saying no does not affect ${o.soc ? "society services" : "your orders"}. Read our privacy notice (version 1.0) before choosing.`],
    ["I agree to (tick each one you want)", items.map(tick).join("")],
    ["Withdrawing", `You can withdraw any consent at any time by replying STOP on WhatsApp, using the link in any message, or writing to ${F("email")}. We stop within 48 hours.`],
    ["Consent record (filled by the system)", tbl(["Field", "Value"], [["Consent ID", "auto"], ["Notice version", "1.0"], ["Channel", "WhatsApp button / web form / paper"], ["Date and time", "auto"], ["Withdrawal", "—"]])],
    ["Signature", sigs("Name and mobile", "Date")]]; }},
 {id:"C3", aud:"cust", t:() => "Consent withdrawal form", law:"s.6(4)–(6)", ch:"WhatsApp", need:() => S.A.marketing, why:() => "Withdrawal must be as easy as giving consent",
  body:() => [["Request", `I withdraw my consent given to ${NM()} for: ${["Offers on WhatsApp", "Offers by SMS", "Offers by email", O().soc ? "Residents' WhatsApp group" : "All optional purposes"].map(tick).join("")}`],
   ["What happens next", "We stop the processing within 48 hours and tell anyone processing it for us to stop too (s.6(6)). Data we must keep by law (invoices, accounts) is kept until that period ends."],
   ["Details", tbl(["Field", "Value"], [["Name", ""], ["Mobile / email used with us", ""], ["Date", ""]])]] },
 {id:"C4", aud:"cust", t:() => "Rights request and grievance form", law:"s.11–14 · Rule 14", ch:"Website", need:() => true, why:() => "Every company must offer a way to use DPDP rights",
  body:() => [["Choose your request", ["Access — summary of my data and who it was shared with", "Correction / updating", "Erasure", "Withdraw consent", "Grievance", "Nominate a person to act for me"].map(tick).join("")],
   ["Your details", tbl(["Field", "Value"], [["Name", ""], ["Mobile / email registered with us", ""], [O().soc ? "Flat number" : "Customer / invoice reference", ""], ["What you want us to do", ""], ["Nominee name and contact (if nominating)", ""]])],
   ["Identity check", "We send a one-time code to your registered mobile or email. We do not ask for Aadhaar for this."],
   ["Timelines", `We acknowledge within 48 hours and resolve within 30 days; the law allows at most 90 days (Rule 14(3)). Grievance officer: ${contactLine()}. If not satisfied, you may approach the Data Protection Board of India.`]] },
 {id:"C5", aud:"cust", t:() => "Parental consent form (children)", law:"s.9 · Rule 10", ch:"Website", need:() => S.A.children, why:() => O().why.children,
  body:() => [["Why we ask", `${NM()} records children's names for ${O().soc ? "access cards, visitor pick-ups and community events" : "the purposes listed below"}. The law needs a parent's verifiable consent before we process a child's data, and forbids tracking or targeted advertising directed at children.`],
   ["Child", tbl(["Field", "Value"], [["Child's name", ""], ["Age", ""], ["Purpose", O().soc ? "Access card / visitor pick-up list / events" : ""]])],
   ["Parent or guardian", tbl(["Field", "Value"], [["Name", ""], ["Relationship", ""], ["Mobile", ""], ["Verified by", O().soc ? "Member records of the society (Rule 10(1)(a)) or DigiLocker age token" : "DigiLocker age token or reliable identity details"]])],
   ["Consent", tick("I am the parent / lawful guardian and I consent to the processing above") + tick("I understand I can withdraw this consent at any time")],
   ["Signature", sigs("Parent / guardian", "Date")]] },
 {id:"C6", aud:"cust", t:() => "Residents' WhatsApp group rules and defaulter communication", law:"s.4 · s.8(1)", ch:"WhatsApp", need:() => O().soc, why:() => "FlowIQ found a defaulter list that could be circulated in resident groups",
  body:() => [["Group membership", "Only members who opt in (consent form C2) are added. Admins remove anyone who asks or replies STOP."],
   ["Never post in the group", ul(["Lists of members with dues, names of defaulters or flat-wise balances", "Phone numbers, photos or vehicle numbers of residents or visitors", "CCTV clips, except a still issued by the managing committee for an incident"])],
   ["Dues communication", "Each member gets their own statement and reminder privately on WhatsApp or email. The full defaulter list stays with the managing committee and the auditor."],
   ["If someone posts personal data", `Admin deletes it for everyone, records it and informs the grievance officer (${contactLine()}) the same day. The committee decides whether it is a personal data breach (playbook G3).`]] },
 {id:"C7", aud:"cust", t:() => "Tenant and visitor registration notice", law:"s.5 · s.8(7)", ch:"Signage", need:() => !!O().tenant, why:() => "Tally shows " + (O().tenant || []).join(", "),
  body:() => [["Tenants", "We collect the tenant's name, phone, ID details and police verification to register the tenancy under the bye-laws. We take only the last four digits of Aadhaar, or a masked copy; we do not keep full Aadhaar numbers."],
   ["Visitors", "Security records visitor name, phone, flat visited and vehicle number at the gate for residents' safety. Entries are kept for 90 days."],
   ["Contact", contactLine()]] },

 /* ----- vendors */
 {id:"V1", aud:"vend", t:() => "Data-processing agreement", law:"s.8(2) · Rule 6", ch:"Zoho Sign", need:() => O().procs.length > 0, why:() => O().procs.length + " vendors in Tally handle personal data for the company", vendor:true,
  body:() => { const v = O().procs[S.dv || 0] || {n:"[Vendor]", role:"", data:""}; const vn = esc(v.n.replace(/^Vendor behind '(.+)'$/, "[$1 vendor — name to confirm]"));
   return [["Parties", `${NM()} (${F("reg")}), ${F("addr")} (“Data Fiduciary”) and <b>${vn}</b> (“Processor”), ${esc(v.role)}.`],
    ["1. What the processor does", `Processes personal data only to provide its ${esc(v.role.toLowerCase())} services, and only on the Data Fiduciary's documented instructions. Personal data involved: ${esc(v.data)}.`],
    ["2. Confidentiality", "Only staff who need the data get access; each is bound by a written confidentiality undertaking (form V5)."],
    ["3. Security safeguards (Rule 6)", ul(["Encryption, masking or tokenisation of personal data where possible", "Access control with named users and multi-factor login", "Logs of access to personal data, kept for at least one year", "Backups and the ability to restore after an incident", "No copying to personal phones, personal WhatsApp or USB drives"])],
    ["4. Sub-processors", "No sub-processor without the Data Fiduciary's prior written approval; the same obligations flow down in writing."],
    ["5. Personal data breach", "The processor tells the Data Fiduciary without delay and in any case within 24 hours of becoming aware, with what happened, data and people affected, and steps taken; and helps it meet its 72-hour report to the Board (Rule 7)."],
    ["6. Rights requests", "Helps the Data Fiduciary answer access, correction, erasure and grievance requests within 7 days of being asked."],
    ["7. Location", `Data stays in ${F("host")}. Any transfer outside India needs prior written approval and must comply with s.16.`],
    ["8. Return and erasure", "At the end of the contract, or when asked, the processor returns or erases the personal data within 30 days and confirms it in writing (form V3), except what the law requires it to keep (s.8(7))."],
    ["9. Audit", "The Data Fiduciary may ask for evidence of these controls once a year and after any breach."],
    ["10. Liability", "The processor indemnifies the Data Fiduciary for losses, including penalties, caused by its breach of this agreement."],
    ["11. Term and law", "Runs with the main services contract. Indian law applies; courts at the Data Fiduciary's registered office have jurisdiction."],
    ["Signatures (Zoho Sign)", sigs("For " + NM(), "For " + vn)]]; }},
 {id:"V2", aud:"vend", t:() => "Vendor privacy and security questionnaire", law:"s.8(2) · s.8(5)", ch:"Email", need:() => O().procs.length > 0, why:() => "Due diligence before signing the agreement",
  body:() => [["Send to", procNames().join(", ")],
   ["Questions", tbl(["#", "Question", "Answer"], [["1", "Which of our personal data do you access or store, and where (city / country)?", ""], ["2", "Who in your team can access it? Do you use named logins and MFA?", ""], ["3", "Do you encrypt it at rest and in transit?", ""], ["4", "Do you keep access logs? For how long?", ""], ["5", "Do you use sub-contractors? Name them.", ""], ["6", "How fast will you tell us about a breach?", ""], ["7", "How do you delete our data at the end of the contract?", ""], ["8", "Have you had a data breach in the last 3 years?", ""], ["9", "Do your staff sign confidentiality undertakings?", ""]].map(r => r.map(esc)))]] },
 {id:"V3", aud:"vend", t:() => "Data return and deletion certificate", law:"s.8(7)–(8)", ch:"Zoho Sign", need:() => O().procs.length > 0, why:() => "Proof that vendors erased data when work ended",
  body:() => [["Certificate", `We, <b>[vendor name]</b>, confirm that on [date] we returned to ${NM()} and permanently erased from our systems, backups and devices all personal data received under our agreement dated [date], except: [data the law requires us to keep, and until when].`],
   ["Method", tbl(["Field", "Value"], [["Systems wiped", ""], ["Backups expiring by", ""], ["Paper records shredded", ""]])], ["Signature", sigs("Authorised signatory of the vendor", "Date")]] },
 {id:"V4", aud:"vend", t:() => "Privacy notice for vendors and landlords", law:"s.5", ch:"Email", need:() => O().people.some(p => p.k === "Vendor"), why:() => O().people.filter(p => p.k === "Vendor").length + " vendor ledgers are individuals or proprietorships",
  body:() => [["Who this is for", `Vendors, contractors and landlords of ${NM()} who are individuals or sole proprietors — ${O().people.filter(p => p.k === "Vendor").slice(0, 4).map(p => esc(p.n)).join(", ")} and others.`],
   ["What we keep and why", tbl(["Personal data", "Purpose"], [["Name, address, phone, email", "Purchase orders, payments, communication"], ["PAN and GSTIN", "TDS, GST and income-tax filings"], ["Bank account", "Paying you"]])],
   ["Who sees it", "Our accounts team, bank, auditors and tax authorities. Bank and PAN details are masked in reports."], ["How long", "8 years from the end of the financial year, as books of account."], ["Your rights", RIGHTS()]] },
 {id:"V5", aud:"vend", t:() => "Confidentiality undertaking for vendor staff on site", law:"s.8(5)", ch:"Paper", need:() => O().emp.agency.length > 0 || S.A.cctv, why:() => (O().emp.agency.join(", ") || "Security agency") + " staff see " + (O().soc ? "residents'" : "staff and visitor") + " details",
  body:() => [["Undertaking", `I work at ${NM()}'s premises through <b>[agency]</b>. I will:`],
   ["", ul([O().soc ? "Use residents' names, flat numbers and phones only to do my job" : "Use staff, visitor and customer details only to do my job", "Not photograph registers, screens or CCTV, and not share them on WhatsApp", "Not take registers, access cards or footage off the premises", "Report a lost register, phone or card to the supervisor at once"])],
   ["Signature", sigs("Name, agency and ID", "Date")]] },

 /* ----- employees */
 {id:"E1", aud:"emp", t:() => O().soc ? "Privacy notice for society staff" : "Employee privacy notice", law:"s.5 · s.7(i)", ch:"Zoho Sign", need:() => O().emp.has, why:() => "Tally: " + O().emp.signals.slice(0, 4).join(", "),
  body:() => { const e = O().emp; return [["Who we are", `${NM()} is your employer and decides how your personal data is used. Contact: ${contactLine()}.`],
   ["What we hold", ul(e.data.map(esc))],
   ["Why", "To employ you: hiring, pay, attendance, statutory filings, benefits, safety and protecting the company from loss or liability. The law allows this without separate consent (s.7(i)). Anything beyond employment needs your consent (form E2)."],
   ["Who we share it with", ul((e.shares.length ? e.shares : ["Our bank for salary"]).map(esc))],
   ["How long", "During your employment and 8 years after you leave, or longer where a labour or tax law requires."],
   ["Your rights", RIGHTS()]]; }},
 {id:"E2", aud:"emp", t:() => "Employee consent for optional uses", law:"s.6", ch:"Zoho Sign", need:() => O().emp.has, why:() => "Uses beyond employment need separate consent",
  body:() => [["Optional — each is separate", [`Use my photo and name on the ${O().soc ? "society notice board and" : "company"} website and social media`, "Share my mobile number with customers / residents for service calls", "Send my birthday and work-anniversary greetings to colleagues", "Background check through an outside agency"].map(tick).join("")],
   ["Withdrawing", `Write to ${F("email")} at any time; it has no effect on your job.`], ["Signature", sigs("Employee name and code", "Date")]] },
 {id:"E3", aud:"emp", t:() => "Confidentiality and data-handling undertaking", law:"s.8(5)", ch:"Zoho Sign", need:() => O().emp.has, why:() => "Staff handle customer, vendor and employee data in Tally",
  body:() => [["I agree that", ul(["I use personal data only for my job and only what I need", "I never forward customer, member, vendor or employee data to personal WhatsApp, personal email or USB drives", O().soc ? "I never share defaulter lists or residents' details in WhatsApp groups" : "I never export ledgers or contact lists from Tally without approval", "I lock my screen and keep my Tally / system password to myself", "I report a lost phone, laptop or file, or a wrong message, to the grievance officer within 1 hour", "On leaving, I return all devices and files and keep no copies"])], ["Signature", sigs("Employee", "Date")]] },
 {id:"E4", aud:"emp", t:() => "Nominee and family details declaration", law:"s.5 · s.8(3)", ch:"Paper", need:() => O().emp.pfesi, why:() => "PF / ESI ledgers in Tally — nominee and family data is filed with EPFO / ESIC",
  body:() => [["Declaration", "I have given the company my nominee and family members' details for PF and ESI. I have told them that the company holds these details only to file with EPFO and ESIC and to pay benefits."],
   ["Accuracy", "I will inform HR within 30 days of any change, so records stay correct (s.8(3))."], ["Signature", sigs("Employee", "Date")]] },
 {id:"E5", aud:"emp", t:() => "Exit declaration — return of data", law:"s.8(5)", ch:"Paper", need:() => O().emp.has, why:() => "Leavers must not keep company personal data",
  body:() => [["I confirm that", ul(["I have returned my laptop, phone, access card and all files", "I have deleted company personal data from my personal phone, email and cloud accounts", "I have left all WhatsApp groups used for work"])], ["Signature", sigs("Employee", "HR / manager")]] },
 {id:"E6", aud:"emp", t:() => "Job applicant privacy notice", law:"s.5", ch:"Website", need:() => O().emp.has, why:() => "Hiring collects CVs and contact details",
  body:() => [["What we collect", "CV, contact details, education and work history, interview notes, and references you give."], ["Why", `To assess your application for a role at ${NM()}.`], ["How long", "If not selected, deleted after 6 months unless you agree that we keep it for future roles."], ["Contact", contactLine()]] },

 /* ----- website */
 {id:"W1", aud:"web", t:() => "Website privacy policy", law:"s.5 · Rule 3 · Rule 9", ch:"Website", need:() => S.A.web, why:() => O().why.web,
  body:() => [["Who we are", `${NM()} runs ${F("web")}. Grievance officer: ${contactLine()}.`],
   ["What we collect on the website", tbl(["Data", "Purpose", "Basis"], [["Name, phone, email, address in forms and checkout", "Orders, enquiries and replies", "Your request (s.7(a))"], ["Payment details", "Handled by our payment gateway; we do not store card numbers", "Your order"], ["Cookies and analytics", "Understand site use — only if you accept", "Your consent (s.6)"], ["Chat messages", "Answer your questions", "Your request"]])],
   ["Sharing", `With service providers under contract: ${procNames(1).join(", ")}. We never sell personal data.`],
   ["Cookies", "Only strictly necessary cookies run until you choose. You can change your choice any time from “Cookie settings” in the footer."],
   ["Data outside India", `Some providers may process data outside India. We use them only where the law allows (s.16) and they are bound by contract. Main storage: ${F("host")}.`],
   ["Security", "Encryption in transit, access control, logging and backups (Rule 6)."],
   ["Retention", tbl(["Data", "Kept for"], retention().filter(r => !/Employee|Job/.test(r[0])).map(r => [esc(r[0]), esc(r[1])]))],
   ["Your rights", RIGHTS()], ["Changes", `Effective ${F("eff")}. We tell you about material changes before they apply.`]] },
 {id:"W2", aud:"web", t:() => "Cookie notice and banner text", law:"s.6", ch:"Website", need:() => S.A.web, why:() => "Analytics and marketing cookies need opt-in consent",
  body:() => [["Banner", "We use cookies to run this site and, with your permission, to measure visits. [Accept all] [Reject all] [Choose]"],
   ["Categories", tbl(["Category", "Default", "Examples"], [["Strictly necessary", "Always on", "Login, cart, security"], ["Analytics", "Off until you accept", "Google Analytics"], ["Marketing", "Off until you accept", "Meta / Google Ads pixels"]])],
   ["Rules for the site team", ul(["No analytics or marketing tag loads before consent", "Reject is as visible as Accept", "“Cookie settings” link in every page footer"])]] },
 {id:"W3", aud:"web", t:() => "Consent text for forms and checkout", law:"s.5 · s.6", ch:"Website", need:() => S.A.web, why:() => "Forms are where most personal data is collected",
  body:() => [["Under every form", `We use these details only to ${O().soc ? "provide society services" : "process your order or enquiry"}. <u>Privacy notice</u>.`],
   ["Optional marketing box (never pre-ticked)", "☐ Send me offers on WhatsApp. I can reply STOP any time."],
   ["Do not ask for", ul(["Full Aadhaar number (take the last 4 digits or a masked copy, if at all)", "Date of birth, father's name or photos unless the purpose needs them", "Children's details without a parent's consent"])]] },
 {id:"W4", aud:"web", t:() => "Grievance officer details for the website", law:"Rule 9 · s.8(10)", ch:"Website", need:() => S.A.web, why:() => "Contact details must be published prominently",
  body:() => [["Footer and contact page", `Grievance officer: ${contactLine()}. Address: ${F("addr")}. We respond within 30 days.`]] },

 /* ----- company / governance */
 {id:"G1", aud:"gov", t:() => "Privacy policy (internal, board-approved)", law:"s.8 · s.10", ch:"Board", need:() => true, why:() => "Board or managing-committee approval shows accountability",
  body:() => [["Scope", `All personal data handled by ${NM()}, its ${O().soc ? "managing committee, staff" : "directors, employees"} and processors, in Tally and every other system.`],
   ["Principles", ul(["Collect only what is needed for a stated purpose", "Tell people before collecting (notice) and get consent where needed", "Keep data accurate and only as long as needed", "Protect it with reasonable security safeguards", "Answer rights requests within 30 days", "Report breaches to people and the Board on time"])],
   ["Roles", tbl(["Role", "Responsibility"], [["Grievance officer — " + F("officer"), "Rights requests, complaints, breach reporting"], [O().soc ? "Managing committee" : "Board of directors", "Approves this policy; reviews yearly"], ["Accounts / IT", "Access control, backups, logs in Tally and other systems"], ["All staff", "Follow E3 undertaking"]])],
   ["Controls", "As listed in the DPDP risk and control matrix (PRV-01 to PRV-15), tested every year with evidence in FlowIQ."],
   ["Approval", sigs(O().soc ? "President" : "Director", O().soc ? "Hon. Secretary" : "Director")]] },
 {id:"G2", aud:"gov", t:() => "Data retention schedule", law:"s.8(7) · Rule 8", ch:"Board", need:() => true, why:() => "Erase personal data when the purpose is over",
  body:() => [["Schedule", tbl(["Data", "Kept for", "Reason"], retention().map(r => r.map(esc)))], ["Erasure", "Each quarter the accounts team lists records past their period; the grievance officer approves erasure and it is logged as evidence."]] },
 {id:"G3", aud:"gov", t:() => "Breach response plan and Board report format", law:"s.8(6) · Rule 7", ch:"Board", need:() => true, why:() => "Scenario for this company: " + O().breach,
  body:() => [["Within 1 hour", "Contain: disable the account or device, stop the sharing, keep logs."],
   ["Without delay", "Tell each affected person (WhatsApp + email): what happened, likely consequences, what we did, what they should do, and who to contact."],
   ["Without delay — intimation to the Board", "Brief description: nature, extent, timing, location and likely impact."],
   ["Within 72 hours — detailed report to the Board", ul(["Updated facts, circumstances and reasons", "Measures taken or proposed to mitigate risk", "Findings on the person who caused it, if known", "Remedial steps to prevent repeat", "Report on intimations given to affected people"])],
   ["Practice scenario", esc(O().breach) + " — " + esc(O().affected) + " affected."]] },
 {id:"G4", aud:"gov", t:() => "Appointment of grievance officer", law:"s.8(9)–(10) · Rule 9", ch:"Board", need:() => true, why:() => "Someone must answer people's questions about their data",
  body:() => [["Resolution", `Resolved that ${S.prof.officerName ? "<b>" + esc(S.prof.officerName) + "</b>, " : F("officerName", "Name") + ", "}${F("officer")}, is appointed as the person who will answer questions about the processing of personal data and handle grievances on behalf of ${NM()}, with effect from ${F("eff")}. Contact details are published on the website and in every privacy notice.`], ["Signature", sigs("Chair", "Appointee")]] },
 {id:"G5", aud:"gov", t:() => "CCTV notice (signage)", law:"s.5", ch:"Signage", need:() => S.A.cctv, why:() => O().why.cctv,
  body:() => [["Sign text (English and Hindi)", `<b>This area is under CCTV for safety and security.</b> Footage is kept for 30 days unless needed for an incident. Operated by ${NM()}${O().procs.find(p => /Security/.test(p.role)) ? " through " + esc(O().procs.find(p => /Security/.test(p.role)).n) : ""}. Contact: ${F("email")}.<br>यह क्षेत्र सुरक्षा हेतु सीसीटीवी निगरानी में है। फुटेज 30 दिन रखी जाती है।`]] },
 {id:"G6", aud:"gov", t:() => "Staff privacy training record", law:"s.8(5)", ch:"Internal", need:() => O().emp.has, why:() => "Shows staff know the rules",
  body:() => [["Topics (30 minutes)", ul(["What is personal data — in Tally and on WhatsApp", "Notice, consent and STOP", "Rights requests: where to forward them", "Breach: what to report and to whom, within 1 hour"])], ["Attendance", tbl(["Name", "Role", "Date", "Signature"], [["", "", "", ""], ["", "", "", ""]])]] },
 {id:"G7", aud:"gov", t:() => "Record of processing (data map)", law:"s.8 · accountability", ch:"Internal", need:() => true, why:() => "Built from the Tally ledgers",
  body:() => [["Processing record", tbl(["Who", "From Tally", "Personal data", "Purpose", "Basis", "Where"], O().groups.map(g => g.map(esc)))], ["Processors", tbl(["Vendor", "Role", "Data"], O().procs.map(p => [esc(p.n), esc(p.role), esc(p.data)]))]] },
];
  return DOCS.filter((d) => d.need()).map((d) => ({ id: d.id, aud: d.aud, law: d.law, ch: d.ch, ctl: DOCCTL[d.id], vendor: !!d.vendor, title: d.t(), why: d.why() || "", body: (dv = 0) => { S.dv = dv; return d.body(); } }));
}
export const gaps = (blocks) => (blocks.map((b) => b[1]).join("").match(/class="tc"/g) || []).length;
// The same document as plain text, for the agreement that goes to a vendor.
const un = (h) => h.replace(/<br>/g, "\n").replace(/<li>/g, "\n• ").replace(/<\/t[dh]><t[dh]>/g, " | ").replace(/<div class="sig">/g, "\n").replace(/<div>/g, "\n____________________\n").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
export const asText = (title, blocks) => [title.toUpperCase(), ...blocks.map(([h, t]) => `${h ? `${h}\n` : ""}${un(t)}`), "Draft. Have it reviewed by a lawyer before use."].join("\n\n");
export function agreement(v, o, s) {
  const i = s.env.findIndex((x) => x.id === v.id), d = library(o, s).find((x) => x.id === "V1");
  return asText(d.title, d.body(Math.max(0, i)));
}

// Where a document stands. The agreement with vendors (V1) follows the vendor list, so there is one place to send and sign it.
export function docState(s, d) {
  if (d.id === "V1") { const n = s.env.filter((v) => v.st === "Completed").length, out = s.env.some((v) => v.st !== "Draft"); return { st: n && n === s.env.length ? "Signed" : out ? `${n} of ${s.env.length} signed` : "Draft" }; }
  return s.lib[d.id] || { st: "Draft" };
}
export const isOut = (st) => /^(Signed|Published|Sent|Displayed|Done)$/.test(st);
export const WITH_OWN_TASK = ["C1", "C2", "V1", "G1"]; // already in the queue as tasks of their own
