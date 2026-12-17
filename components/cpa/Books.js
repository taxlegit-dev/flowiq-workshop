"use client";
// Books of a US client: client overview, cash flow, working capital, statements, reports and source records.
import { useState } from "react";
import { Ic, tip } from "../fx/ui";
import { Bars, C, Card, HRows, KpiCard, Legend, Stat, Stmt, Waterfall, downloadCSV } from "../fx/fin/kit";
import { MONTHS, ageing, attention, balanceRows, byParty, cashFlow, effect, kpis, mdy, pct, plRows, pnl, position, short, usd, usd2 } from "@/lib/us/model";
import { Link, Note, Statement, Table, toCsv } from "./parts";

const LV = { act: "Act now", watch: "Watch", good: "Good" };
const TAB = { revenue: ["reports", "statements"], net: ["reports", "statements"], gm: ["reports", "statements"], ebitda: ["reports", "statements"], cash: ["fa", "cash"], rec: ["fa", "wc"], pay: ["fa", "wc"], nwc: ["fa", "wc"] };
const BC = { "Not due": C.cost, "1-30": C.opex, "31-60": C.opex };
const ageRows = (xs) => xs.filter((b) => b.amount).map((b) => ({ k: b.bucket === "Not due" ? "Not yet due" : `${b.bucket} days`, v: b.amount, color: BC[b.bucket] || C.bad }));

export function Bar({ D, period, setPeriod, fixed, onExport }) {
  return (
    <div className="fx-fbar" role="group" aria-label="Filters">
      <label><span>Fiscal year</span><select disabled><option>{D.asOf.slice(0, 4)} (January to December)</option></select></label>
      <label><span>Period</span>
        <select value={fixed ? "ytd" : period} disabled={!!fixed} onChange={(e) => setPeriod(e.target.value === "ytd" ? "ytd" : Number(e.target.value))}>
          <option value="ytd">Year to date</option>{D.pl[0].m.map((_, i) => <option key={i} value={i}>{MONTHS[i]} {D.asOf.slice(0, 4)}</option>)}
        </select></label>
      <label><span>Basis</span><select disabled><option>{D.basis}, US dollars</option></select></label>
      <div className="fx-fsync" data-tip={tip("Books", [["Source", "QuickBooks"], ["Opening balances", mdy(D.opening)], ["Books to", mdy(D.asOf)]])}><i /><span>Books to <b>{mdy(D.asOf)}</b></span></div>
      {onExport && <button className="fx-btn sm" onClick={onExport}><Ic n="download" s={14} />Export CSV</button>}
    </div>
  );
}

