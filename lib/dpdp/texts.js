// Every text FlowIQ Privacy drafts: messages (English and Hindi), notices, replies, breach reports and the vendor agreement.
// All of them can be edited on screen before use. {name} {company} {held} {why} {email} {web} are filled for each person.
export const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const when = (d) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const plainName = (o) => o.name.replace(/ \(Housing Society\)/, "");
const low = (x) => String(x || "").charAt(0).toLowerCase() + String(x || "").slice(1);

export const KINDS = {
  notice: { l: "Privacy notice", cat: "Utility", ctl: "PRV-01", subject: "How we use your personal data" },
  consent: { l: "Ask for consent", cat: "Marketing", ctl: "PRV-02", subject: "May we send you updates?" },
  offer: { l: "Update to people who agreed", cat: "Marketing", ctl: "PRV-03", subject: "An update from us" },
  breach: { l: "Breach alert", cat: "Utility", ctl: "PRV-08", subject: "Important: about your personal data" },
};
export const LANGS = [["en", "English"], ["hi", "हिन्दी"]];
// Meta's India rates per delivered message from 1 Oct 2026, before 18% GST and the provider's own fee.
export const RATE = { Utility: 0.115, Marketing: 0.8631 };

export function template(kind, lang, o, s) {
  const soc = o.soc, b = s?.breach || {};
  const T = {
    notice: {
      en: `Hi {name}, this is {company}.\n\nWe hold these details about you: {held}. We use them to ${soc ? "run the society's accounts, send bills and collect dues" : "do business with you, keep accounts and meet tax law"}.\n\nYou can ask to see, correct or erase them, or raise a complaint. Write to {email}. If we do not resolve it, you can complain to the Data Protection Board of India.\n\nFull notice: {web}`,
      hi: `नमस्ते {name}, यह {company} की ओर से संदेश है।\n\nहमारे पास आपकी यह जानकारी है: {held}। हम इसका उपयोग ${soc ? "सोसाइटी के खाते चलाने, बिल भेजने और बकाया लेने" : "आपके साथ व्यापार, हिसाब-किताब और टैक्स कानून के पालन"} के लिए करते हैं।\n\nआप इसे देखने, सुधारने या हटाने के लिए कह सकते हैं, या शिकायत कर सकते हैं: {email}। समाधान न मिलने पर आप भारतीय डेटा संरक्षण बोर्ड से शिकायत कर सकते हैं।\n\nपूरी सूचना: {web}`,
    },
    consent: {
      en: `Hi {name}, this is {company}.\n\nMay we ${soc ? "add you to the residents' WhatsApp group for society updates" : "send you product updates and offers on WhatsApp"}? This is optional and changes nothing else between us.\n\nReply YES to agree or NO to decline. You can stop at any time by replying STOP.`,
      hi: `नमस्ते {name}, यह {company} की ओर से संदेश है।\n\nक्या हम ${soc ? "आपको सोसाइटी की सूचनाओं के लिए निवासियों के WhatsApp ग्रुप में जोड़ सकते हैं" : "आपको WhatsApp पर नए उत्पाद और ऑफ़र भेज सकते हैं"}? यह आपकी इच्छा पर है।\n\nसहमति के लिए YES और मना करने के लिए NO लिखें। STOP लिखकर आप कभी भी बंद कर सकते हैं।`,
    },
    offer: { en: `Hi {name}, an update from {company}:\n\n[Write your update here]\n\nReply STOP to stop these messages.`, hi: `नमस्ते {name}, {company} की ओर से सूचना:\n\n[यहाँ अपना संदेश लिखें]\n\nइन्हें बंद करने के लिए STOP लिखें।` },
    breach: {
      en: `Dear {name}, this is {company}.\n\nOn ${b.start ? fmt(b.start) : "[date]"} we found that ${low(b.what) || "[what happened]"}. This may have exposed your ${low(b.data) || "[details]"}.\n\nWhat we are doing: ${b.s?.contain?.note || "we have stopped the access and are checking what was seen"}.\nWhat you should do: ignore calls or messages asking for an OTP, password or payment.\n\nQuestions: {email}`,
      hi: `प्रिय {name}, यह {company} की ओर से संदेश है।\n\n${b.start ? fmt(b.start) : "[तारीख]"} को हमें पता चला कि: ${b.what || "[क्या हुआ]"}। इससे आपकी यह जानकारी उजागर हो सकती है: ${b.data || "[जानकारी]"}।\n\nहमने पहुँच रोक दी है और जाँच कर रहे हैं। OTP, पासवर्ड या भुगतान माँगने वाले कॉल पर ध्यान न दें।\n\nप्रश्नों के लिए: {email}`,
    },
  };
  return T[kind][lang] || T[kind].en;
}
export const HELD = { Customer: "name, phone, address, GSTIN/PAN and transactions", Vendor: "name, phone, PAN, bank account and transactions", Member: "name, flat number, phone and dues", Employee: "name, contact details, bank account and salary records", Lender: "name, PAN, bank account and loan balance" };
export const heldOf = (p) => (p.held?.length ? `name, ${p.held.join(", ")} and transactions` : HELD[p.k] || HELD.Customer);
export const fill = (t, p, o, s) => t.replace(/\{(name|company|held|email|web)\}/g, (_, k) => ({
  name: p.n.replace(/^[A-Z]-\d{2,4} /, ""), company: plainName(o), held: heldOf(p), email: s.info.email || "[privacy email]", web: s.info.web || "[website link]" })[k]);

