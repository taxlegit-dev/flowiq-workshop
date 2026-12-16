// Reads a party list exported from Tally (CSV, or Masters in XML) inside the browser and finds the people in it.
// Nothing is uploaded. PAN and GSTIN are used to tell a person from a company and are not kept.
const SYN = {
  name: /^(name|ledger( name)?|party( name)?|particulars|customer( name)?|vendor( name)?|supplier( name)?|employee( name)?)$/, group: /^(group|under|parent|parent group|type|category|ledger group)$/,
  pan: /^(pan|pan no\.?|pan number|pan\/it no\.?|income ?tax (no\.?|number))$/, gstin: /^(gstin|gstin\/uin|gst no\.?|gst number|gst)$/, mob: /^(mobile|mobile no\.?|mobile number|phone|phone no\.?|phone number|contact|contact no\.?|whatsapp)$/,
  em: /^(e-?mail|e-?mail id|email address)$/, addr: /^(address|mailing address|addr)$/, bank: /^(bank|bank account|account no\.?|bank account no\.?|a\/c no\.?|bank details)$/,
};
export const SAMPLE_CSV = "Name,Group,PAN,GSTIN,Mobile,Email,Address,Bank Account\nAsha Verma,Sundry Debtors,ABCPV1234K,,9000000001,asha@example.com,Noida,\nSharma Traders,Sundry Debtors,,09AAAPS1234C1Z5,9000000002,,Ghaziabad,\nBrightline Retail Pvt Ltd,Sundry Debtors,AABCB1234D,,9000000003,accounts@example.com,Delhi,\nRoyal Stationers,Sundry Creditors,,,9000000004,,Meerut,00112233\nCityFast Courier Services,Sundry Creditors,,,,,Delhi,\nRavi Kumar,Salary Payable,ABCPK9999L,,9000000005,ravi@example.com,Noida,44556677\n";