export function Overview({ D, L, state, period, setPeriod, go }) {
  const cards = kpis(D, period), att = attention(D, L), E = effect(D, L, state), fc = D.weeks[D.weeks.length - 1], cf = cashFlow(D);
  const months = D.pl[0].m.map((_, i) => { const P = pnl(D, i); return { k: MONTHS[i], i, title: `${MONTHS[i]} ${D.asOf.slice(0, 4)}`, rev: P.revenue, cogs: P.cogs, opex: P.opex + P.other }; });
  const csv = () => downloadCSV(`${D.name.replace(/\W+/g, "_")}_overview.csv`, toCsv([["Measure", "Value", "Compared with", "Previous"], ...cards.map((c) => [c.label, c.unit ? pct(c.value) : Math.round(c.value), c.prevLabel, c.unit ? pct(c.prev) : Math.round(c.prev)])]));
  const ser = [{ key: "rev", label: "Revenue", color: C.rev }, { key: "cogs", label: "Cost of goods sold", color: C.cost }, { key: "opex", label: "Expenses and interest", color: C.opex }];
  return (
    <div className="fx-fi">
      <Bar D={D} period={period} setPeriod={setPeriod} onExport={csv} />
      <section className="fx-card fx-sum">
        <div className="fx-sumh"><span className="fx-cxi"><Ic n="spark" s={16} /></span><div><h2>Executive summary</h2><div className="sub">{D.company} · {D.entity} · {mdy(D.from)} to {mdy(D.asOf)}</div></div></div>
        <ul>{[`Revenue ${usd(pnl(D).revenue)} and net income ${usd(pnl(D).net)} for the eleven months.`, `${att[4][1]}. ${att[4][2]}`, `${att[0][1]}. ${att[0][2]}`].map((t, i) => <li key={i} className={i ? "watch" : ""}><span>{t}</span><em><Ic n="db" s={12} />QuickBooks</em></li>)}</ul>
      </section>
      <div className="fx-kgrid">{cards.map((c) => <KpiCard key={c.id} c={c} fmt={short} onClick={() => go(...TAB[c.id])} />)}</div>
      <div className="fx-g2">
        <Card icon="trend" title="Revenue and costs by month" sub="Click a month to view it" right={<Link onClick={() => go("reports", "statements")}>Financial statements →</Link>}>
          <Bars data={months} series={ser} fmt={short} onPick={(d) => setPeriod(d.i)} /><Legend items={ser} />
        </Card>
        <Card icon="alert" title="Needs attention" sub="From the figures, most urgent first" right={<Link onClick={() => go("hub")}>Action Hub →</Link>}>
          <div className="fx-att">{att.slice(0, 5).map((a) => <button key={a[1]} className={`it ${a[0]}`} onClick={() => go(...a[3])}><span className="lv">{LV[a[0]]}</span><b>{a[1]}</b><span>{a[2]}</span></button>)}</div>
        </Card>
      </div>
      <div className="fx-g2">
        <Card icon="wallet" title="Cash and line of credit" sub="Month-end balances" right={<Link onClick={() => go("fa", "cash")}>Cash flow →</Link>}>
          <CashBars D={D} />
          <div className="fx-strip"><Stat l="Operating cash flow" v={short(cf.operating)} sub="Year to date" cls={cf.operating < 0 ? "bad" : ""} /><Stat l="Debt" v={short(position(D).debt)} sub="Line of credit and term loan" /><Stat l="Cash in 13 weeks" v={short(fc[4])} sub="Operating account, forecast" /></div>
        </Card>
        <Card icon="coin" title="From finding to value" sub="Approval is not counted as money received" right={<Link onClick={() => go("impact")}>Impact →</Link>}>
          <div className="fx-trail">
            <div><span>Found</span><b className="num">{short(E.found)}</b><i>Overlaps removed</i></div><div><span>Still at stake</span><b className="num">{short(E.atStake)}</b><i>{E.total - E.done} open items</i></div>
            <div><span>Approved</span><b className="num">{short(E.value)}</b><i>{E.done} action{E.done === 1 ? "" : "s"}</i></div><div className="real"><span>Seen in QuickBooks</span><b className="num">$0</b><i>Counted when the payment, credit or correction is in the books</i></div>
          </div>
          <h3 className="fx-h3">Customer balances by days past due</h3><HRows rows={ageRows(ageing(D))} total={D.ar.reduce((s, i) => s + i.bal, 0)} fmt={short} />
        </Card>
      </div>
    </div>
  );
}
function CashBars({ D }) {
  const ser = [{ key: "cash", label: "Cash in bank", color: C.cash }, { key: "loc", label: "Line of credit drawn", color: C.od }];
  return <><Bars data={D.ends.slice(1).map((e, i) => ({ k: MONTHS[i], title: `${MONTHS[i]} ${D.asOf.slice(0, 4)}`, cash: e.cash, loc: e.loc }))} series={ser} fmt={short} h={200} /><Legend items={ser} /></>;
}

export function Cash({ D }) {
  const cf = cashFlow(D), w = D.weeks, low = w.reduce((a, b) => (b[4] < a[4] ? b : a));
  const rows = [{ l: "Opening cash", v: usd(cf.opening), cls: "tot" }, ...[["operating", "Operating activities"], ["investing", "Investing activities"], ["financing", "Financing activities"]].flatMap(([k, l]) => [{ l, v: "", cls: "sec" }, ...cf.lines[k].map((x) => ({ l: x[0], v: usd(x[1]), cls: "ind" })), { l: `Net cash from ${l.toLowerCase()}`, v: usd(cf[k]), cls: "tot" }]), { l: "Closing cash", v: usd(cf.closing), cls: "tot" }];
  const ser = [{ key: "in", label: "Cash in", color: C.cash }, { key: "out", label: "Cash out", color: C.cost }];
  return (
    <div className="fx-fi">
      <Bar D={D} fixed />
      <div className="fx-strip four"><Stat l="Operating cash flow" v={short(cf.operating)} sub="After working capital" cls={cf.operating < 0 ? "bad" : ""} /><Stat l="Investing" v={short(cf.investing)} sub="Equipment purchases" /><Stat l="Financing" v={short(cf.financing)} sub="Debt and shareholder distributions" /><Stat l="Closing cash" v={short(cf.closing)} sub={`Opening ${short(cf.opening)}`} /></div>
      <div className="fx-g2">
        <Card icon="wallet" title="Cash flow statement" sub={`Indirect method · ${mdy(D.from)} to ${mdy(D.asOf)} · ties to the bank accounts`}><Stmt rows={rows} /></Card>
        <div className="fx-col">
          <Card icon="scale" title="Opening to closing cash"><Waterfall fmt={short} steps={[{ k: "Opening cash", v: cf.opening, total: true }, { k: "Operating", v: cf.operating }, { k: "Investing", v: cf.investing }, { k: "Financing", v: cf.financing }, { k: "Closing cash", v: cf.closing, total: true }]} /></Card>
          <Card icon="pulse" title="Cash and line of credit" sub="Month-end balances"><CashBars D={D} /></Card>
        </div>
      </div>
      <Card icon="clock" title="13-week cash forecast" sub="Forecast, not actual. Operating account only. Open invoices and bills by expected date, plus the usual payroll, rent, sales tax and loan payments.">
        <Bars data={w.map((x) => ({ k: x[1].slice(0, 5), title: `Week of ${x[1]}`, in: x[2], out: x[3], bal: x[4] }))} series={ser} line={{ key: "bal", label: "Balance", color: C.opex }} fmt={short} h={250} w={1300} />
        <Legend items={[...ser, { label: "Balance", color: C.opex, line: true }]} note={`Lowest balance ${short(low[4])}, week of ${low[1]}`} />
      </Card>
    </div>
  );
}

