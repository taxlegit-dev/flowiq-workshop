"use client";
// Executive Overview: the landing page. Eight KPIs, a summary built only from the books, the monthly picture,
// what needs attention and the money trail from finding to realised impact.
import { Ic, tip } from "../ui";
import { fmtDate, short } from "@/lib/fin";
import { Bars, C, Card, Empty, FinBar, HRows, KpiCard, Legend, Stat } from "./kit";

const LV = { act: "Act now", watch: "Watch", good: "Good", info: "FlowIQ" };
const KPI_TAB = { revenue: ["fa", "revenue"], net: ["fa", "profit"], gm: ["fa", "profit"], ebitda: ["fa", "profit"], cash: ["fa", "cash"], rec: ["fa", "wc"], pay: ["fa", "wc"], nwc: ["fa", "wc"] };

export default function Exec({ M, period, setPeriod, cards, ins, exp, go, sync, onExport, labels }) {
  const m = M.available && period !== "ytd" ? M.months.find((x) => x.key === period) : null;
  const sum = [];
  if (M.available) {
    for (const s of M.summary) sum.push({ t: s, src: "Trial balance rebuilt from Tally" });
    for (const x of ins.filter((i) => i.level === "act" || i.level === "watch").slice(0, 2)) sum.push({ t: `${x.title}: ${x.evidence}`, src: x.refs.join(", "), lv: x.level });
  }
  const monthly = M.available ? M.months.map((x) => ({ k: x.label, title: x.month, full: x.full, key: x.key, rev: x.revenue, costs: x.purchasesDirect, opex: x.opex + x.finance + x.depreciation })) : [];
  return (
    <div className="fx-fi">
      <FinBar M={M} period={period} setPeriod={setPeriod} onExport={onExport} sync={sync} />

      <section className="fx-card fx-sum">
        <div className="fx-sumh"><span className="fx-cxi"><Ic n="spark" s={16} /></span>
          <div><h2>Executive summary</h2><div className="sub">{M.company} · {M.available ? `${fmtDate(M.from)} to ${fmtDate(M.to)}` : `balances as at ${fmtDate(M.asOf)}`}{m ? ` · showing ${m.month}` : ""}</div></div>
        </div>
        {sum.length ? (
          <ul>{sum.map((s, i) => <li key={i} className={s.lv || ""}><span>{s.t}</span><em data-tip={tip("Source", [["From", s.src]])}><Ic n="db" s={12} />{s.src.split(",")[0]}</em></li>)}</ul>
        ) : (
          <Empty title="Profit and loss not in this company's export" text="The balances, dues and process checks below are live. Revenue, profit and cash-flow figures appear once the Tally export includes the P&L groups." />
        )}
      </section>

      <div className="fx-kgrid">{cards.map((c) => <KpiCard key={c.id} c={c} onClick={() => go(...(KPI_TAB[c.id] || ["fa", "revenue"]))} />)}</div>

      <div className="fx-g2">
        <Card icon="trend" title="Revenue and costs by month" sub="Click a month to view it. * part month" right={<button className="fx-lnk" onClick={() => go("fa", "revenue")}>Revenue analytics →</button>}>
          {M.available ? <>
            <Bars data={monthly} series={[{ key: "rev", label: "Revenue", color: C.rev }, { key: "costs", label: "Purchases & direct costs", color: C.cost }, { key: "opex", label: "Operating, finance & depreciation", color: C.opex }]} onPick={(d) => setPeriod(d.key)} />
            <Legend items={[{ label: "Revenue", color: C.rev }, { label: "Purchases & direct costs", color: C.cost }, { label: "Operating, finance & depreciation", color: C.opex }]} note="Purchases are before the stock movement, so a month's costs are not its cost of sales." />
          </> : <Empty text="Monthly revenue needs the P&L groups in the export." />}
        </Card>
        <Card icon="alert" title="Needs attention" sub="From the figures, most urgent first" right={<button className="fx-lnk" onClick={() => go("insights")}>All insights →</button>}>
          {ins.length ? (
            <div className="fx-att">{ins.slice(0, 5).map((x) => (
              <button key={x.id} className={`it ${x.level}`} onClick={() => (x.tab === "hub" ? go("hub") : go("insights", x.id))}>
                <span className="lv">{LV[x.level]}</span><b>{x.title}</b><span>{x.evidence}</span>
              </button>
            ))}</div>
          ) : <Empty title="Nothing to flag" text={M.available ? "No financial movement crossed your watch levels." : "Insights need the P&L in the export."} />}
        </Card>
      </div>

      <div className="fx-g2">
        <Card icon="wallet" title="Cash and overdraft" sub={M.available ? "Month-end balances from Tally" : "As at the books date"} right={<button className="fx-lnk" onClick={() => go("fa", "cash")}>Cash flow →</button>}>
          {M.available ? <>
            <Bars data={M.months.map((x) => ({ k: x.label, title: x.month, full: x.full, cash: x.cash, od: x.od }))} series={[{ key: "cash", label: "Cash and bank", color: C.cash }, { key: "od", label: "Overdraft / cash credit", color: C.od }]} h={200} />
            <div className="fx-strip">
              <Stat l="Operating cash flow" v={short(M.cf.operating)} sub={`${fmtDate(M.from)} to ${fmtDate(M.to)}`} cls={M.cf.operating < 0 ? "bad" : ""} />
              <Stat l="Free cash flow" v={short(M.cf.fcf)} sub="Operating less fixed assets bought" cls={M.cf.fcf < 0 ? "bad" : ""} />
              <Stat l="Financing" v={short(M.cf.financing)} sub="Loans and overdraft, net" />
            </div>
          </> : <div className="fx-strip">
            <Stat l="Cash and bank" v={short(M.bal.cash)} sub={`as at ${fmtDate(M.asOf)}`} />
            {M.bal.funds != null && <Stat l="Society funds" v={short(M.bal.funds)} />}
            {M.bal.fds != null && <Stat l="Fixed deposits" v={short(M.bal.fds)} />}
          </div>}
        </Card>
        <Card icon="coin" title="From finding to realised" sub="Approval is not counted as money received" right={<button className="fx-lnk" onClick={() => go("hub")}>Action Hub →</button>}>
          <div className="fx-trail">
            <div><span>Exposure identified</span><b className="num">{short(exp.identified)}</b><i>{exp.overlap > 0 ? `${short(exp.overlap)} overlap removed` : "No overlaps"}</i></div>
            <div><span>Potential recovery / savings</span><b className="num">{short(exp.potential)}</b><i>FlowIQ estimate</i></div>
            <div><span>Approved and sent</span><b className="num">{short(exp.approved)}</b><i>{exp.approvedN} action{exp.approvedN === 1 ? "" : "s"}</i></div>
            <div className="real"><span>Realised in Tally</span><b className="num">{short(exp.realised)}</b><i>Counted only when the receipt, credit note or correction is in the books</i></div>
          </div>
          <h3 className="fx-h3">{labels.overdue}</h3>
          <HRows rows={M.ageing.filter((b) => b.amount).map((b) => ({ k: b.bucket === "Not due" ? "Not yet due" : `${b.bucket} days`, v: b.amount, color: b.bucket === "Not due" ? C.cost : ["1-30", "31-60"].includes(b.bucket) ? C.opex : C.bad }))} total={M.ageTotal} />
        </Card>
      </div>
    </div>
  );
}