/* ---- notices and policy: sections are plain text so that they can be edited and versioned */
export const DOCS = [["cust", "Notice: people in the books"], ["staff", "Notice: employees"], ["web", "Website"], ["cctv", "CCTV sign"], ["policy", "Privacy policy"]];
export const docTabs = (o, s) => DOCS.filter(([k]) => (k === "cctv" ? s.A.cctv : k === "web" ? s.A.web : k === "staff" ? !!o.staff : true));
export function docText(tab, o, s) {
  const nm = plainName(o), c = `${s.info.name || "Privacy contact"} · ${s.info.email || "[privacy email]"}${s.info.wa ? ` · WhatsApp ${s.info.wa}` : ""}`, vendors = s.env.slice(0, 5).map((v) => v.n).join(", ") || "[list your vendors]";
  const rights = "Ask what we hold, correct it, erase it, withdraw consent, nominate someone or raise a grievance. Write to us or send the word PRIVACY on WhatsApp. We reply within 90 days.";
  return {
    cust: `Who we are\n${nm} decides how your personal data is used. Contact: ${c}\n\nWhat we collect\n${o.soc ? "Name, flat number, phone, family members registered with the society, dues and payment history." : "Name, phone, address, GSTIN/PAN of proprietors, orders and payment history."}\n\nWhy we use it\n${o.soc ? "To bill maintenance, collect dues, send notices and keep the society's accounts. The residents' WhatsApp group only if you agree." : "To supply and invoice you, collect payments and keep tax records. Offers only if you agree."}\n\nWho we share it with\nVendors who work for us: ${vendors}. Tax authorities when the law requires it.\n\nHow long we keep it\nAccounts and tax records for as long as the law requires. Consent-based messages until you withdraw.\n\nYour rights\n${rights}\n\nComplaints\nIf you are not satisfied, you may complain to the Data Protection Board of India.`,
    staff: `Who we are\n${nm} employs you and decides how your personal data is used. Contact: ${c}\n\nWhat we collect\nName, contact details, PAN, bank account, attendance and salary records.\n\nWhy we use it\nTo pay you, deduct and report tax, and meet labour law.\n\nWho we share it with\nOur payroll and accounting vendors, the bank and government departments.\n\nYour rights\n${rights}`,
    web: `Cookie banner\nWe use cookies to understand how visitors use our site. [Accept analytics] [Reject] [Choose]\n\nEnquiry form\n☐ Contact me about this enquiry.\n☐ Send me offers on WhatsApp (optional).\n\nFooter link\nPrivacy notice · ${s.info.web || "[website link]"}`,
    cctv: `Sign text\nThis area is under CCTV for safety and security. ${nm} keeps footage for 30 days unless it is needed for an incident.\n\nContact\n${c}`,
    policy: `Scope\nAll personal data handled by ${nm}, its staff and its vendors.\n\nWho is responsible\n${c}. Management reviews this policy every year.\n\nWhat we do\nGive a notice, take consent where it is needed, keep data secure, sign agreements with vendors, answer requests within 90 days, report breaches and erase data when its purpose ends.\n\nApproval\nApproved by ${o.soc ? "the managing committee" : "the board of directors"}.`,
  }[tab];
}

