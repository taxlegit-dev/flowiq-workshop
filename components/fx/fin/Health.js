"use client";
// Financial Health: diagnostics, each with its formula, inputs and a status against YOUR thresholds
// (Settings > Financial configuration). No composite score and no industry benchmarks.
import { Ic, tip } from "../ui";
import { fmtDate, ratios, short } from "@/lib/fin";
import { Card, Empty, FinBar, daysf, pctf } from "./kit";

const ST = { ok: "Healthy", watch: "Watch", act: "Act now", na: "Not available", info: "For information" };

function Row({ l, v, st = "info", f, inputs }) {
  return (
    <div className="fx-dg" data-tip={tip(l, [["Formula", f], ...(inputs || [])])}>
      <span className="l">{l}</span><b className="num">{v}</b><span className={`fx-chip2 ${st}`}>{ST[st]}</span><span className="f">{f}</span>
    </div>
  );
}

export default function Health({ M, T, period, setPeriod, sync, go, ins }) {
  if (!M.available) return (
    <div className="fx-fi"><FinBar M={M} period={period} setPeriod={setPeriod} sync={sync} />
      <Card icon="shield" title="Financial health"><Empty title="Profit and loss not in this company's export" text="Liquidity, profitability and cash-flow diagnostics need the P&L and balance-sheet groups. The dues and process checks are in the Action Hub." /></Card>
    </div>
  );
  const R = ratios(M), P = M.pl, W = M.wc;
  const lvl = (v, watch, act, hiBad = false) => (v == null ? "na" : hiBad ? (act != null && v >= act ? "act" : v >= watch ? "watch" : "ok") : (act != null && v <= act ? "act" : v <= watch ? "watch" : "ok"));
  const per = `${fmtDate(M.from)} to ${fmtDate(M.to)}`;
  const recs = ins.filter((x) => x.level !== "good").slice(0, 6);
  return (
    <div className="fx-fi">
      <FinBar M={M} period={period} setPeriod={setPeriod} sync={sync} />
      <p className="fx-fnote"><Ic n="shield" s={14} />No overall score: each measure shows its formula and inputs, and the status uses the watch levels you set in Financial configuration. No industry benchmarks are shown.</p>
      <div className="fx-g2">
        <Card icon="scale" title="Profitability" sub={per}>
          <Row l="Gross margin" v={pctf(R.gross)} st={lvl(R.gross, T.gmWatch)} f="Gross profit / revenue" inputs={[["Gross profit", short(P.grossProfit)], ["Revenue", short(P.revenue)]]} />
          <Row l="EBITDA margin" v={pctf(R.ebitda)} st={R.ebitda < 0 ? "act" : "info"} f="EBITDA / revenue" inputs={[["EBITDA", short(P.ebitda)]]} />
          <Row l="Operating margin" v={pctf(R.operating)} st={R.operating < 0 ? "act" : "info"} f="EBIT / revenue" inputs={[["EBIT", short(P.ebit)]]} />
          <Row l="Net margin (before tax)" v={pctf(R.net)} st={lvl(R.net, T.npWatch)} f="Net profit / revenue" inputs={[["Net profit", short(P.netProfit)]]} />
        </Card>
        <Card icon="wallet" title="Liquidity" sub={`As at ${fmtDate(M.asOf)}`}>
          <Row l="Current ratio (trade)" v={R.current != null ? `${R.current.toFixed(2)}x` : "—"} st={R.current == null ? "na" : R.current < 1 ? "act" : R.current < 1.25 ? "watch" : "ok"}
            f="(Debtors + stock + cash + supplier advances + GST input) / (creditors + overdraft + customer advances + taxes payable)" inputs={[["Current assets", short(R.currentAssets)], ["Current liabilities", short(R.currentLiab)], ["Excludes", "Other loans and provisions not in the export"]]} />
          <Row l="Quick ratio (trade)" v={R.quick != null ? `${R.quick.toFixed(2)}x` : "—"} st={R.quick == null ? "na" : R.quick < 0.75 ? "watch" : "ok"} f="Current ratio without stock" />
          <Row l="Cash and bank" v={short(M.bal.cash)} st="info" f="Cash-in-hand and bank balances" inputs={[["Overdraft not netted", short(W.od.now)]]} />
          <Row l="Overdraft / cash credit" v={short(W.od.now)} st={R.odGrowth === Infinity || R.odGrowth >= T.odGrowthWatch ? "watch" : "info"} f="Bank OD and cash-credit ledgers" inputs={[["On 1 Apr", short(W.od.start)]]} />
        </Card>
      </div>
      <div className="fx-g2">
        <Card icon="sync" title="Working capital" sub={`As at ${fmtDate(M.asOf)}`}>
          <Row l="Days to collect (DSO)" v={daysf(R.dso)} st={lvl(R.dso, T.dsoWatch, T.dsoAct, true)} f="Receivables / annual billing × 365" />
          <Row l="Days to pay suppliers (DPO)" v={daysf(R.dpo)} st="info" f="Payables / annual purchases × 365" />
          <Row l="Days of stock (DIO)" v={daysf(R.dio)} st={R.stockGrowth >= T.stockGrowthWatch ? "watch" : "info"} f="Closing stock / cost of sales × days" inputs={[["Stock change since 1 Apr", pctf(R.stockGrowth, 0)]]} />
          <Row l="Cash conversion cycle" v={daysf(R.ccc)} st={lvl(R.ccc, T.cccWatch, null, true)} f="DSO + DIO − DPO" />
        </Card>
        <Card icon="building" title="Solvency, debt and interest cover" sub={per}>
          <Row l="Interest cover (EBITDA)" v={R.icr != null ? `${R.icr.toFixed(1)}x` : R.noCover ? "Not covered" : "No finance costs"} st={R.noCover ? "act" : R.icr == null ? "ok" : lvl(R.icr, T.icrWatch, T.icrAct)} f="EBITDA / finance costs" inputs={[["Finance costs", short(P.finance)]]} />
          <Row l="Interest cover (EBIT)" v={R.icrEbit != null ? `${R.icrEbit.toFixed(1)}x` : "—"} st="info" f="EBIT / finance costs" />
          <Row l="Overdraft to EBITDA" v={R.odToEbitda != null ? `${R.odToEbitda.toFixed(2)}x` : "—"} st={R.odToEbitda != null && R.odToEbitda > 3 ? "watch" : "info"} f="Overdraft / annualised EBITDA" inputs={[["Note", "Term-loan balances are not in the export; only repayments are"]]} />
          <Row l="Debt-to-equity" v="—" st="na" f="Needs capital, reserves and loan balances (balance sheet not in the export)" />
        </Card>
      </div>
      <div className="fx-g2">
        <Card icon="pulse" title="Cash flow sustainability" sub={per}>
          <Row l="Cash conversion of profit" v={R.cashConv != null ? pctf(R.cashConv, 0) : "—"} st={R.cashConv == null ? (M.cf.operating < 0 ? "act" : "na") : lvl(R.cashConv, T.cashConvWatch)} f="Operating cash flow / net profit" inputs={[["Operating cash flow", short(M.cf.operating)]]} />
          <Row l="Operating cash to EBITDA" v={R.ocfToEbitda != null ? pctf(R.ocfToEbitda, 0) : "—"} st="info" f="Operating cash flow / EBITDA" />
          <Row l="Free cash flow" v={short(R.fcf)} st={R.fcf < 0 ? "watch" : "ok"} f="Operating cash flow − fixed assets bought" />
        </Card>
        <Card icon="alert" title="Risk indicators" sub={`As at ${fmtDate(M.asOf)}`}>
          <Row l="Overdue receivables" v={pctf(R.overduePct, 0)} st="info" f="Overdue bills / all open bills" inputs={[["Overdue", short(M.overdue)]]} />
          <Row l="Over 60 days" v={pctf(R.over60Pct, 0)} st={lvl(R.over60Pct, T.over60Watch, null, true)} f="Bills over 60 days / all open bills" />
          <Row l="Largest customer" v={R.top1 ? pctf(R.top1.pct, 0) : "—"} st={R.top1 ? lvl(R.top1.pct, T.conc1Watch, null, true) : "na"} f={R.top1 ? `${R.top1.party}: ledger balance / receivables` : "Party balances not in the export"} />
          <Row l={`Top ${R.top5?.n || 5} customers`} v={R.top5 ? pctf(R.top5.pct, 0) : "—"} st={R.top5 ? lvl(R.top5.pct, T.conc5Watch, null, true) : "na"} f="Their balances / receivables" />
          <Row l="Supplier concentration" v="—" st="na" f="Supplier-wise purchases are not in the export" />
        </Card>
      </div>
      <Card icon="checkc" title="Management recommendations" sub="Each one comes from a measure above" right={<button className="fx-lnk" onClick={() => go("insights")}>Evidence and actions →</button>}>
        {recs.length ? <ol className="fx-recs">{recs.map((x) => <li key={x.id}><b>{x.action}</b><span>{x.title} · {x.evidence}</span></li>)}</ol> : <Empty title="Nothing to recommend" text="No measure crossed your watch levels." />}
      </Card>
    </div>
  );
}

