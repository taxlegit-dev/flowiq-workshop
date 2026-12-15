// FlowIQ financial calculation layer: the one place every financial page, export and insight reads from.
// Input: the selected company's data (seedFull). Its "cfo" block comes from the FlowIQ Automation run, which
// rebuilds the trial balance from Tally (ledger opening balances + vouchers) and classifies ledgers by their
// Tally group (Sales Accounts, Purchase Accounts, Direct/Indirect Expenses and Incomes, Stock-in-hand, ...).
// Nothing here invents a figure: a value that the books do not carry is returned as null and shown as "not available".
//
// Calculation policy (shown in Settings > Financial configuration):
//  Revenue            = Sales Accounts group, net of sales returns (credit notes), excluding GST.
//  Cost of sales      = opening stock + purchases + direct expenses - closing stock.
//  Gross profit       = revenue - cost of sales.
//  EBITDA             = gross profit - operating (indirect) expenses. Other income is kept below EBITDA.
//  Operating profit   = EBITDA - depreciation (EBIT before other income).
//  Net profit         = operating profit + other income - finance costs (before tax; tax is not booked in-year).
//  Cash flow          = indirect method from the balance-sheet movements between 1 Apr and the books date;
//                       contra entries and transfers between own bank accounts cancel out; OD is financing.
//  Balance-sheet items are as at the books date; P&L items cover 1 Apr to the books date (or the chosen month).