/* ---- rights requests */
export const RTYPES = ["Access", "Correction", "Erasure", "Withdraw consent", "Grievance", "Nomination"];
export const REFUSE = ["Identity could not be confirmed", "Another law requires us to keep the record", "We do not hold data about this person", "The request was already answered"];
export function replyText(r, o, s) {
  const p = s.ppl.find((x) => x.id === r.pid), nm = plainName(o), head = `Dear ${r.who.replace(/^[A-Z]-\d{2,4} /, "")},\n\nThank you for your request of ${fmt(`${r.got}T00:00:00`)} (${r.id}).\n\n`, end = `\n\nIf you are not satisfied, you may complain to the Data Protection Board of India.\n\n${s.info.name || "Privacy contact"}, ${nm}\n${s.info.email || ""}`;
  if (r.outcome === "Refused") return `${head}We are not able to do this. Reason: ${r.reason || "[reason]"}.${end}`;
  const keep = (r.items || []).filter((x) => x.d === "Keep"), mask = (r.items || []).filter((x) => x.d === "Remove");
  const list = (a) => a.map((x) => (/^[A-Z]{2}/.test(x.l) ? x.l : low(x.l))).join(", ");
  const body = {
    Access: `We hold: ${p ? heldOf(p) : "[list the details]"}.\nWe use it to ${o.soc ? "run the society's accounts and collect dues" : "do business with you, keep accounts and meet tax law"}.\nIt may be seen by: ${s.env.slice(0, 4).map((v) => v.n).join(", ") || "our accountant"}.`,
    Correction: `We have corrected: ${r.fix || "[what was corrected]"}. We have also asked the vendors who use it to correct it.`,
    Erasure: `${mask.length ? `We are removing: ${list(mask)}.` : ""}${keep.length ? `${mask.length ? "\n" : ""}We must keep: ${list(keep)}, because accounts and tax law need these records.` : ""}${mask.length ? "\nYou will not get further messages that depend on your consent." : ""}`,
    "Withdraw consent": "Your consent is withdrawn and you will get no more optional messages. Bills and notices that we must send will continue.",
    Grievance: `We looked into this. What happened: ${r.fix || "[what you found]"}. We have corrected it and are sorry for the trouble.`,
    Nomination: `We have recorded ${r.fix || "[nominee's name]"} as the person who may use your rights on your behalf if you die or are unable to act.`,
  }[r.type];
  return head + body + end;
}
export const eraseItems = (p, o) => [
  ["Phone and email", "Remove", "Not needed once business has ended"], [o.soc ? "Family and vehicle details" : "Address on file", "Remove", "Remove unless printed on an invoice you must keep"],
  ["Invoices, receipts and ledger entries", "Keep", "Accounts and tax law"], [p?.k === "Member" ? "Flat number and dues" : "GSTIN / PAN on invoices", "Keep", p?.k === "Member" ? "The society's accounts" : "Accounts and tax law"],
].map(([l, d, why]) => ({ l, d, why }));