export function WorkingCapital({ D, go }) {
  const p = position(D), top = byParty(D.ar, "c").slice(0, 8), ven = byParty(D.ap, "v").slice(0, 8);
  const line = (l, a, b, cls) => ({ l, cls, v: [usd(a), usd(b), usd(b - a)] });
  return (
    <div className="fx-fi">
      <Bar D={D} fixed />
      <div className="fx-strip four"><Stat l="Days to collect (DSO)" v={p.dso.toFixed(1)} sub="Receivables / revenue × days in period" /><Stat l="Days in inventory (DIO)" v={p.dio.toFixed(1)} sub="Inventory / cost of goods sold × days" /><Stat l="Days to pay (DPO)" v={p.dpo.toFixed(1)} sub="Payables / cost of goods sold × days" /><Stat l="Cash conversion cycle" v={`${(p.dso + p.dio - p.dpo).toFixed(1)} days`} sub="DSO + DIO − DPO" /></div>
      <div className="fx-g2">
        <Card icon="sync" title="Working capital" sub="Opening against now"><Stmt cols={["", mdy(D.opening), mdy(D.asOf), "Change"]} rows={[line("Accounts receivable", p.receivablesOpen, p.receivables), line("Inventory", p.stockOpen, p.stock), line("Accounts payable", p.payablesOpen, p.payables), line("Line of credit", p.locOpen, p.loc), line("Working capital, all current items", p.wcOpen, p.wc, "tot")]} /><Note>Current ratio {p.current.toFixed(2)}. {short(D.locLimit - p.loc)} of the {short(D.locLimit)} line of credit is unused.</Note></Card>
        <Card icon="receipt" title="Customer balances by days past due" sub="Open invoices" right={<Link onClick={() => go("area", "rec")}>Receivables checks →</Link>}><HRows rows={ageRows(ageing(D))} total={D.ar.reduce((s, i) => s + i.bal, 0)} fmt={short} /><Note>{usd2(D.unapplied)} of customer payments and credits is not yet applied. The ledger also carries a $38,000.00 journal entry that is not on any invoice.</Note></Card>
      </div>
      <div className="fx-g2">
        <Card icon="users" title="Largest customer balances" sub="Open invoices"><HRows rows={top} fmt={short} total={D.ar.reduce((s, i) => s + i.bal, 0)} /></Card>
        <Card icon="wallet" title="Largest vendor balances" sub="Open bills" right={<Link onClick={() => go("area", "pay")}>Payables checks →</Link>}><HRows rows={ven} color={C.cash} fmt={short} total={D.ap.reduce((s, i) => s + i.bal, 0)} /></Card>
      </div>
      <Card icon="wallet" title="Payment run proposal" sub="What to pay this week, hold or leave for later"><Table head={["Bill", "Vendor", "Due", "Balance", "Decision", "Pay", "Why"]} rows={D.run} money={[3, 5]} /></Card>
    </div>
  );
}