const n = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const pct = (a, b) => (b ? (a / b) * 100 : null);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso) => { if (!iso) return ""; const d = new Date(iso + (String(iso).length === 10 ? "T00:00:00" : "")); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const fyOf = (iso) => { const d = new Date(iso); const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `FY ${y}-${String((y + 1) % 100).padStart(2, "0")}`; };
const ym = (label) => { const [m, y] = String(label).split(" "); return `${y}-${String(MONTHS.indexOf(m) + 1).padStart(2, "0")}`; };

// Depreciation credited straight to the asset ledgers (no accumulated-depreciation ledger) shows up in the
// cash flow as assets "sold". Move it back to operating so investing shows only real purchases and sales.
function reclassDepreciation(cf, dep) {
  const lines = JSON.parse(JSON.stringify(cf.lines || {}));
  const notes = [];
  const op = lines.operating || [], inv = lines.investing || [];
  const dl = op.find((l) => /depreciation/i.test(l[0])), fa = inv.find((l) => /fixed assets/i.test(l[0]));
  let operating = n(cf.operating), investing = n(cf.investing);
  if (dep > 0 && dl && Math.abs(n(dl[1])) < 1 && fa && n(fa[1]) > 0) {
    dl[1] = dep; fa[1] = n(fa[1]) - dep; operating += dep; investing -= dep;
    dl[0] = "Add: depreciation charged in the P&L";
    fa[0] = "Fixed assets bought / sold (after taking out depreciation credited to the asset ledgers)";
    notes.push(`Depreciation of ${Math.round(dep).toLocaleString("en-IN")} is credited directly to the asset ledgers in Tally, so it was moved from investing to operating. Net cash is unchanged.`);
  }
  return { operating, investing, lines, notes };
}

export function finModel(d) {
  const F = d?.cfo;
  const pos = d?.position || {};
  const asOf = d?.asOf || pos.as_on;
  const out = {
    available: !!(F && F.available), asOf, fy: fyOf((F && F.from) || pos.period_from || asOf),
    from: (F && F.from) || pos.period_from, to: (F && F.to) || asOf, days: (F && F.days) || pos.days,
    company: d?.company,
  };
  // Balances as at the books date (trial balance rebuilt from Tally).
  out.bal = {
    cash: pos.cash_bank ?? null, receivables: pos.receivables ?? null, payables: pos.payables ?? null,
    advFromCustomers: pos.advances_from_customers ?? null, advToVendors: pos.advances_to_vendors ?? null,
    duties: pos.duties_taxes_net ?? null, gstInput: pos.gst_input_balance ?? null,
    funds: pos.society_funds ?? null, fds: pos.fixed_deposits ?? null,
  };
  out.ageing = (d?.ageing || []).map((b) => ({ bucket: b.bucket, amount: n(b.amount) }));
  out.ageTotal = out.ageing.reduce((s, b) => s + b.amount, 0);
  out.overdue = out.ageing.filter((b) => b.bucket !== "Not due").reduce((s, b) => s + b.amount, 0);
  out.over60 = out.ageing.filter((b) => ["61-90", "91-180", "180+"].includes(b.bucket)).reduce((s, b) => s + b.amount, 0);
  out.topOverdue = (d?.top_overdue || []).map((p) => ({ party: p.party, overdue: n(p.billwise_overdue), balance: n(p.ledger_balance) }));
  out.billing = (d?.monthly || []).map((m) => ({ m: m.m, sales: n(m.sales), returns: n(m.credit_notes), receipts: n(m.receipts), purchases: n(m.purchases), payments: n(m.payments) }));
  out.daily = d?.daily || [];
  out.health = d?.health_checks || [];
  out.source = d?.source || null;
  if (!out.available) return out;

  const p = F.pl;
  out.pl = {
    revenue: n(p.revenue), otherIncome: n(p.other_income), openingStock: n(p.opening_stock), purchases: n(p.purchases),
    directExp: n(p.direct_exp), closingStock: n(p.closing_stock), cogs: n(p.cogs), grossProfit: n(p.gross_profit),
    opex: n(p.operating_exp), ebitda: n(p.ebitda), depreciation: n(p.depreciation), ebit: n(p.operating_profit),
    finance: n(p.finance_costs), netProfit: n(p.net_profit),
  };
  out.pl.totalExpenses = out.pl.cogs + out.pl.opex + out.pl.depreciation + out.pl.finance;
  out.margin = {
    gross: pct(out.pl.grossProfit, out.pl.revenue), ebitda: pct(out.pl.ebitda, out.pl.revenue),
    operating: pct(out.pl.ebit, out.pl.revenue), net: pct(out.pl.netProfit, out.pl.revenue),
  };
  out.months = (F.months || []).map((m) => {
    const rev = n(m.revenue), costs = n(m.purchases_direct) + n(m.operating_exp);
    return {
      key: ym(m.month), label: m.month.split(" ")[0], month: m.month, to: m.to, full: !!m.full,
      revenue: rev, otherIncome: n(m.other_income), purchasesDirect: n(m.purchases_direct), opex: n(m.operating_exp),
      finance: n(m.finance_costs), depreciation: n(m.depreciation), cash: n(m.cash_bank_end), od: n(m.od_end),
      beforeStock: n(m.result_before_stock), costs, totalOut: costs + n(m.finance_costs) + n(m.depreciation),
    };
  });
  out.heads = { operating: (F.cost_heads?.operating || []).map((h) => ({ head: h.head, amount: n(h.amount) })), direct: (F.cost_heads?.direct || []).map((h) => ({ head: h.head, amount: n(h.amount) })) };
  const cf = reclassDepreciation(F.cash_flow, out.pl.depreciation);
  out.cf = {
    operating: cf.operating, investing: cf.investing, financing: n(F.cash_flow.financing),
    opening: n(F.cash_flow.opening_cash), closing: n(F.cash_flow.closing_cash), lines: cf.lines, notes: cf.notes,
  };
  out.cf.net = out.cf.operating + out.cf.investing + out.cf.financing;
  out.cf.tie = Math.round(out.cf.opening + out.cf.net - out.cf.closing);
  const capex = (cf.lines.investing || []).filter((l) => /fixed assets/i.test(l[0])).reduce((s, l) => s + Math.min(0, n(l[1])), 0);
  out.cf.capex = capex;                                        // negative = bought
  out.cf.fcf = out.cf.operating + capex;
  const W = F.wc;
  const pair = (x) => ({ start: n(x?.[0]), now: n(x?.[1]) });
  out.wc = { debtors: pair(W.debtors), stock: pair(W.stock), creditors: pair(W.creditors), od: pair(W.od), net: pair(W.net_wc), dso: W.dso, dpo: W.dpo, dio: W.dio, ccc: W.ccc };
  out.tie = F.tie || {};
  out.cashStart = out.cf.opening;
  const io = (v) => `${v >= 0 ? "brought in" : "used"} ${short(Math.abs(v))}`;
  out.summary = [
    `Revenue ${short(out.pl.revenue)} for ${fmtDate(out.from)} to ${fmtDate(out.to)}; gross margin ${out.margin.gross.toFixed(1)}%, operating margin ${out.margin.operating.toFixed(1)}%, net margin ${out.margin.net.toFixed(1)}% (${out.pl.netProfit >= 0 ? "profit" : "loss"} ${short(Math.abs(out.pl.netProfit))} before tax).`,
    `Cash and bank ${out.cf.closing >= out.cf.opening ? "rose" : "fell"} by ${short(Math.abs(out.cf.closing - out.cf.opening))} to ${short(out.cf.closing)}: operations ${io(out.cf.operating)}, investing ${io(out.cf.investing)}, financing ${io(out.cf.financing)}.`,
    `Cash conversion cycle ${Math.round(W.ccc)} days: customers ${Math.round(W.dso)} days, stock ${Math.round(W.dio)} days, suppliers ${Math.round(W.dpo)} days.`,
  ];
  return out;
}

// -------- period selection: "ytd" or a month key "2026-10"
export function periodOptions(M) {
  const o = [{ k: "ytd", label: `Year to date (${fmtDate(M.from)} to ${fmtDate(M.to)})` }];
  for (const m of [...(M.months || [])].reverse()) o.push({ k: m.key, label: `${m.month}${m.full ? "" : ` (to ${fmtDate(m.to)})`}` });
  return o;
}
const prevMonth = (M, k) => { const i = M.months.findIndex((m) => m.key === k); return i > 0 ? M.months[i - 1] : null; };

// KPI value with its comparison. good: +1 if higher is better, -1 if lower is better, 0 if it depends.
function card(id, label, value, prev, prevLabel, opt = {}) {
  const ch = value != null && prev != null ? value - prev : null;
  const chPct = ch != null && prev ? (ch / Math.abs(prev)) * 100 : null;
  return { id, label, value, prev, prevLabel, change: ch, changePct: prev > 0 && value >= 0 ? chPct : null, ...opt };
}

export function kpis(M, period = "ytd") {
  if (!M.available) {
    return [
      card("revenue", "Total revenue", null, null, ""), card("net", "Net profit", null, null, ""), card("gm", "Gross profit margin", null, null, "", { unit: "%" }),
      card("ebitda", "EBITDA", null, null, ""),
      card("cash", "Cash and bank", M.bal.cash, null, "", { good: 1, asAt: M.asOf }),
      card("rec", "Trade receivables", M.bal.receivables, null, "", { good: -1, asAt: M.asOf }),
      card("pay", "Trade payables", M.bal.payables, null, "", { good: 0, asAt: M.asOf }),
      card("nwc", "Net working capital", null, null, ""),
    ];
  }
  const ytd = period === "ytd";
  const m = ytd ? null : M.months.find((x) => x.key === period);
  const pm = ytd ? null : prevMonth(M, period);
  const spark = (f) => M.months.map((x) => ({ k: x.label, v: f(x), full: x.full }));
  const P = M.pl;
  const cards = [];
  if (ytd) {
    const last = M.months.filter((x) => x.full).slice(-2);
    const mom = last.length === 2 ? { label: `${last[1].month} vs ${last[0].month}`, a: last[0].revenue, b: last[1].revenue } : null;
    cards.push(card("revenue", "Total revenue", P.revenue, null, "", { good: 1, spark: spark((x) => x.revenue).filter((x) => x.full), mom, ctx: `${M.days} days · Sales Accounts net of returns` }));
    cards.push(card("net", "Net profit", P.netProfit, null, "", { good: 1, ctx: `${M.margin.net?.toFixed(1)}% of revenue · before tax` }));
    cards.push(card("gm", "Gross profit margin", M.margin.gross, null, "", { unit: "%", good: 1, ctx: `Gross profit ${short(P.grossProfit)} on cost of sales ${short(P.cogs)}` }));
    cards.push(card("ebitda", "EBITDA", P.ebitda, null, "", { good: 1, ctx: `${M.margin.ebitda?.toFixed(1)}% margin · operating profit ${short(P.ebit)}` }));
  } else {
    const na = "Needs month-end stock: monthly gross profit is not in the books";
    cards.push(card("revenue", "Total revenue", m.revenue, pm?.revenue ?? null, pm ? pm.month : "", { good: 1, spark: spark((x) => x.revenue), ctx: m.full ? "Full month" : `Part month to ${fmtDate(m.to)}`, partial: !m.full }));
    cards.push(card("net", "Net profit", null, null, "", { na }));
    cards.push(card("gm", "Gross profit margin", null, null, "", { unit: "%", na }));
    cards.push(card("ebitda", "EBITDA", null, null, "", { na }));
  }
  const cashPrev = ytd ? M.cashStart : pm?.cash ?? null;
  const cashNow = ytd ? M.bal.cash : m.cash;
  cards.push(card("cash", "Cash and bank", cashNow, cashPrev, ytd ? `1 Apr` : pm?.month || "", { good: 1, spark: spark((x) => x.cash), asAt: ytd ? M.asOf : m.to,
    ctx: (ytd ? M.wc.od.now : m.od) ? `Overdraft / cash credit ${short(ytd ? M.wc.od.now : m.od)} not netted` : "No overdraft used" }));
  const bsNote = ytd ? null : `Shown as at ${fmtDate(M.asOf)}: month-end balances are not in the export`;
  cards.push(card("rec", "Trade receivables", M.bal.receivables, M.wc.debtors.start, "1 Apr", { good: -1, asAt: M.asOf, note: bsNote, ctx: `${M.wc.dso} days of sales · ${short(M.overdue)} overdue` }));
  cards.push(card("pay", "Trade payables", M.bal.payables, M.wc.creditors.start, "1 Apr", { good: 0, asAt: M.asOf, note: bsNote, ctx: `${M.wc.dpo} days of purchases` }));
  cards.push(card("nwc", "Net working capital", M.wc.net.now, M.wc.net.start, "1 Apr", { good: 0, asAt: M.asOf, note: bsNote, ctx: `Debtors + stock - creditors · cycle ${Math.round(M.wc.ccc)} days` }));
  return cards;
}

// How each KPI is worked out (tooltips and Settings > Financial configuration).
export const METHOD = {
  revenue: "Sales Accounts group in Tally for the period, net of sales returns (credit notes), excluding GST. Not the total of sales vouchers.",
  net: "Operating profit + other income - finance costs. Before income tax, which is not booked during the year.",
  gm: "Gross profit / revenue. Gross profit = revenue - (opening stock + purchases + direct expenses - closing stock).",
  ebitda: "Gross profit - operating (indirect) expenses, before depreciation, finance costs and other income.",
  cash: "Cash-in-hand and bank account balances at the date. Overdraft and cash-credit accounts are shown separately, not netted.",
  rec: "Sundry Debtors ledger balances at the books date (before customer advances). Ageing uses bill-wise outstanding.",
  pay: "Sundry Creditors ledger balances at the books date (before supplier advances).",
  nwc: "Trade debtors (net of customer advances) + closing stock - trade creditors (net of supplier advances). Cash and overdraft excluded.",
};

// Is the change good, bad or neutral for this KPI?
export function tone(c) {
  if (c.change == null || !c.change || !c.good) return "neu";
  return c.change * c.good > 0 ? "up" : "down";
}

export function short(v) {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(1)} L`;
  return `${s}₹${Math.round(a).toLocaleString("en-IN")}`;
}

// -------- diagnostics for Financial Health. Thresholds are the user's (Settings), not industry benchmarks.
export const DEFAULT_THRESHOLDS = {
  gmWatch: 15, npWatch: 0, icrWatch: 3, icrAct: 1.5, dsoWatch: 45, dsoAct: 75, cccWatch: 60, over60Watch: 10,
  stockGrowthWatch: 25, odGrowthWatch: 50, conc1Watch: 15, conc5Watch: 50, cashConvWatch: 50, expenseJumpWatch: 25,
};

export function ratios(M) {
  if (!M.available) return null;
  const P = M.pl, W = M.wc;
  const currentAssets = W.debtors.now + W.stock.now + n(M.bal.cash) + n(M.bal.advToVendors) + Math.max(0, n(M.bal.gstInput));
  const currentLiab = W.creditors.now + W.od.now + n(M.bal.advFromCustomers) + Math.max(0, -n(M.bal.duties));
  const top = M.topOverdue.slice().sort((a, b) => b.balance - a.balance);
  const recBase = n(M.bal.receivables);
  return {
    gross: M.margin.gross, ebitda: M.margin.ebitda, operating: M.margin.operating, net: M.margin.net,
    current: currentLiab ? currentAssets / currentLiab : null, currentAssets, currentLiab,
    quick: currentLiab ? (currentAssets - W.stock.now) / currentLiab : null,
    icr: P.finance > 0 && P.ebitda > 0 ? P.ebitda / P.finance : null, icrEbit: P.finance > 0 && P.ebit > 0 ? P.ebit / P.finance : null, noCover: P.finance > 0 && P.ebitda <= 0,
    odToEbitda: P.ebitda > 0 ? (W.od.now / (P.ebitda * 365 / M.days)) : null,
    cashConv: P.netProfit > 0 ? (M.cf.operating / P.netProfit) * 100 : null,
    ocfToEbitda: P.ebitda > 0 ? (M.cf.operating / P.ebitda) * 100 : null,
    fcf: M.cf.fcf,
    dso: W.dso, dpo: W.dpo, dio: W.dio, ccc: W.ccc,
    overduePct: M.ageTotal ? (M.overdue / M.ageTotal) * 100 : null, over60Pct: M.ageTotal ? (M.over60 / M.ageTotal) * 100 : null,
    top1: recBase && top[0] ? { party: top[0].party, pct: (top[0].balance / recBase) * 100 } : null,
    top5: recBase && top.length ? { pct: (top.slice(0, 5).reduce((s, x) => s + x.balance, 0) / recBase) * 100, n: Math.min(5, top.length) } : null,
    stockGrowth: W.stock.start ? ((W.stock.now - W.stock.start) / W.stock.start) * 100 : null,
    odGrowth: W.od.start ? ((W.od.now - W.od.start) / W.od.start) * 100 : (W.od.now > 0 ? Infinity : null),
  };
}

// -------- management insights: each one traceable to the figures it quotes.
export function insights(M, T = DEFAULT_THRESHOLDS, actionHub = null) {
  if (!M.available) return [];
  const R = ratios(M), P = M.pl, W = M.wc, out = [];
  const per = `${fmtDate(M.from)} to ${fmtDate(M.to)}`;
  const full = M.months.filter((m) => m.full);
  const add = (x) => out.push({ id: x.id, level: x.level, ...x });
  // 1. Revenue growth with falling profitability (monthly result before stock movement)
  if (full.length >= 4) {
    const last = full[full.length - 1], prev3 = full.slice(-4, -1);
    const avg = prev3.reduce((s, m) => s + m.revenue, 0) / 3;
    const ch = avg ? ((last.revenue - avg) / avg) * 100 : 0;
    const mAvg = prev3.reduce((s, m) => s + (m.revenue ? (m.revenue - m.opex - m.finance - m.depreciation) / m.revenue : 0), 0) / 3 * 100;
    const mLast = last.revenue ? ((last.revenue - last.opex - last.finance - last.depreciation) / last.revenue) * 100 : 0;
    if (Math.abs(ch) >= 10) add({
      id: "rev-trend", level: ch > 0 ? "good" : "watch", area: "Revenue", fn: "Sales / finance head",
      title: `Revenue ${ch > 0 ? "up" : "down"} ${Math.abs(ch).toFixed(0)}% in ${last.month}`,
      evidence: `${short(last.revenue)} in ${last.month} against an average of ${short(avg)} for ${prev3[0].label}-${prev3[2].label}.`,
      compare: `${last.month} vs the previous three full months`,
      cause: ch > 0 && mLast < mAvg - 2 ? `Revenue rose but revenue less operating, finance and depreciation costs fell from ${mAvg.toFixed(1)}% to ${mLast.toFixed(1)}% of revenue: overheads grew faster than sales.` : "Monthly Sales Accounts total moved; check the customer mix in the sales register.",
      impact: last.revenue - avg, action: ch > 0 ? "Check that the higher sales are being collected on terms (see receivables)." : "Review the order book and the customers who bought less.",
      refs: ["Sales Accounts group (monthly)", "Indirect Expenses group (monthly)"], tab: "revenue",
    });
  }
  // 2. Operating loss / thin margins
  if (P.ebit < 0) add({
    id: "op-loss", level: "act", area: "Profitability", fn: "Finance head",
    title: "Operating loss", evidence: `Gross profit ${short(P.grossProfit)} is below operating expenses ${short(P.opex)} and depreciation ${short(P.depreciation)}; operating result ${short(P.ebit)}.`,
    compare: per, cause: `The largest operating cost heads are ${M.heads.operating.slice(0, 3).map((h) => `${h.head} (${short(h.amount)})`).join(", ")}.`,
    impact: -P.ebit, action: "Review the top cost heads against revenue and decide which to cut or re-price.", refs: ["Indirect Expenses group", "Sales Accounts group"], tab: "expense",
  });
  else if (M.margin.gross != null && M.margin.gross < T.gmWatch) add({
    id: "gm-thin", level: "watch", area: "Profitability", fn: "Finance head / purchasing",
    title: `Gross margin ${M.margin.gross.toFixed(1)}%`, evidence: `Gross profit ${short(P.grossProfit)} on revenue ${short(P.revenue)}; cost of sales ${short(P.cogs)}.`,
    compare: per, cause: `Below your ${T.gmWatch}% watch level (set in Financial configuration).`, impact: null,
    action: "Compare purchase rates and direct costs with selling prices for the main products.", refs: ["Purchase Accounts", "Direct Expenses", "Sales Accounts"], tab: "profit",
  });
  // 3. Cash shortage despite profit
  if (P.netProfit > 0 && M.cf.operating < 0) add({
    id: "cash-vs-profit", level: "act", area: "Cash flow", fn: "Finance head / collections",
    title: "Profit is not turning into cash", evidence: `Net profit ${short(P.netProfit)} but operating cash flow ${short(M.cf.operating)}.`,
    compare: per, cause: (M.cf.lines.operating || []).filter((l) => n(l[1]) < 0).sort((a, b) => n(a[1]) - n(b[1])).slice(0, 2).map((l) => `${l[0].replace(/^\(Increase\) \/ decrease in /, "increase in ")} ${short(-n(l[1]))}`).join("; "),
    impact: -M.cf.operating, action: "Collect overdue receivables and slow stock purchases until operating cash is positive.", refs: ["Cash flow statement (indirect)", "Sundry Debtors", "Stock-in-hand"], tab: "cash",
  });
  else if (R.cashConv != null && R.cashConv < T.cashConvWatch) add({
    id: "cash-conv", level: "watch", area: "Cash flow", fn: "Finance head",
    title: `Only ${R.cashConv.toFixed(0)}% of profit came in as cash`, evidence: `Operating cash flow ${short(M.cf.operating)} against net profit ${short(P.netProfit)}.`,
    compare: per, cause: (M.cf.lines.operating || []).filter((l) => n(l[1]) < 0).sort((a, b) => n(a[1]) - n(b[1])).slice(0, 2).map((l) => `${l[0].replace(/^\(Increase\) \/ decrease in /, "more ")} ${short(-n(l[1]))}`).join("; "),
    impact: P.netProfit - M.cf.operating, action: "Look at what is tying up the cash: stock and debtors growth are the usual causes.", refs: ["Cash flow statement (indirect)"], tab: "cash",
  });
  // 4. Stock building up
  if (R.stockGrowth != null && R.stockGrowth >= T.stockGrowthWatch) add({
    id: "stock", level: "watch", area: "Working capital", fn: "Stores / purchase head",
    title: "Stock building up", evidence: `Stock ${short(W.stock.start)} on 1 Apr, ${short(W.stock.now)} now (+${R.stockGrowth.toFixed(0)}%); ${Math.round(W.dio)} days of cost of sales.`,
    compare: "1 Apr vs books date", cause: P.purchases + P.directExp > P.cogs ? `Purchases and direct costs (${short(P.purchases + P.directExp)}) ran ahead of cost of sales (${short(P.cogs)}).` : "Closing stock valuation rose.",
    impact: W.stock.now - W.stock.start, action: "Hold new purchase orders for slow items and review the stock ageing by item.", refs: ["Stock-in-hand (closing stock)", "Purchase Accounts"], tab: "wc", createable: true,
  });
  // 5. Receivable days
  if (W.dso >= T.dsoWatch) add({
    id: "dso", level: W.dso >= T.dsoAct ? "act" : "watch", area: "Working capital", fn: "Collections (O2C)",
    title: `Customers take ${Math.round(W.dso)} days to pay`, evidence: `Receivables ${short(M.bal.receivables)}; ${short(M.overdue)} overdue, ${short(M.over60)} over 60 days.`,
    compare: `Debtors 1 Apr ${short(W.debtors.start)} vs ${short(W.debtors.now)} now`, cause: M.topOverdue.length ? `Largest overdue: ${M.topOverdue.slice(0, 3).map((x) => `${x.party} ${short(x.overdue)}`).join(", ")}.` : "See the ageing.",
    impact: M.overdue, action: "Approve the collection actions already prepared in the Action Hub.", refs: ["Sundry Debtors (bill-wise)"], tab: "wc", hub: "UC1",
  });
  // 6. Cash cycle gap
  if (W.dso - W.dpo >= 20) add({
    id: "gap", level: "watch", area: "Working capital", fn: "Finance head",
    title: "Customers pay slower than suppliers are paid", evidence: `Customers ${Math.round(W.dso)} days against suppliers ${Math.round(W.dpo)} days: a gap of ${Math.round(W.dso - W.dpo)} days.`,
    compare: "Books date", cause: "The gap is funded from cash or the overdraft.", impact: null,
    action: "Tighten credit terms on slow customers or agree longer terms with key suppliers.", refs: ["Sundry Debtors", "Sundry Creditors"], tab: "wc",
  });
  // 7. Overdraft reliance / interest cover
  if (W.od.now > 0 && (R.odGrowth === Infinity || (R.odGrowth != null && R.odGrowth >= T.odGrowthWatch))) add({
    id: "od", level: "watch", area: "Debt", fn: "Treasury / finance head",
    title: "More reliance on the overdraft", evidence: `Overdraft / cash credit ${short(W.od.start)} on 1 Apr, ${short(W.od.now)} now; finance costs ${short(P.finance)}.`,
    compare: "1 Apr vs books date", cause: `Financing brought in ${short(M.cf.financing)} while operating cash was ${short(M.cf.operating)}.`,
    impact: W.od.now - W.od.start, action: "Plan the overdraft back down from collections; check the limit and interest rate.", refs: ["Bank OD A/c / cash credit ledgers", "Finance costs"], tab: "cash", createable: true,
  });
  if (R.icr != null && R.icr < T.icrWatch) add({
    id: "icr", level: R.icr < T.icrAct ? "act" : "watch", area: "Debt", fn: "Finance head",
    title: `Interest cover ${R.icr.toFixed(1)}x`, evidence: `EBITDA ${short(P.ebitda)} against finance costs ${short(P.finance)}.`, compare: per,
    cause: "Earnings cover the interest only a few times.", impact: null, action: "Reduce borrowings or improve margins before adding debt.", refs: ["Finance costs"], tab: "health",
  });
  // 8. Expense jump in the latest full month
  if (full.length >= 4) {
    const last = full[full.length - 1], prev3 = full.slice(-4, -1);
    const avg = prev3.reduce((s, m) => s + m.opex, 0) / 3;
    const ch = avg ? ((last.opex - avg) / avg) * 100 : 0;
    if (ch >= T.expenseJumpWatch) add({
      id: "opex-jump", level: "watch", area: "Expenses", fn: "Finance head", title: `Operating expenses up ${ch.toFixed(0)}% in ${last.month}`,
      evidence: `${short(last.opex)} against an average of ${short(avg)} in the previous three months.`, compare: `${last.month} vs previous three full months`,
      cause: "Indirect Expenses group rose; the ledger detail is in Tally (Indirect Expenses for the month).", impact: last.opex - avg,
      action: "Check the month's indirect expense vouchers for one-off or wrongly classified items.", refs: ["Indirect Expenses group (monthly)"], tab: "expense", createable: true,
    });
  }
  // 9. Receivable concentration
  if (R.top1 && R.top1.pct >= T.conc1Watch) add({
    id: "conc", level: "watch", area: "Risk", fn: "Credit control", title: `${R.top1.party} is ${R.top1.pct.toFixed(0)}% of receivables`,
    evidence: `${R.top5.n === 1 ? "The only customer with a balance holds" : `Top ${R.top5.n} customers hold`} ${R.top5.pct.toFixed(0)}% of receivables of ${short(M.bal.receivables)}.`, compare: "Books date",
    cause: "Receivables depend on a few customers.", impact: null, action: "Review credit limits and security for the largest balances.", refs: ["Sundry Debtors (ledger balances)"], tab: "wc", hub: "UC2",
  });
  // 10. What FlowIQ found (bridge to the Action Hub)
  if (actionHub && actionHub.open > 0) add({
    id: "hub", level: "info", area: "Action Hub", fn: "All process owners", title: "Money FlowIQ found to act on",
    evidence: `${short(actionHub.atStake)} in ${actionHub.open} open issues from the process checks.`, compare: "Books date", cause: "Exceptions found in receivables, payables, GST and the other process checks.",
    impact: actionHub.atStake, action: "Review and approve in the Action Hub.", refs: ["FlowIQ process checks"], tab: "hub",
  });
  const rank = { act: 0, watch: 1, info: 2, good: 3 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

// -------- the money ledger of the Action Hub: identified vs approved vs realised, without double counting.
// A customer flagged by several receivable checks (overdue, over limit, still being billed) is the same money:
// it is counted once, at its largest amount, per party per business area.
export function exposure(findings, approved, areaOf, outcomes) {
  const best = {};
  for (const f of findings) {
    const k = `${areaOf(f.uc)}|${(f.party || f.id).toLowerCase()}`;
    const a = Number(f.amount) || 0;
    if (!best[k] || a > best[k].amount) best[k] = f;
  }
  const uniq = Object.values(best);
  const sum = (xs, g) => xs.reduce((s, f) => s + (g ? g(f) : Number(f.amount) || 0), 0);
  const gross = sum(findings), identified = sum(uniq);
  const approvedU = uniq.filter((f) => approved[f.id]);
  const potential = sum(uniq, (f) => Number(f.expected ?? f.amount) || 0);
  const T = outcomes?.total || {};
  return {
    gross, identified, overlap: gross - identified, potential,
    approvedN: approvedU.length, approved: sum(approvedU),
    realised: Number(T.realised) || 0, actioned: Number(T.actioned) || 0,
  };
}

// -------- CSV export from the same figures the pages show.
export function toCSV(rows) {
  return rows.map((r) => r.map((c) => { const s = c == null ? "" : String(c); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n");
}
export function statementRows(M) {
  if (!M.available) return [];
  const P = M.pl, r = (a, b) => [a, Math.round(b), M.pl.revenue ? ((b / M.pl.revenue) * 100).toFixed(1) + "%" : ""];
  return [
    ["Profit and loss", `${fmtDate(M.from)} to ${fmtDate(M.to)}`, "% of revenue"],
    r("Revenue (net of returns)", P.revenue), r("Opening stock", P.openingStock), r("Purchases", P.purchases), r("Direct expenses", P.directExp),
    r("Less: closing stock", -P.closingStock), r("Cost of sales", P.cogs), r("Gross profit", P.grossProfit), r("Operating expenses", P.opex),
    r("EBITDA", P.ebitda), r("Depreciation", P.depreciation), r("Operating profit (EBIT)", P.ebit), r("Other income", P.otherIncome),
    r("Finance costs", P.finance), r("Net profit before tax", P.netProfit),
  ];
}