/* ---- breach */
export const PLAYBOOK = ["Stop it: disable the account, reset access, keep the logs", "Assess: what data, how many people, what harm is likely", "If it is a cyber incident, CERT-In may need a report within 6 hours", "Tell affected people and the Data Protection Board without delay", "Send the Board a detailed report within 72 hours", "Fix the cause and record what you learned"];
export function boardText(which, o, s) {
  const b = s.breach, nm = plainName(o), n = b.aud?.length || 0;
  const base = `Organisation: ${nm}\nContact: ${s.info.name || "Privacy contact"}, ${s.info.email || "[privacy email]"}\nWhat happened: ${b.what}\nWe became aware: ${when(b.start)}\nPersonal data involved: ${b.data}\nPeople affected (estimate): ${b.who || n}`;
  const step = (k) => (b.s[k] ? `${when(b.s[k].ms)}${b.s[k].note ? `: ${b.s[k].note}` : ""}` : "[not done yet]");
  if (which === "certin") return `CYBER INCIDENT REPORT TO CERT-In\n\n${base}\nAction so far: ${step("contain")}`;
  if (which === "board1") return `FIRST INTIMATION OF A PERSONAL DATA BREACH\nTo: Data Protection Board of India\n\n${base}\nLikely impact: ${b.impact || "[likely impact]"}\nAction so far: ${step("contain")}`;
  return `DETAILED REPORT OF A PERSONAL DATA BREACH\nTo: Data Protection Board of India\n\n${base}\nLikely impact: ${b.impact || "[likely impact]"}\n\nContained: ${step("contain")}\nAssessed: ${step("assess")}\nPeople informed: ${step("people")}\nFirst intimation to the Board: ${step("board1")}\n\nCause and who caused it: [findings]\nSteps to stop it happening again: [steps]`;
}

/* ---- vendor agreement */
export const VQ = [["purpose", "Uses the data only for our work"], ["secure", "Protects it with passwords and limited access"], ["sub", "Tells us before using another vendor"], ["breach", "Will tell us about a breach within 24 hours"], ["india", "Keeps the data in India"]];
export const agreement = (v, o, s) => `DATA PROCESSING AGREEMENT\n\nBetween ${plainName(o)} ("we") and ${v.n} ("you").\n\n1. Purpose\nYour work for us: ${v.p}. Personal data you handle for it: ${v.g}. You use the data only for this work and only on our written instructions.\n\n2. Security\nYou protect it with access control, encryption or masking, backups and logs kept for at least one year.\n\n3. Breach\nYou tell us within 24 hours of learning of a breach, with what happened, whose data and what you have done. Contact: ${s.info.email || "[privacy email]"}.\n\n4. Other vendors\nYou do not pass the data to anyone else without our written approval.\n\n5. Requests from people\nYou help us answer access, correction and erasure requests within 7 days.\n\n6. End of work\nYou return or delete the data within 30 days and confirm it in writing, unless law requires you to keep it.\n\n7. Checks\nWe may ask for proof of these steps once a year.\n\nSigned for ${plainName(o)}: ____________________\n\nSigned for ${v.n}: ____________________\n\nDraft. Have it reviewed by a lawyer before use.`;

/* ---- how long data is kept */
export const retentionRows = (o) => (o.soc
  ? [["Bills, receipts and ledgers", "8 years", "Check your state's co-operative society or apartment law and the society's bye-laws"], ["Member phone and email", "Until the flat is sold, then 1 year", "Purpose ends when the member leaves"], ["Visitor register", "1 year", "Security; minimum log period"], ["CCTV footage", "30 days", "Security; longer only for an incident"], ["Consent records", "While consent lasts, then 1 year", "Proof of consent"]]
  : [["Invoices, vouchers and ledgers", "8 years", "Companies Act s.128(5); GST s.36 asks for 72 months from the annual return date"], ["Customer and vendor contacts", "Until business ends, then 1 year", "Purpose ends with the relationship"], ["Employee records", "8 years after leaving", "Payroll, tax and labour law; confirm with your adviser"], ["Marketing lists", "Until consent is withdrawn", "Consent is the only basis"], ["System and access logs", "1 year", "DPDP Rules 6 and 8(3)"]]
).map(([l, keep, why]) => ({ l, keep, why }));