export function decode(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b);
  if (b.length > 3 && b[1] === 0 && b[3] === 0) return new TextDecoder("utf-16le").decode(b);
  return new TextDecoder("utf-8").decode(b).replace(/^﻿/, "");
}
export function parseCSV(text) {
  const first = text.split(/\r?\n/, 12).join("\n"), sep = [",", "\t", ";"].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && !cell) q = true;
    else if (ch === sep) { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows.filter((r) => r.some(Boolean));
}
const ent = (s) => String(s || "").replace(/&#(\d+);/g, (_, n) => (Number(n) < 32 ? "" : String.fromCodePoint(Math.min(Number(n), 0x10ffff)))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();
function fromXML(text) {
  const tag = (b, t) => { const m = b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, "i")); return m ? ent(m[1].replace(/<[^>]+>/g, " ")) : ""; };
  const blocks = (t) => [...text.matchAll(new RegExp(`<${t}\\s([^>]*)>([\\s\\S]*?)</${t}>`, "gi"))].map((m) => ({ n: ent((m[1].match(/\bNAME="([^"]*)"/i) || [])[1]) || tag(m[2], "NAME"), b: m[2] })).filter((x) => x.n);
  const up = Object.fromEntries(blocks("GROUP").map((g) => [g.n.toLowerCase(), tag(g.b, "PARENT")]));
  const root = (g) => { let x = g, i = 0; while (x && !role(x) && up[x.toLowerCase()] && i++ < 12) x = up[x.toLowerCase()]; return x || g; };
  const L = blocks("LEDGER").map(({ n, b }) => ({ n, group: root(tag(b, "PARENT")), pan: tag(b, "INCOMETAXNUMBER"), gstin: tag(b, "PARTYGSTIN") || tag(b, "GSTIN"), mob: tag(b, "LEDGERMOBILE") || tag(b, "LEDGERPHONE"), em: tag(b, "EMAIL"), addr: tag(b, "ADDRESS"), bank: tag(b, "BANKACCOUNTNUMBER") || tag(b, "ACCOUNTNUMBER") }));
  const E = blocks("COSTCENTRE").filter((x) => /^yes$/i.test(tag(x.b, "FORPAYROLL"))).map(({ n, b }) => ({ n, group: "Employees", pan: tag(b, "PANNUMBER") || tag(b, "INCOMETAXNUMBER"), gstin: "", mob: tag(b, "CONTACTNUMBERS") || tag(b, "MOBILENUMBER"), em: tag(b, "EMAILID") || tag(b, "EMAIL"), addr: tag(b, "ADDRESS"), bank: tag(b, "BANKACCOUNTNUMBER") }));
  return [...L, ...E];
}
export function role(g) {
  const x = String(g || "").toLowerCase();
  if (/debtor|customer|receivable|member/.test(x)) return /member/.test(x) ? "Member" : "Customer";
  if (/creditor|vendor|supplier/.test(x)) return "Vendor";
  if (/employee|salary|salaries|wage|staff|payroll/.test(x)) return "Employee";
  if (/unsecured loan|loans? (from|and|&)|lender/.test(x)) return "Lender";
  return "";
}
export function readFile(text) {
  if (/<(ENVELOPE|TALLYMESSAGE|LEDGER)\b/i.test(text)) {
    const rows = fromXML(text); if (!rows.length) throw new Error("No ledgers found in this XML. In Tally, export Masters (all ledgers) as XML.");
    return rows;
  }
  const R = parseCSV(text), at = R.slice(0, 20).findIndex((r) => r.some((c) => SYN.name.test(c.toLowerCase())));
  if (at < 0) throw new Error("No name column found. The first row should have headings such as Name, Group, PAN, Mobile, Email.");
  const col = {}; R[at].forEach((h, i) => { for (const [k, re] of Object.entries(SYN)) if (col[k] === undefined && re.test(h.toLowerCase())) { col[k] = i; break; } });
  const rows = R.slice(at + 1).map((r) => Object.fromEntries(["name", "group", "pan", "gstin", "mob", "em", "addr", "bank"].map((k) => [k === "name" ? "n" : k, col[k] === undefined ? "" : r[col[k]] || ""]))).filter((r) => r.n && !/^(grand )?total$/i.test(r.n));
  if (!rows.length) throw new Error("The file has headings but no names below them.");
  if (col.group === undefined) rows.forEach((r) => { r.group = "Sundry Debtors"; r.guess = true; });
  return rows;
}
const COMPANY = /\b(pvt|private|ltd|limited|llp|inc|corp(oration)?|bank|university|govt|government|nigam|board|trust|foundation|society|association|authority|insurance)\b/i, TITLE = /^(mr|mrs|ms|miss|smt|shri|sri|km|dr|adv|ca|prof)\b\.?\s/i;
const TRADE = /\b(traders?|enterprises?|stores?|agenc(y|ies)|distributors?|industries|solutions|services?|associates|brothers|bros|sons|works|packaging|logistics|transport|courier|electricals?|hardware|medical|pharma(cy)?|chemists?|stationers?|textiles?|foods?|motors?|builders?|interiors?|studio|crafts?|roadways|co|company|centre|center|mart|shop)\b/i;
// person: the holder is an individual. doubt: the file does not settle it, so the user decides.
export function classify(r) {
  const gp = String(r.gstin || "").toUpperCase().replace(/\s/g, "").slice(2, 12), pan = String(r.pan || "").toUpperCase().replace(/\s/g, ""), P = /^[A-Z]{5}\d{4}[A-Z]$/;
  const p = P.test(pan) ? pan : P.test(gp) ? gp : "";
  if (p) {
    if (p[3] === "P") return { cls: "person", kind: TRADE.test(r.n) ? "Proprietorship (individual)" : "Individual", why: "The PAN belongs to an individual" };
    if (p[3] === "H") return { cls: "doubt", kind: "Hindu undivided family", why: "The PAN belongs to a family (HUF)" };
    return { cls: "firm", kind: p[3] === "F" ? "Partnership firm / LLP" : "Company or body", why: "The PAN does not belong to an individual" };
  }
  if (COMPANY.test(r.n)) return { cls: "firm", kind: "Company or body", why: "Company words in the name" };
  if (role(r.group) === "Employee") return { cls: "person", kind: "Individual", why: "Listed as an employee" };
  if (TITLE.test(r.n)) return { cls: "person", kind: "Individual", why: "Personal title in the name" };
  if (TRADE.test(r.n)) return { cls: "doubt", kind: "Business name, owner not known", why: "A business name without a PAN" };
  return { cls: "doubt", kind: "Looks like a person", why: "No PAN or title to confirm it" };
}
const PROC = [[/courier|logistic|transport|roadways|cargo|express|delhivery|dtdc|blue ?dart/i, "Transport / courier", "Names, phones and delivery addresses"], [/insurance/i, "Insurer", "Employee and asset details for policies"], [/associates|chartered|advocate|\badv\b|consult/i, "CA / legal adviser", "Books, party and employee data"],
  [/software|infotech|technolog|\bit services|web ?host|cloud/i, "Software vendor", "Access to systems that hold personal data"], [/security|guard/i, "Security agency", "CCTV footage and visitor logs"], [/razorpay|paytm|cashfree|payu|phonepe|ccavenue/i, "Payment gateway", "Names, phones and payment details"], [/airtel|jio|vodafone|bsnl|telecom/i, "Telecom / internet", "Call and usage records"], [/payroll|manpower|staffing|recruit/i, "Payroll or staffing vendor", "Employee records and bank details"], [/housekeep|facility/i, "Facility vendor", "Names and phones used for service"]];
const mobile = (v) => { const d = String(v || "").replace(/[^\d,/;]/g, "").split(/[,/;]/).map((x) => x.replace(/^(0|91)(?=[6-9]\d{9}$)/, "")).find((x) => /^[6-9]\d{9}$/.test(x)); return d || ""; };
const email = (v) => (String(v || "").match(/[^\s,;<>]+@[^\s,;<>]+\.[A-Za-z]{2,}/) || [""])[0];
const idOf = (n, k) => { let h = 5381; for (const c of `${k}|${n.toLowerCase()}`) h = (h * 33 + c.codePointAt(0)) >>> 0; return `p${h.toString(36)}`; };

export function toCompany(name, rows, now = new Date()) {
  const seen = new Set(), all = rows.map((r) => ({ ...r, k: role(r.group) })).filter((r) => r.k).map((r) => ({ ...r, ...classify(r), id: idOf(r.n, r.k) })).filter((r) => !seen.has(r.id) && seen.add(r.id));
  if (!all.length) throw new Error("No customers, vendors, members or employees found. Check the Group column (for example Sundry Debtors, Sundry Creditors).");
  const ppl = all.filter((r) => r.cls !== "firm").map((r) => ({ id: r.id, n: r.n, k: r.k, kind: r.kind, cls: r.cls, why: r.why, mob: mobile(r.mob), em: email(r.em), held: [r.mob && "phone", r.em && "email", r.addr && "address", (r.pan || r.gstin) && "PAN/GSTIN", r.bank && "bank account"].filter(Boolean) }));
  const vend = all.filter((r) => r.k === "Vendor"), procs = vend.map((r) => { const m = PROC.find(([re]) => re.test(r.n)); return m && { n: r.n, role: m[1], data: m[2] }; }).filter(Boolean);
  const cnt = (k) => all.filter((r) => r.k === k).length, pp = (k) => ppl.filter((r) => r.k === k).length, staff = cnt("Employee"), soc = cnt("Member") > 0;
  const G = [["Customer", "Customers", "Orders, invoices, collections", "Contract; tax records by law"], ["Member", "Members", "Billing and notices", "Membership; consent for groups"], ["Vendor", "Vendors", "Purchases, payments, TDS", "Contract; tax records by law"], ["Employee", "Employees", "Payroll, tax, attendance", "Employment; labour and tax law"], ["Lender", "Lenders", "Loans and interest", "Contract"]];
  const has = (k) => ppl.filter((p) => p.k === k).flatMap((p) => p.held), uniq = (a) => [...new Set(a)];
  const noMob = ppl.filter((p) => !p.mob && !p.em).length, bank = ppl.filter((p) => p.held.includes("bank account")).length;
  return {
    key: "own", own: true, name, soc, staff, asof: now.toISOString().slice(0, 10), tally: { ledgers: rows.length, vouchers: null, debtors: cnt("Customer") + cnt("Member"), creditors: vend.length }, firms: all.length - ppl.length,
    A: { customers: cnt("Customer") + cnt("Member") > 0, web: false, marketing: false, cctv: false, vendors: procs.length > 0, abroad: false, children: false },
    why: { customers: `${pp("Customer") + pp("Member")} people found among ${cnt("Customer") + cnt("Member")} customer or member ledgers`, vendors: procs.length ? `${procs.length} vendors look like they handle personal data` : "No such vendor found. Add one if needed", web: "The books cannot show this. Switch on if you have a website form or chat", marketing: "The books cannot show this. Switch on if you send offers", cctv: "The books cannot show this", abroad: "The books cannot show this. Cloud software often stores data abroad", children: "The books cannot show this" },
    groups: G.filter(([k]) => cnt(k)).map(([k, l, use, basis]) => [l, `${cnt(k)} ledgers · ${pp(k)} people`, uniq(["name", ...has(k)]).join(", "), use, basis, "Tally"]), people: ppl, procs, dsr: [],
    risks: [noMob && ["No contact on file", `${noMob} people have no phone or email in the file, so a notice cannot reach them`, "Collect a phone or email, or hand over a printed notice"], bank && ["Bank details in the party master", `${bank} people have a bank account on file`, "Limit who can open the ledger master; mask accounts in reports"], staff && ["Employee data", `${staff} employee ledgers hold salary-related data`, "Restrict payroll ledgers and give staff their own notice"]].filter(Boolean),
    breach: "A copy of the party list is sent to the wrong person by email", affected: `${ppl.length} people`,
  };
}