const LV = { act: "Act now", watch: "Watch", good: "Good", info: "FlowIQ" };
export function Insights({ M, ins, focus, go, onCreate, created, period, setPeriod, sync }) {
  return (
    <div className="fx-fi">
      <FinBar M={M} period={period} setPeriod={setPeriod} sync={sync} />
      <p className="fx-fnote"><Ic n="spark" s={14} />Rules on the books, not free text: each insight quotes the figures it uses and where they come from. Creating an action sends it to the Action Hub for your approval; the amount it mentions is not added to the totals there, so nothing is counted twice.</p>
      {!ins.length && <Card icon="spark" title="Management insights"><Empty title={M.available ? "Nothing crossed your watch levels" : "Insights need the P&L in the export"} /></Card>}
      <div className="fx-ins">
        {ins.map((x) => (
          <article key={x.id} className={`fx-in ${x.level} ${focus === x.id ? "focus" : ""}`} id={`in-${x.id}`}>
            <header><span className="lv">{LV[x.level]}</span><span className="ar">{x.area}</span><h3>{x.title}</h3></header>
            <dl>
              <div><dt>Evidence</dt><dd>{x.evidence}</dd></div>
              <div><dt>Compared</dt><dd>{x.compare}</dd></div>
              <div><dt>Likely cause</dt><dd>{x.cause}</dd></div>
              <div><dt>Financial impact</dt><dd>{x.impact != null ? short(x.impact) : "Not quantified"}</dd></div>
              <div><dt>Recommended action</dt><dd>{x.action}</dd></div>
              <div><dt>Responsible</dt><dd>{x.fn}</dd></div>
              <div className="w"><dt>Source in the books</dt><dd>{x.refs.map((r) => <code key={r}>{r}</code>)}</dd></div>
            </dl>
            <footer>
              {x.tab && x.tab !== "hub" && <button className="fx-btn sm" onClick={() => go(x.tab === "health" ? "health" : "fa", x.tab)}>See the analysis</button>}
              {x.hub ? <button className="fx-btn pri sm" onClick={() => go("hub", x.hub)}>Open the prepared actions →</button>
                : x.tab === "hub" ? <button className="fx-btn pri sm" onClick={() => go("hub")}>Open the Action Hub →</button>
                  : created[x.id] ? <span className="fx-chip2 ok">In the Action Hub for approval</span>
                    : <button className="fx-btn pri sm" onClick={() => onCreate(x)}><Ic n="checkc" s={14} />Create an action</button>}
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
