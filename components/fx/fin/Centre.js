"use client";
// Reporting Centre and Settings.
import { useState } from "react";
import { Ic, tip } from "../ui";
import { DEFAULT_THRESHOLDS, METHOD, fmtDate, short, statementRows, toCSV } from "@/lib/fin";
import { reportUrl } from "@/lib/companies";
import { Card, Empty, Stmt, downloadCSV } from "./kit";
import { ExportBtn } from "../Board";

export const RC_TABS = [["statements", "Financial statements", "table"], ["mis", "MIS reports", "file"], ["actionable", "Actionable reports", "report"], ["impact", "Impact reports", "trend"], ["builder", "Report builder", "sliders"]];
export const ST_TABS = [["sources", "Data sources", "db"], ["sync", "Synchronisation status", "sync"], ["config", "Financial configuration", "cog"], ["access", "User and access", "users"]];

function Tabs({ tabs, tab, setTab }) {
  return <div className="fx-ftabs" role="tablist">{tabs.map(([k, l, i]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Ic n={i} s={15} />{l}</button>)}</div>;
}

function DlList({ co, items, empty }) {
  if (!items.length) return <Empty text={empty} />;
  return (
    <div className="fx-dl">{items.map((d) => (
      <a key={d.id} href={reportUrl(co, d.filename)} download={d.filename}>
        <span className="fx-cxi lt"><Ic n={d.format === "pdf" ? "file" : "report"} s={16} /></span>
        <div><b>{d.short || d.title}</b><span>{d.covers} · built {fmtDate(String(d.built_at || "").slice(0, 10))}</span></div>
        {d.verified ? <span className="fx-chip2 ok" data-tip={tip("Checked", [["Figures", "Checked against the books when the report was built"]])}>Checked</span> : <span />}
        <em>{d.format.toUpperCase()}<Ic n="download" s={14} /></em>
      </a>
    ))}</div>
  );
}

export function Reports({ M, tab, setTab, co, downloads, go, findings, approved, ins, company, live, say }) {
  const pack = (kind) => <><ExportBtn kind={kind} fmt="pdf" args={live} onDone={say}>PDF</ExportBtn><ExportBtn kind={kind} fmt="xlsx" args={live} onDone={say}>Excel</ExportBtn></>;
  const g = (re) => downloads.filter((d) => re.test(d.group || d.title));
  const P = M.pl;
  const stamp = (M.asOf || "").replace(/-/g, "");
  const exports = [
    { id: "pl", l: "Profit and loss", s: "Revenue to net profit with % of revenue", ok: M.available, csv: () => toCSV(statementRows(M)) },
    { id: "cf", l: "Cash flow statement", s: "Indirect method, opening to closing cash", ok: M.available, csv: () => toCSV([["Cash flow", `${fmtDate(M.from)} to ${fmtDate(M.to)}`], ["Opening cash and bank", Math.round(M.cf.opening)], ...["operating", "investing", "financing"].flatMap((k) => [[k.toUpperCase(), ""], ...(M.cf.lines[k] || []).map((l) => [l[0], Math.round(l[1])]), [`Net ${k}`, Math.round(M.cf[k])]]), ["Closing cash and bank", Math.round(M.cf.closing)]]) },
    { id: "monthly", l: "Monthly trend", s: "Revenue, costs, cash and overdraft by month", ok: M.available, csv: () => toCSV([["Month", "Revenue", "Purchases & direct", "Operating expenses", "Finance costs", "Depreciation", "Other income", "Result before stock", "Cash end", "Overdraft end", "Full month"], ...M.months.map((m) => [m.month, m.revenue, m.purchasesDirect, m.opex, m.finance, m.depreciation, m.otherIncome, m.beforeStock, m.cash, m.od, m.full ? "yes" : "no"].map((v) => (typeof v === "number" ? Math.round(v) : v)))]) },
    { id: "wc", l: "Working capital report", s: "Debtors, stock, creditors, overdraft; DSO, DPO, DIO", ok: M.available, csv: () => toCSV([["", "1 Apr", M.asOf, "Change"], ...["debtors", "stock", "creditors", "od", "net"].map((k) => [k, Math.round(M.wc[k].start), Math.round(M.wc[k].now), Math.round(M.wc[k].now - M.wc[k].start)]), ["DSO", M.wc.dso], ["DPO", M.wc.dpo], ["DIO", Math.round(M.wc.dio)], ["Cash conversion cycle", Math.round(M.wc.ccc)]]) },
    { id: "ageing", l: "Receivable ageing", s: "Bill-wise buckets and the largest customer balances", ok: M.ageing.length > 0, csv: () => toCSV([["Bucket", "Amount"], ...M.ageing.map((b) => [b.bucket, Math.round(b.amount)]), [], ["Customer", "Ledger balance", "Overdue"], ...M.topOverdue.map((p) => [p.party, Math.round(p.balance), Math.round(p.overdue)])]) },
    { id: "exp", l: "Expense report", s: "Largest operating and direct cost heads", ok: M.available, csv: () => toCSV([["Head", "Type", "Amount", "% of revenue"], ...M.heads.operating.map((h) => [h.head, "Operating", Math.round(h.amount), ((h.amount / P.revenue) * 100).toFixed(1)]), ...M.heads.direct.map((h) => [h.head, "Direct", Math.round(h.amount), ((h.amount / P.revenue) * 100).toFixed(1)])]) },
    { id: "ins", l: "Management insights", s: "Every insight with its evidence and source", ok: ins.length > 0, csv: () => toCSV([["Level", "Area", "Insight", "Evidence", "Compared", "Cause", "Impact", "Action", "Responsible", "Source"], ...ins.map((x) => [x.level, x.area, x.title, x.evidence, x.compare, x.cause, x.impact != null ? Math.round(x.impact) : "", x.action, x.fn, x.refs.join("; ")])]) },
    { id: "find", l: "Action Hub findings", s: "Every finding with amount, status and owner", ok: findings.length > 0, csv: () => toCSV([["ID", "Check", "Party", "Finding", "Severity", "Amount", "Status", "Owner"], ...findings.map((f) => [f.id, f.uc, f.party, f.title, f.severity, Math.round(f.amount || 0), approved[f.id] ? "Approved" : "Open", f.owner])]) },
  ];
  return (
    <div className="fx-fi">
      <Tabs tabs={RC_TABS} tab={tab} setTab={setTab} />
      {tab === "impact" && <Card icon="trend" title="Business impact report" sub="What your approved actions achieved, with the evidence" right={pack("biz")}><p className="fx-hint">Built now from your approvals.</p></Card>}
      {tab === "statements" ? <>
        <Card icon="grid" title="Financial overview report" sub="Revenue, profit, cash, working capital and receivables, with what needs attention" right={pack("fin")}><p className="fx-hint">Built now from the same figures as the dashboard.</p></Card>
        {M.available ? <div className="fx-g2">
          <Card icon="table" title="Profit and loss statement" sub={`${fmtDate(M.from)} to ${fmtDate(M.to)}`} right={<button className="fx-btn sm" onClick={() => downloadCSV(`${company}_PL_${stamp}.csv`, exports[0].csv())}><Ic n="download" s={14} />CSV</button>}>
            <Stmt rows={statementRows(M).slice(1).map((r) => ({ l: r[0], v: r[1], cls: /profit|EBITDA|Cost of sales/.test(r[0]) ? "tot" : "" }))} pctOf={P.revenue} />
          </Card>
          <Card icon="wallet" title="Cash flow statement" sub="Indirect method" right={<button className="fx-btn sm" onClick={() => go("fa", "cash")}>Open →</button>}>
            <Stmt rows={[{ l: "Opening cash and bank", v: M.cf.opening }, { l: "Operating activities", v: M.cf.operating }, { l: "Investing activities", v: M.cf.investing }, { l: "Financing activities", v: M.cf.financing }, { l: "Closing cash and bank", v: M.cf.closing, cls: "tot" }]} />
            <h3 className="fx-h3">Comparative working capital</h3>
            <Stmt cols={["", "1 Apr", fmtDate(M.asOf)]} rows={[["Debtors", "debtors"], ["Stock", "stock"], ["Creditors", "creditors"], ["Overdraft", "od"], ["Net working capital", "net"]].map(([l, k]) => ({ l, v: [M.wc[k].start, M.wc[k].now], cls: k === "net" ? "tot" : "" }))} />
          </Card>
        </div> : <Card icon="table" title="Profit and loss statement"><Empty title="Not in this company's export" text="The P&L groups are not exported for this company yet." /></Card>}
        <div className="fx-g3">
          <Card icon="scale" title="Balance sheet"><Empty text="The full balance sheet (capital, reserves, loans, fixed assets) is not in the export yet. Working-capital lines are above." /></Card>
          <Card icon="list" title="Trial balance"><Empty text={`FlowIQ rebuilds it from Tally on every sync (${M.source?.vouchers || "—"} vouchers, Dr = Cr checked) but does not export it yet.`} /></Card>
          <Card icon="db" title="General ledger"><Empty text="Ledger and voucher detail needs the extended Tally export." /></Card>
        </div>
      </> : tab === "mis" ? <Card icon="file" title="MIS reports" sub="Daily, weekly and monthly, built by FlowIQ from the books"><DlList co={co} items={g(/MIS|MC monthly|Fund/i)} empty="No MIS report has been built for this company yet." /></Card>
        : tab === "actionable" ? <Card icon="report" title="Actionable and action reports" sub="What to act on, by owner and due date"><DlList co={co} items={g(/Action|Defaulter/i)} empty="No actionable report has been built yet." /></Card>
          : tab === "impact" ? <Card icon="trend" title="Impact reports" sub="What the approved actions achieved" right={<button className="fx-btn pri sm" onClick={() => go("impact")}>Open the live impact report →</button>}><DlList co={co} items={g(/Impact/i)} empty="No impact report has been built yet." /></Card>
            : <Card icon="sliders" title="Report builder" sub="Export any page's figures; they come from the same calculations as the dashboard">
              <div className="fx-dl">{exports.map((x) => (
                <button key={x.id} disabled={!x.ok} onClick={() => downloadCSV(`${company}_${x.id}_${stamp}.csv`, x.csv())}>
                  <span className="fx-cxi lt"><Ic n="table" s={16} /></span><div><b>{x.l}</b><span>{x.ok ? x.s : "Not available for this company"}</span></div><span /><em>CSV<Ic n="download" s={14} /></em>
                </button>
              ))}</div>
            </Card>}
    </div>
  );
}

export function Settings({ M, tab, setTab, sync, user, cfg, setCfg, demo, onSignOut }) {
  const S = M.source;
  const [draft, setDraft] = useState(cfg);
  const T = [["gmWatch", "Gross margin below (%)"], ["npWatch", "Net margin below (%)"], ["icrWatch", "Interest cover below (x), watch"], ["icrAct", "Interest cover below (x), act"],
    ["dsoWatch", "DSO above (days), watch"], ["dsoAct", "DSO above (days), act"], ["cccWatch", "Cash cycle above (days)"], ["over60Watch", "Over 60 days above (% of dues)"],
    ["stockGrowthWatch", "Stock growth since 1 Apr above (%)"], ["odGrowthWatch", "Overdraft growth since 1 Apr above (%)"], ["conc1Watch", "Largest customer above (% of receivables)"],
    ["conc5Watch", "Top 5 customers above (% of receivables)"], ["cashConvWatch", "Cash conversion of profit below (%)"], ["expenseJumpWatch", "Monthly operating expenses up by (%)"]];
  return (
    <div className="fx-fi">
      <Tabs tabs={ST_TABS} tab={tab} setTab={setTab} />
      {tab === "sources" ? <div className="fx-g2">
        <Card icon="db" title="Tally" sub={S ? `${S.provenance} · read-only` : "Read-only"}>
          {S ? <>
            <Stmt cols={["Voucher type", "Count"]} rows={(S.voucher_types || []).map((v) => ({ l: v.name, v: String(v.count) })).concat([{ l: "All vouchers", v: String(S.vouchers), cls: "tot" }])} />
            <h3 className="fx-h3">Masters</h3>
            <Stmt cols={["Master", "Count"]} rows={Object.entries(S.masters || {}).map(([k, v]) => ({ l: k.replace(/_/g, " "), v: String(v) }))} />
          </> : <Empty text="Source details are not in this company's export." />}
        </Card>
        <Card icon="file" title="Supporting documents" sub="Other sources FlowIQ reads">
          {S?.sources?.length ? S.sources.map((s) => <div key={s.index} className="fx-dg"><span className="l">{s.name}</span><b className="num">{s.files} files</b><span className={`fx-chip2 ${s.state === "ok" ? "ok" : "watch"}`}>{s.state === "ok" ? "Connected" : s.state}</span><span className="f">{s.detail}</span></div>) : <Empty text="No other sources connected." />}
          <p className="fx-fnote"><Ic n="db" s={14} />{S?.basis || "Balances come from the trial balance rebuilt from Tally."}</p>
        </Card>
      </div>
        : tab === "sync" ? <Card icon="sync" title="Synchronisation status" sub={`Books up to ${fmtDate(M.asOf)} · last sync ${fmtDate(sync?.date)} · health ${sync?.health ?? "—"}/100`}>
          {M.health.length ? M.health.map((h) => (
            <div key={h.check} className="fx-dg"><span className="l">{h.check.replace(/_/g, " ")}</span><b className="num">{h.weight ? `${h.weight} pts` : ""}</b>
              <span className={`fx-chip2 ${h.status === "PASS" ? "ok" : h.status === "WARN" ? "watch" : "act"}`}>{h.status === "PASS" ? "Pass" : h.status === "WARN" ? "Warning" : "Fail"}</span><span className="f">{h.detail} · affects {h.impact}</span></div>
          )) : <Empty text="No sync checks recorded for this company." />}
          {(() => { const d = M.asOf ? Math.round((Date.now() - new Date(M.asOf + "T23:59:59")) / 864e5) : null; return d > 7 ? <p className="fx-fnote warn"><Ic n="alert" s={14} />The books are {d} days old: figures stop at {fmtDate(M.asOf)}. Run a sync on the Tally PC to bring them up to date.</p> : null; })()}
        </Card>
          : tab === "config" ? <div className="fx-g2">
            <Card icon="cog" title="Calculation policy" sub="One policy for every page, export and insight">
              <Stmt cols={["Measure", "How it is worked out"]} rows={[["Total revenue", "revenue"], ["Net profit", "net"], ["Gross profit margin", "gm"], ["EBITDA", "ebitda"], ["Cash and bank", "cash"], ["Trade receivables", "rec"], ["Trade payables", "pay"], ["Net working capital", "nwc"]].map(([l, k]) => ({ l, v: METHOD[k] }))} />
              <h3 className="fx-h3">Tally groups tied to the P&L</h3>
              {M.available ? <Stmt cols={["Tally group", "Difference"]} rows={Object.entries(M.tie).map(([k, v]) => ({ l: k, v: Math.abs(v) < 1 ? "Ties" : short(v) }))} /> : <Empty text="No P&L groups in this company's export." />}
              <p className="fx-fnote"><Ic n="db" s={14} />Ledgers are classified by their Tally group. Custom group mapping and fixed/variable tags will be set here once the ledger list is exported.</p>
            </Card>
            <Card icon="sliders" title="Watch levels" sub="Your thresholds for Financial Health and insights. Not benchmarks."
              right={<><button className="fx-btn sm" onClick={() => { setDraft(DEFAULT_THRESHOLDS); setCfg(DEFAULT_THRESHOLDS); }}>Defaults</button><button className="fx-btn pri sm" onClick={() => setCfg(draft)}>Save</button></>}>
              <div className="fx-cfg">{T.map(([k, l]) => (
                <label key={k}><span>{l}</span><input className="num" type="number" value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: Number(e.target.value) })} /></label>
              ))}</div>
            </Card>
          </div>
            : <Card icon="users" title="User and access" sub="Who sees what">
              <div className="fx-dg"><span className="l">Signed in as</span><b>{user.name}</b><span className="fx-chip2 ok">{demo ? "Demo" : "Active"}</span><span className="f">{user.email || "Demo mode, emails off"}</span></div>
              <div className="fx-dg"><span className="l">Workspace</span><b>Your own</b><span className="fx-chip2 info">Isolated</span><span className="f">Each user has a separate copy of every company; approvals and edits stay in this browser and are never shared.</span></div>
              <div className="fx-dg"><span className="l">Tally access</span><b>Read-only</b><span className="fx-chip2 info">Safe</span><span className="f">FlowIQ never writes to Tally from this workspace.</span></div>
              <div className="fx-dg"><span className="l">Emails</span><b>Your address only</b><span className="fx-chip2 info">Test</span><span className="f">Approved messages are sent to you as test copies, not to the parties.</span></div>
              <div className="fx-dg"><span className="l">Team members and roles</span><b>—</b><span className="fx-chip2 na">Not available</span><span className="f">Managed by your FlowIQ administrator.</span></div>
              {!demo && <p><button className="fx-btn sm" onClick={onSignOut}><Ic n="logout" s={14} />Sign out</button></p>}
            </Card>}
    </div>
  );
}