export const REPORT_TABS = [["statements", "Financial statements", "table"], ["rec", "Bank reconciliation", "wallet"], ["aje", "Adjusting entries", "report"], ["mis", "All reports", "file"]];
export function Reports({ D, tab, setTab, period, setPeriod, list, full }) {
  const [what, setWhat] = useState("pl"), adj = D.aje.reduce((s, a) => s + a[3], 0), net = pnl(D).net;
  const save = (r) => downloadCSV(`${D.name.replace(/\W+/g, "_")}_${r[0]}_${D.asOf.replace(/-/g, "")}.csv`, toCsv(r[3]));
  const btn = (id) => { const r = list.find((x) => x[0] === id); return r && <button className="fx-btn sm" onClick={() => save(r)}><Ic n="download" s={14} />CSV</button>; };
  return (
    <div className="fx-fi">
      {full && <div className="fx-ftabs" role="tablist">{REPORT_TABS.map(([k, l, i]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Ic n={i} s={15} />{l}</button>)}</div>}
      {tab === "statements" ? <>
        <Bar D={D} period={period} setPeriod={setPeriod} fixed={what === "bs"} />
        <div className="fx-seg2" role="group" aria-label="Statement"><button aria-pressed={what === "pl"} onClick={() => setWhat("pl")}>Profit and loss</button><button aria-pressed={what === "bs"} onClick={() => setWhat("bs")}>Balance sheet</button></div>
        {what === "pl" ? <Card icon="table" title="Profit and loss against budget" sub={period === "ytd" ? `${mdy(D.from)} to ${mdy(D.asOf)}` : `${MONTHS[period]} ${D.asOf.slice(0, 4)}`} right={btn("pl")}><div className="fx-tw"><Statement rows={plRows(D, period)} cols={["Account", "Actual", "Budget"]} diff /></div></Card>
          : <Card icon="scale" title="Balance sheet" sub={`${mdy(D.asOf)} against ${mdy(D.opening)}`} right={btn("bs")}><div className="fx-tw"><Statement rows={balanceRows(D)} cols={["Account", mdy(D.asOf), mdy(D.opening)]} /></div></Card>}
      </> : tab === "rec" ? <Card icon="wallet" title="Bank reconciliation" sub={`Operating Checking at ${mdy(D.asOf)}`} right={btn("rec")}>
        <Stmt rows={D.rec.filter((r) => r[0]).map((r) => ({ l: r[0], v: usd2(r[1]), cls: /^Adjusted|^Difference/.test(r[0]) ? "tot" : "" }))} /><Note>Both sides agree once the bank items and the mis-recorded check are corrected.</Note></Card>
        : tab === "aje" ? <Card icon="report" title="Proposed adjusting entries" sub="For the CPA to review. None is posted from here." right={btn("aje")}>
          <Table head={["Entry", "Debit", "Credit", "Effect on net income"]} rows={D.aje} money={[3]} />
          <div className="fx-strip"><Stat l="Net income in the books" v={usd(net)} /><Stat l="Proposed entries" v={usd(adj)} cls={adj < 0 ? "bad" : ""} /><Stat l="Adjusted net income" v={usd(net + adj)} sub="Before the owners' own taxes" /></div></Card>
          : <Card icon="file" title="Reports" sub="Built now from the same figures as the dashboard"><div className="fx-dl">{list.map((r) => <button key={r[0]} onClick={() => save(r)}><span className="fx-cxi lt"><Ic n="table" s={16} /></span><div><b>{r[1]}</b><span>{r[2]}</span></div><span /><em>CSV<Ic n="download" s={14} /></em></button>)}</div></Card>}
    </div>
  );
}

export function Sources({ D, L }) {
  const ST = { run: ["Ran", "ok"], clean: ["Nothing to flag", "info"], miss: ["Needs records", "na"] };
  const n = (u) => L.filter((f) => f.uc === u).length;
  return (
    <div className="fx-fi"><div className="fx-g2">
      <Card icon="db" title="Source records" sub={`${mdy(D.from)} to ${mdy(D.asOf)} · read-only`}><Table head={["Record", "From", "Count"]} rows={D.counts} /><Note>{D.ledgerEntries.toLocaleString("en-US")} ledger entries were read. Debits equal credits, and the balance sheet balances at every month end.</Note></Card>
      <Card icon="checkc" title="Check coverage" sub="What ran and what needs more records">{D.coverage.map((c) => <div key={c[0]} className="fx-dg"><span className="l">{c[1]}</span><b className="num">{c[2] === "run" ? n(c[0]) : "—"}</b><span className={`fx-chip2 ${ST[c[2]][1]}`}>{ST[c[2]][0]}</span><span className="f">{c[3] || (D.tested[c[0]] ? `${D.tested[c[0]]} records tested` : "")}</span></div>)}</Card>
    </div></div>
  );
}
