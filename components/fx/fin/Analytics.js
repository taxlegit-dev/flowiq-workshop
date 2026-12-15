"use client";
// Financial Analytics: revenue, profitability, expenses, cash flow and working capital, each from lib/fin.js.
// Where the books do not carry the detail (customer- or product-wise sales, cost centres, budgets, due dates)
// the section says what is missing instead of estimating it.
import { Ic, tip } from "../ui";
import { fmtDate, short } from "@/lib/fin";
import { Bars, C, Card, Empty, FinBar, HRows, Legend, Stat, Stmt, Waterfall, daysf, pctf } from "./kit";

export const FA_TABS = [["revenue", "Revenue", "trend"], ["profit", "Profitability", "scale"], ["expense", "Cost and expenses", "layers"], ["cash", "Cash flow and forecast", "wallet"], ["wc", "Working capital", "sync"]];
const g = (a, b) => (b ? ((a - b) / Math.abs(b)) * 100 : null);

export default function Analytics({ M, tab, setTab, period, setPeriod, sync, onExport, go, labels }) {
  return (
    <div className="fx-fi">
      <FinBar M={M} period={period} setPeriod={setPeriod} onExport={onExport} sync={sync} />
      <div className="fx-ftabs" role="tablist">
        {FA_TABS.map(([k, l, i]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Ic n={i} s={15} />{l}</button>)}
      </div>
      {!M.available && tab !== "wc" ? <Card icon="db" title="Not in this company's export"><Empty title="Profit and loss groups are not exported for this company" text="Balances, dues and process checks are live; P&L analytics appear once the Tally export includes the Sales, Purchase and Expense groups." /></Card>
        : tab === "revenue" ? <Revenue M={M} setPeriod={setPeriod} />
          : tab === "profit" ? <Profit M={M} go={go} />
            : tab === "expense" ? <Expense M={M} />
              : tab === "cash" ? <Cash M={M} />
                : <WC M={M} go={go} labels={labels} />}
    </div>
  );
}

function Revenue({ M, setPeriod }) {
  const ms = M.months, full = ms.filter((m) => m.full);
  const rows = ms.map((m, i) => ({ l: m.month + (m.full ? "" : " (part)"), v: [m.revenue, i ? pctf(g(m.revenue, ms[i - 1].revenue)) + (m.full && ms[i - 1].full ? "" : " ·part") : "—", pctf((m.revenue / M.pl.revenue) * 100)] }));
  const bill = M.billing.map((b) => ({ k: b.m.slice(5) + "/" + b.m.slice(2, 4), title: b.m, sales: b.sales, returns: b.returns, receipts: b.receipts }));
  const ret = M.billing.reduce((s, b) => s + b.returns, 0), gross = M.billing.reduce((s, b) => s + b.sales, 0);
  const avg = full.length ? full.reduce((s, m) => s + m.revenue, 0) / full.length : 0;
  const best = [...full].sort((a, b) => b.revenue - a.revenue)[0];
  return <>
    <div className="fx-strip four">
      <Stat l="Revenue" v={short(M.pl.revenue)} sub={`${fmtDate(M.from)} to ${fmtDate(M.to)}`} />
      <Stat l="Average full month" v={short(avg)} sub={`${full.length} full months`} />
      <Stat l="Best month" v={best ? short(best.revenue) : "—"} sub={best?.month} />
      <Stat l="Sales returns" v={gross ? pctf((ret / gross) * 100) : "—"} sub={`${short(ret)} credit notes on ${short(gross)} billed (incl. GST)`} />
    </div>
    <div className="fx-g2">
      <Card icon="trend" title="Revenue by month" sub="Sales Accounts, net of returns, excluding GST. Click a month to filter.">
        <Bars data={ms.map((m) => ({ k: m.label, title: m.month, full: m.full, key: m.key, rev: m.revenue }))} series={[{ key: "rev", label: "Revenue", color: C.rev }]} onPick={(d) => setPeriod(d.key)} />
      </Card>
      <Card icon="table" title="Growth and contribution" sub="Month on month">
        <Stmt cols={["Month", "Revenue", "Growth", "Share of period"]} rows={rows} />
      </Card>
    </div>
    <Card icon="receipt" title="Billing, returns and collections" sub="Voucher totals incl. GST from the sales, credit-note and receipt registers">
      <Bars data={bill} series={[{ key: "sales", label: "Billed (incl. GST)", color: C.rev }, { key: "returns", label: "Credit notes", color: C.bad }]} line={{ key: "receipts", label: "Collected", color: C.opex }} h={250} w={1300} />
      <Legend items={[{ label: "Billed (incl. GST)", color: C.rev }, { label: "Credit notes", color: C.bad }, { label: "Collected", color: C.opex, line: true }]} />
    </Card>
    <div className="fx-g3">
      <Card icon="users" title="Customer concentration"><Empty text="Customer-wise sales are not in the export. Receivable concentration is under Working capital." /></Card>
      <Card icon="box" title="Product-wise sales"><Empty text="Item-wise sales lines are in Tally but not yet in the export." /></Card>
      <Card icon="coin" title="Credit vs cash sales"><Empty text="Needs the sales register by payment mode." /></Card>
    </div>
  </>;
}

function Profit({ M, go }) {
  const P = M.pl;
  const steps = [
    { k: "Revenue", v: P.revenue, total: true }, { k: "Cost of sales", v: -P.cogs, tab: "expense" }, { k: "Gross profit", v: P.grossProfit, total: true },
    { k: "Operating expenses", v: -P.opex, tab: "expense" }, { k: "EBITDA", v: P.ebitda, total: true }, { k: "Depreciation", v: -P.depreciation },
    { k: "Other income", v: P.otherIncome }, { k: "Finance costs", v: -P.finance }, { k: "Net profit", v: P.netProfit, total: true },
  ];
  const rows = [
    { l: "Revenue", v: P.revenue }, { l: "Cost of sales", v: -P.cogs, sub: "Opening stock + purchases + direct expenses − closing stock" }, { l: "Gross profit", v: P.grossProfit, cls: "tot" },
    { l: "Operating expenses", v: -P.opex }, { l: "EBITDA", v: P.ebitda, cls: "tot" }, { l: "Depreciation", v: -P.depreciation }, { l: "EBIT (operating profit)", v: P.ebit, cls: "tot" },
    { l: "Other income", v: P.otherIncome }, { l: "Finance costs", v: -P.finance }, { l: "Profit before tax (PBT)", v: P.netProfit, cls: "tot" },
    { l: "Profit after tax (PAT)", v: "Tax not booked in-year", sub: "Income-tax provision is made at year end" },
  ];
  const ms = M.months.map((m) => ({ k: m.label, title: m.month, full: m.full, r: m.beforeStock }));
  return <>
    <div className="fx-strip four">
      <Stat l="Gross margin" v={pctf(M.margin.gross)} sub={short(P.grossProfit)} />
      <Stat l="EBITDA margin" v={pctf(M.margin.ebitda)} sub={short(P.ebitda)} cls={P.ebitda < 0 ? "bad" : ""} />
      <Stat l="Operating margin" v={pctf(M.margin.operating)} sub={short(P.ebit)} cls={P.ebit < 0 ? "bad" : ""} />
      <Stat l="Net margin (PBT)" v={pctf(M.margin.net)} sub={short(P.netProfit)} cls={P.netProfit < 0 ? "bad" : ""} />
    </div>
    <div className="fx-g2">
      <Card icon="scale" title="Revenue to net profit" sub={`${fmtDate(M.from)} to ${fmtDate(M.to)} · click a cost to see its make-up`}>
        <Waterfall steps={steps} onPick={(b) => go("fa", b.tab)} />
      </Card>
      <Card icon="table" title="Profit and loss" sub="From the trial balance, grouped by Tally group">
        <Stmt rows={rows} pctOf={P.revenue} />
      </Card>
    </div>
    <Card icon="pulse" title="Monthly result before stock movement" sub="Revenue + other income − purchases, direct, operating, finance and depreciation. Stock is only valued at the period end, so this is not monthly profit.">
      <Bars data={ms} series={[{ key: "r", label: "Result before stock movement", color: C.rev }]} h={230} w={1300} />
    </Card>
    <div className="fx-g3">
      <Card icon="users" title="By customer"><Empty text="Needs customer-wise sales and an agreed cost allocation." /></Card>
      <Card icon="box" title="By product"><Empty text="Needs item-wise sales with item costs from the stock ledger." /></Card>
      <Card icon="layers" title="By cost centre"><Empty text="Cost centres are not fetched from Tally yet." /></Card>
    </div>
  </>;
}

function Expense({ M }) {
  const P = M.pl, ms = M.months, full = ms.filter((m) => m.full);
  const comp = [{ k: "Purchases", v: P.purchases, color: C.cost }, { k: "Direct expenses", v: P.directExp, color: "#6FA597" }, { k: "Stock movement", v: P.openingStock - P.closingStock, color: C.stock },
    { k: "Operating expenses", v: P.opex, color: C.opex }, { k: "Depreciation", v: P.depreciation, color: C.dep }, { k: "Finance costs", v: P.finance, color: C.fin }].filter((x) => x.v);
  const emp = M.heads.operating.concat(M.heads.direct).filter((h) => /salar|wage|pf|esi|bonus|staff|gratuity|labour/i.test(h.head));
  const empT = emp.reduce((s, h) => s + h.amount, 0);
  const last = full[full.length - 1], prev3 = full.slice(-4, -1);
  const avg3 = prev3.length === 3 ? prev3.reduce((s, m) => s + m.opex, 0) / 3 : null;
  return <>
    <div className="fx-strip four">
      <Stat l="Total expenses" v={short(P.totalExpenses)} sub="Cost of sales + operating + depreciation + finance" />
      <Stat l="Direct (cost of sales)" v={short(P.cogs)} sub={pctf((P.cogs / P.revenue) * 100) + " of revenue"} />
      <Stat l="Indirect (operating)" v={short(P.opex)} sub={pctf((P.opex / P.revenue) * 100) + " of revenue"} />
      <Stat l="Employee costs" v={empT ? short(empT) : "—"} sub={empT ? `${emp.map((h) => h.head).join(", ")}` : "No salary or wage heads among the largest"} />
    </div>
    <div className="fx-g2">
      <Card icon="layers" title="Expense composition" sub="Where the revenue went">
        <HRows rows={comp} total={P.totalExpenses} />
      </Card>
      <Card icon="pulse" title="Operating expenses by month" sub={avg3 != null ? `${last.month}: ${short(last.opex)} vs 3-month average ${short(avg3)} (${pctf(((last.opex - avg3) / avg3) * 100)})` : "Indirect Expenses group"}>
        <Bars data={ms.map((m) => ({ k: m.label, title: m.month, full: m.full, o: m.opex, f: m.finance }))} series={[{ key: "o", label: "Operating expenses", color: C.opex }, { key: "f", label: "Finance costs", color: C.fin }]} stacked h={200} />
      </Card>
    </div>
    <div className="fx-g2">
      <Card icon="list" title="Largest operating cost heads" sub="Indirect expenses, share of revenue">
        <HRows rows={M.heads.operating.map((h) => ({ k: h.head, v: h.amount, color: C.opex, tt: [["Of revenue", pctf((h.amount / P.revenue) * 100)]] }))} total={P.opex} />
      </Card>
      <Card icon="list" title="Largest direct cost heads" sub="Direct expenses">
        {M.heads.direct.length ? <HRows rows={M.heads.direct.map((h) => ({ k: h.head, v: h.amount, color: "#6FA597" }))} total={P.directExp} /> : <Empty text="No direct expense heads in the books for this period." />}
      </Card>
    </div>
    <div className="fx-g3">
      <Card icon="sliders" title="Fixed vs variable"><Empty text="Ledgers are not classified as fixed or variable. Add the mapping in Financial configuration." /></Card>
      <Card icon="cart" title="Vendor expenditure"><Empty text="Party-wise purchase totals are not in the export." /></Card>
      <Card icon="scale" title="Budget vs actual"><Empty text="No budget is maintained in Tally for this company." /></Card>
    </div>
  </>;
}

function Cash({ M }) {
  const cf = M.cf, L = cf.lines;
  const rows = [{ l: "Opening cash and bank", v: cf.opening, cls: "tot" }];
  for (const [sec, lab, tot] of [["operating", "Operating activities", cf.operating], ["investing", "Investing activities", cf.investing], ["financing", "Financing activities", cf.financing]]) {
    rows.push({ l: lab, v: null, cls: "sec" });
    for (const l of L[sec] || []) if (Math.abs(l[1]) >= 1) rows.push({ l: l[0], v: l[1], cls: "ind" });
    rows.push({ l: `Net cash from ${lab.toLowerCase()}`, v: tot, cls: "tot" });
  }
  rows.push({ l: "Closing cash and bank", v: cf.closing, cls: "tot" });
  const steps = [{ k: "Opening cash", v: cf.opening, total: true }, { k: "Operating", v: cf.operating }, { k: "Investing", v: cf.investing }, { k: "Financing", v: cf.financing }, { k: "Closing cash", v: cf.closing, total: true }];
  const rec = [{ l: "Net profit before tax", v: M.pl.netProfit }, ...(L.operating || []).slice(1).filter((l) => Math.abs(l[1]) >= 1).map((l) => ({ l: l[0], v: l[1], cls: "ind" })), { l: "Operating cash flow", v: cf.operating, cls: "tot" }];
  return <>
    <div className="fx-strip four">
      <Stat l="Operating cash flow" v={short(cf.operating)} cls={cf.operating < 0 ? "bad" : ""} sub={M.pl.netProfit ? `${pctf((cf.operating / M.pl.netProfit) * 100, 0)} of net profit` : ""} />
      <Stat l="Investing" v={short(cf.investing)} sub={cf.capex ? `Fixed assets bought ${short(-cf.capex)}` : "No fixed assets bought"} />
      <Stat l="Financing" v={short(cf.financing)} sub="Loans and overdraft, net" />
      <Stat l="Free cash flow" v={short(cf.fcf)} cls={cf.fcf < 0 ? "bad" : ""} sub="Operating cash − fixed assets bought" />
    </div>
    {cf.notes.map((n, i) => <p key={i} className="fx-fnote"><Ic n="alert" s={14} />{n}</p>)}
    <div className="fx-g2">
      <Card icon="wallet" title="Cash flow statement" sub={`Indirect method · ${fmtDate(M.from)} to ${fmtDate(M.to)} · ties to the bank balances`}>
        <Stmt rows={rows} />
      </Card>
      <div className="fx-col">
        <Card icon="scale" title="Opening to closing cash"><Waterfall steps={steps} /></Card>
        <Card icon="sync" title="Profit to cash" sub="Why operating cash differs from profit"><Stmt rows={rec} /></Card>
      </div>
    </div>
    <div className="fx-g2">
      <Card icon="pulse" title="Month-end cash and overdraft" sub="Actual balances from Tally">
        <Bars data={M.months.map((x) => ({ k: x.label, title: x.month, full: x.full, cash: x.cash, od: x.od }))} series={[{ key: "cash", label: "Cash and bank", color: C.cash }, { key: "od", label: "Overdraft / cash credit", color: C.od }]} h={200} />
        <Legend items={[{ label: "Cash and bank", color: C.cash }, { label: "Overdraft / cash credit", color: C.od }]} note="Actuals only" />
      </Card>
      <Card icon="clock" title="13-week cash forecast" sub="Forecast, not actual">
        <Empty title="Not enough data to forecast" text="A forecast needs the due date of every open customer and supplier bill and the planned payments (salaries, taxes, loan instalments). The export has the receivable ageing but not supplier due dates or planned payments, so no forecast is shown rather than a guess." icon="clock" />
      </Card>
    </div>
  </>;
}

function WC({ M, go, labels }) {
  const W = M.wc;
  const bal = M.available ? [
    { k: "Debtors", a: W.debtors.start, b: W.debtors.now }, { k: "Stock", a: W.stock.start, b: W.stock.now },
    { k: "Creditors", a: W.creditors.start, b: W.creditors.now }, { k: "Overdraft", a: W.od.start, b: W.od.now }, { k: "Net working capital", a: W.net.start, b: W.net.now },
  ] : [];
  const top = M.topOverdue.slice().sort((a, b) => b.balance - a.balance);
  return <>
    {M.available ? <div className="fx-strip four">
      <Stat l="DSO" v={daysf(W.dso)} sub="Receivables / annual billing × 365" />
      <Stat l="DPO" v={daysf(W.dpo)} sub="Payables / annual purchases × 365" />
      <Stat l="DIO" v={daysf(W.dio)} sub="Closing stock / cost of sales × days" />
      <Stat l="Cash conversion cycle" v={daysf(W.ccc)} sub="DSO + DIO − DPO" cls={W.ccc > 90 ? "bad" : ""} />
    </div> : <div className="fx-strip">
      <Stat l="Receivables" v={short(M.bal.receivables)} sub={`as at ${fmtDate(M.asOf)}`} />
      <Stat l="Payables" v={short(M.bal.payables)} sub={`as at ${fmtDate(M.asOf)}`} />
      <Stat l="Overdue" v={short(M.overdue)} sub={`${short(M.over60)} over 60 days`} cls="bad" />
    </div>}
    <div className="fx-g2">
      <Card icon="sync" title="Working capital movement" sub="1 Apr vs the books date">
        {M.available ? <Stmt cols={["", "1 Apr", fmtDate(M.asOf), "Change"]} rows={bal.map((r) => ({ l: r.k, v: [r.a, r.b, `${r.b - r.a >= 0 ? "+" : "−"}${short(Math.abs(r.b - r.a)).replace("−", "")}`], cls: r.k === "Net working capital" ? "tot" : "" }))} />
          : <Empty text="Opening balances for working capital are not in this company's export." />}
      </Card>
      <Card icon="clock" title={labels.dues} sub="Bill-wise, by days overdue" right={<button className="fx-lnk" onClick={() => go("hub", "UC1")}>Collection actions →</button>}>
        <HRows rows={M.ageing.filter((b) => b.amount).map((b) => ({ k: b.bucket === "Not due" ? "Not yet due" : `${b.bucket} days`, v: b.amount, color: b.bucket === "Not due" ? C.cost : ["1-30", "31-60"].includes(b.bucket) ? C.opex : C.bad }))} total={M.ageTotal} />
      </Card>
    </div>
    <div className="fx-g2">
      <Card icon="users" title="Receivable concentration" sub="Largest balances (ledger) and their overdue part">
        {top.length ? <HRows rows={top.slice(0, 10).map((p) => ({ k: p.party, v: p.balance, color: C.rev, tt: [["Overdue", short(p.overdue), C.bad]] }))} total={M.bal.receivables} /> : <Empty text="Party-wise balances are not in the export." />}
      </Card>
      <Card icon="wallet" title="Payable ageing and overdue liabilities"><Empty text="Supplier bills with due dates are not in the export, so payables cannot be aged. The total payable is on the Executive Overview." /></Card>
    </div>
  </>;
}
