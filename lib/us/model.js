// A US client of the CPA & Advisory product: QuickBooks books in US dollars, calendar year, own checks.
// It is kept apart from lib/engine.js and lib/fin.js, which follow Tally books in rupees (April to March),
// so nothing here can change another company. Every figure comes from the client's data file.
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const neg = (n) => (n < 0 ? "−\u2060" : "");   // the joiner keeps the sign and the amount on one line
export const usd = (n) => `${neg(Math.round(n))}$${Math.round(Math.abs(n || 0)).toLocaleString("en-US")}`;
export const usd2 = (n) => `${neg(n)}$${Math.abs(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export function short(n) {
  if (n == null || !Number.isFinite(n)) return "—";
  const a = Math.abs(n);
  return a >= 999950 ? `${neg(n)}$${(a / 1e6).toFixed(2)}M` : a >= 1e4 ? `${neg(n)}$${(a / 1e3).toFixed(1)}K` : usd(n);
}
export const pct = (v, d = 1) => (v == null || !Number.isFinite(v) ? "—" : `${v.toFixed(d)}%`);
export const mdy = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : "");
const T = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const daysBetween = (a, b) => Math.round((T(b) - T(a)) / 864e5);
const sum = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0);

export const METRICS = { cash: ["Cash released", "#0E8F8E", "Cash to collect"], cost: ["Cost saved", "#2563EB", "Cost to save"], margin: ["Margin protected", "#B7791F", "Margin to protect"], risk: ["Risk prevented", "#B0476A", "Risk to stop"] };
export const AREA_LOOK = { rec: ["#2563EB", "receipt"], pay: ["#0E8F8E", "wallet"], gst: ["#A0661A", "scale"], proc: ["#6A55A8", "cart"], tax: ["#B0476A", "users"], inv: ["#4E7D2A", "box"], close: ["#4B5563", "report"], ctl: ["#C0563A", "shield"] };
export const SEV = { critical: 4, high: 3, medium: 2, low: 1 };
const OWNER = { low: "Accounts team", medium: "Controller", high: "Vice president", critical: "President" };

export const freshUs = () => ({ approved: {}, edits: {} });

// Findings with their check, area and outcome. A document already counted under another finding is shown but not added twice.
export function findings(D, state) {
  const seen = {}, rank = (u) => D.order.indexOf(u);
  const L = D.findings.slice().sort((a, b) => rank(a.uc) - rank(b.uc)).map((f) => {
    const c = D.checks[f.uc];
    let nc = f.nc || (f.plan ? "A proposal for approval, not money at stake" : "");
    if (!f.plan) for (const d of f.docs) {
      const k = d.split("#")[0];
      if (seen[k] && !nc && !d.includes("#")) nc = `Same document already counted under ${seen[k]}`;
      else if (!seen[k]) seen[k] = f.id;
    }
    return { ...f, amount: state.edits[f.id]?.amount ?? f.amt, area: c.a, check: c.n, metric: f.m || c.m, nc, owner: OWNER[f.sev], act: f.uc === "UC1" && f.internal ? "Payment matching" : c.act, then: c.then, closes: c.closes, within: c.within, rev: c.rev };
  });
  return L.sort((a, b) => (a.plan ? 1 : 0) - (b.plan ? 1 : 0) || SEV[b.sev] - SEV[a.sev] || rank(a.uc) - rank(b.uc) || b.amount - a.amount);
}
export const counted = (f) => !f.nc;
export const amountOf = (xs) => sum(xs.filter(counted), (f) => f.amount);

// ---- books
const ofType = (D, t) => D.pl.filter((r) => r.t === t);
export const account = (D, a) => D.pl.find((r) => r.a === a) || { m: [], b: [], tot: 0 };
const bal = (D, types, k = "c") => sum(D.bs.filter((r) => types.includes(r.t)), (r) => r[k]);
const one = (D, a, k = "c") => D.bs.find((r) => r.a === a)?.[k] || 0;
export const CURRENT_A = ["Bank", "Accounts Receivable", "Other Current Assets"], OTHER_A = ["Fixed Assets", "Other Assets"];
export const CURRENT_L = ["Accounts Payable", "Credit Card", "Other Current Liabilities"], LONG_L = ["Long Term Liabilities"];

// P&L for the year to date or one month (period = "ytd" or a month index). which: "m" actual, "b" budget.
export function pnl(D, period = "ytd", which = "m") {
  const v = (r) => (period === "ytd" ? sum(r[which]) : r[which][period] || 0), t = (x) => sum(ofType(D, x), v);
  const revenue = t("Income"), cogs = t("Cost of Goods Sold"), opex = t("Expenses"), other = t("Other Expense") - t("Other Income"), dep = v(account(D, "Depreciation"));
  const gross = revenue - cogs, operating = gross - opex;
  return { revenue, cogs, gross, opex, operating, other, net: operating - other, ebitda: operating + dep, dep };
}
export function plRows(D, period = "ytd") {
  const v = (r, k) => (period === "ytd" ? sum(r[k]) : r[k][period] || 0), A = pnl(D, period), B = pnl(D, period, "b"), rows = [];
  const sec = (label, t) => { rows.push({ l: label, sec: 1 }); for (const r of ofType(D, t)) { const a = v(r, "m"), b = v(r, "b"); if (a || b) rows.push({ l: r.a, a, b }); } };
  const tot = (l, k) => rows.push({ l, a: A[k], b: B[k], tot: 1 });
  sec("Income", "Income"); tot("Total income", "revenue"); sec("Cost of goods sold", "Cost of Goods Sold"); tot("Gross profit", "gross");
  sec("Expenses", "Expenses"); tot("Total expenses", "opex"); tot("Operating income", "operating"); sec("Other expense", "Other Expense"); tot("Net income", "net");
  return rows;
}
export function balanceRows(D) {
  const rows = [], add = (l, types, s = 1) => { rows.push({ l, sec: 1 }); for (const r of D.bs) if (types.includes(r.t) && (r.o || r.c)) rows.push({ l: r.a, a: s * r.c, b: s * r.o }); };
  const tot = (l, types, s = 1) => rows.push({ l, a: s * bal(D, types), b: s * bal(D, types, "o"), tot: 1 });
  add("Current assets", CURRENT_A); tot("Total current assets", CURRENT_A); add("Fixed and other assets", OTHER_A); tot("Total assets", [...CURRENT_A, ...OTHER_A]);
  add("Current liabilities", CURRENT_L, -1); tot("Total current liabilities", CURRENT_L, -1); add("Long-term liabilities", LONG_L, -1); tot("Total liabilities", [...CURRENT_L, ...LONG_L], -1);
  add("Equity", ["Equity"], -1); tot("Total liabilities and equity", [...CURRENT_L, ...LONG_L, "Equity"], -1);
  return rows;
}
// Indirect cash flow from the balance sheet movements.
export function cashFlow(D) {
  const ch = (...as) => -sum(as, (a) => one(D, a) - one(D, a, "o")), P = pnl(D);
  const operating = [["Net income", P.net], ["Add: depreciation", P.dep], ["Accounts receivable", ch("Accounts Receivable")], ["Undeposited funds", ch("Undeposited Funds")], ["Inventory", ch("Inventory Asset")], ["Prepaids and vendor deposits", ch("Prepaid Insurance", "Vendor Deposits")], ["Accounts payable and card", ch("Accounts Payable", "Business Credit Card")], ["Taxes, payroll and other liabilities", ch("Sales Tax Payable", "Payroll Liabilities", "Accrued Expenses", "Customer Deposits")]];
  const investing = [["Equipment purchases", -(bal(D, ["Fixed Assets"]) - bal(D, ["Fixed Assets"], "o") + P.dep)]];
  const financing = [["Line of credit, net", ch("Line of Credit")], ["Term loan repayments", ch("Term Loan")], ["Shareholder distributions", ch("Shareholder Distributions")]];
  const s = (x) => sum(x, (r) => r[1]), o = { opening: bal(D, ["Bank"], "o"), closing: bal(D, ["Bank"]), lines: { operating, investing, financing }, operating: s(operating), investing: s(investing), financing: s(financing) };
  return { ...o, net: o.operating + o.investing + o.financing };
}
export const BUCKETS = [["Not due", -1e9, 0], ["1-30", 0, 30], ["31-60", 30, 60], ["61-90", 60, 90], ["Over 90", 90, 1e9]];
export const ageing = (D, list = D.ar) => BUCKETS.map(([bucket, a, b]) => ({ bucket, amount: sum(list.filter((i) => { const d = daysBetween(i.due, D.asOf); return d > a && d <= b; }), (i) => i.bal) }));
export function byParty(list, key) {
  const m = {}; for (const i of list) m[i[key]] = (m[i[key]] || 0) + i.bal;
  return Object.entries(m).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
}
export function position(D) {
  const P = pnl(D), days = daysBetween(D.from, D.asOf) + 1, ca = bal(D, CURRENT_A), cl = -bal(D, CURRENT_L), late = D.ar.filter((i) => daysBetween(i.due, D.asOf) > 0);
  const receivables = one(D, "Accounts Receivable"), payables = -one(D, "Accounts Payable"), stock = one(D, "Inventory Asset"), loc = -one(D, "Line of Credit"), loan = -one(D, "Term Loan");
  return { days, cash: bal(D, ["Bank"]), cashOpen: bal(D, ["Bank"], "o"), receivables, receivablesOpen: one(D, "Accounts Receivable", "o"), payables, payablesOpen: -one(D, "Accounts Payable", "o"), stock, stockOpen: one(D, "Inventory Asset", "o"), loc, locOpen: -one(D, "Line of Credit", "o"), loan, debt: loc + loan,
    ca, cl, wc: ca - cl, wcOpen: bal(D, CURRENT_A, "o") + bal(D, CURRENT_L, "o"), current: ca / cl, overdue: sum(late, (i) => i.bal), over60: sum(late.filter((i) => daysBetween(i.due, D.asOf) > 60), (i) => i.bal),
    dso: (receivables / P.revenue) * days, dio: (stock / P.cogs) * days, dpo: (payables / P.cogs) * days };
}
// The numbers after approvals. all = true: as if every open action were approved.
export function effect(D, L, state, all = false) {
  const p = position(D), c = L.filter(counted), done = c.filter((f) => all || state.approved[f.id]), am = (xs) => sum(xs, (f) => f.amount);
  const collected = am(done.filter((f) => f.uc === "UC1")), cashIn = am(done.filter((f) => f.metric === "cash" && !f.banked));   // a receipt already in the bank adds no new cash
  const by = Object.fromEntries(Object.keys(METRICS).map((k) => [k, am(done.filter((f) => f.metric === k))]));
  return { cash: p.cash + cashIn, overdue: p.overdue - collected, dso: ((p.receivables - collected) / pnl(D).revenue) * p.days, atStake: all ? 0 : am(c.filter((f) => !state.approved[f.id])), found: am(c), value: am(done), by, done: L.filter((f) => state.approved[f.id]).length, total: L.length };
}
export function kpis(D, period) {
  const P = pnl(D, period), B = pnl(D, period, "b"), p = position(D), ytd = period === "ytd", e = D.ends, i = ytd ? D.pl[0].m.length - 1 : period, end = e[i + 1], prev = ytd ? e[0] : e[i], pl = ytd ? mdy(D.opening) : i ? MONTHS[i - 1] : mdy(D.opening);
  const c = (id, label, value, pv, prevLabel, good, how, ctx, o = {}) => ({ id, label, value, prev: pv, prevLabel, change: value - pv, changePct: pv > 0 && o.unit !== "%" ? ((value - pv) / pv) * 100 : null, good, how, ctx, ...o });
  const at = (f) => D.pl[0].m.map((_, k) => ({ k: MONTHS[k], v: f(k) })), m = (a, b) => (b ? (a / b) * 100 : 0);
  return [
    c("revenue", "Total revenue", P.revenue, B.revenue, "budget", 1, "All income accounts, net of sales discounts, excluding sales tax.", "Sales, installation, design and freight", { spark: at((k) => pnl(D, k).revenue) }),
    c("net", "Net income", P.net, B.net, "budget", 1, "Operating income less interest. An S corporation's income tax is paid by its shareholders.", `${pct(m(P.net, P.revenue))} of revenue`, { spark: at((k) => pnl(D, k).net) }),
    c("gm", "Gross profit margin", m(P.gross, P.revenue), m(B.gross, B.revenue), "budget", 1, "Gross profit / revenue. Cost of goods sold is posted with every invoice (FIFO).", `Gross profit ${short(P.gross)}`, { unit: "%" }),
    c("ebitda", "EBITDA", P.ebitda, B.ebitda, "budget", 1, "Operating income before depreciation.", `${pct(m(P.ebitda, P.revenue))} margin · operating income ${short(P.operating)}`),
    c("cash", "Cash in bank", end.cash, prev.cash, pl, 1, "Operating and payroll checking at the period end.", `Line of credit ${short(end.loc)} drawn of ${short(D.locLimit)}`, { spark: at((k) => D.ends[k + 1].cash) }),
    c("rec", "Accounts receivable", end.rec, prev.rec, pl, -1, "Customer balances in the ledger at the period end.", `${Math.round(p.dso)} days of sales · ${short(p.overdue)} past due at ${mdy(D.asOf)}`),
    c("pay", "Accounts payable", end.pay, prev.pay, pl, 0, "Vendor balances in the ledger at the period end.", `${Math.round(p.dpo)} days of cost of goods sold`),
    c("nwc", "Working capital", p.wc, p.wcOpen, mdy(D.opening), 1, "Current assets less current liabilities, at the books date.", `Current ratio ${p.current.toFixed(2)} at ${mdy(D.asOf)}`),
  ];
}
export function attention(D, L) {
  const P = pnl(D), B = pnl(D, "ytd", "b"), p = position(D), adj = D.aje.reduce((s, a) => s + a[3], 0), fraud = L.filter((f) => f.area === "ctl" && f.kind === "fraud").length, out = (P.cogs + P.opex - P.dep) / p.days;
  return [
    ["act", `${short(p.overdue)} of receivables is past due`, `${pct((p.overdue / p.receivables) * 100, 0)} of the total; ${short(p.over60)} is more than 60 days late.`, ["fa", "wc"]],
    ["act", `${fraud} possible fraud patterns`, "An unverified bank change, a vendor at an employee's address and an unsupported revenue entry.", ["area", "ctl"]],
    ["act", "Colorado sales tax registration", "Sales into the state passed $100,000 with no tax collected.", ["area", "gst"]],
    ["watch", "November is not ready to close", `Proposed entries change net income by ${usd(adj)}.`, ["reports", "aje"]],
    ["watch", `Operating income is ${short(Math.abs(P.operating - B.operating))} ${P.operating < B.operating ? "below" : "ahead of"} budget`, `${short(P.operating)} against ${short(B.operating)}. Gross margin ${pct((P.gross / P.revenue) * 100)} against ${pct((B.gross / B.revenue) * 100)}.`, ["reports", "statements"]],
    ["watch", `Cash covers ${Math.round(p.cash / out)} days of costs`, `${short(p.cash)} in the bank and ${short(D.locLimit - p.loc)} unused on the line of credit.`, ["fa", "cash"]],
    ["good", `Revenue is ${pct((P.revenue / B.revenue - 1) * 100)} ahead of budget`, `${short(P.revenue)} against ${short(B.revenue)} planned.`, ["reports", "statements"]],
  ];
}
export function reports(D, L, state) {
  const r2 = (v) => (v == null ? "" : Math.round(v * 100) / 100), cf = cashFlow(D), st = (f) => (state.approved[f.id] ? "Approved" : "Open");
  return [
    ["pl", "Profit and loss against budget", "Every account, year to date", [["Account", "Actual", "Budget", "Difference"], ...plRows(D).map((r) => (r.sec ? [r.l] : [r.l, r2(r.a), r2(r.b), r2(r.a - r.b)]))], "or"],
    ["bs", "Balance sheet", `${mdy(D.asOf)} and ${mdy(D.opening)}`, [["Account", mdy(D.asOf), mdy(D.opening)], ...balanceRows(D).map((r) => (r.sec ? [r.l] : [r.l, r2(r.a), r2(r.b)]))], "or"],
    ["cf", "Cash flow statement", "Indirect method, year to date", [["Line", "Amount"], ["Opening cash", r2(cf.opening)], ...["operating", "investing", "financing"].flatMap((k) => [...cf.lines[k].map((l) => [l[0], r2(l[1])]), [`Net ${k}`, r2(cf[k])]]), ["Closing cash", r2(cf.closing)]], "or"],
    ["rec", "Bank reconciliation", "Operating Checking", [["Line", "Amount"], ...D.rec.filter((r) => r[0])], "or"],
    ["aje", "Proposed adjusting entries", "For the CPA, with the effect on net income", [["Entry", "Debit", "Credit", "Effect on net income"], ...D.aje], "or"],
    ["fc", "13-week cash forecast", "Operating account: receipts, payments and balance by week", [["Week", "Starting", "Cash in", "Cash out", "Balance"], ...D.weeks], "or"],
    ["tax", "Sales tax review", "Exempt, resale and out-of-state customers", [D.records.UC6.h, ...D.records.UC6.r], "ora"],
    ["run", "Payment run proposal", "What to pay, hold or leave for later", [["Bill", "Vendor", "Due", "Balance", "Decision", "Pay", "Why"], ...D.run], "ora"],
    ["find", "Action report", "Every finding with its owner and status", [["ID", "Check", "Party", "Finding", "Severity", "Amount", "Counted in totals", "Owner", "Status"], ...L.map((f) => [f.id, f.check, f.party, f.title, f.sev, r2(f.amount), f.nc ? `No: ${f.nc}` : "Yes", f.owner, st(f)])], "ora"],
    ["mail", "Message drafts", "The prepared messages", [["ID", "Party", "Internal", "Subject", "Message"], ...L.map((f) => [f.id, f.party, f.internal ? "Yes" : "No", f.mail.s, f.mail.b])], "ora"],
    ["cov", "Check coverage", "What ran and what needs more records", [["Check", "Name", "Status", "Findings", "Note"], ...D.coverage.map((c) => [c[0], c[1], { run: "Ran", clean: "Nothing to flag", miss: "Needs records" }[c[2]], L.filter((f) => f.uc === c[0]).length, c[3]])], "ora"],
  ];
}
