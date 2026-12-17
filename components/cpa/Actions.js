"use client";
// Findings of a US client: position band, Action Hub, one page per area, the case file and the impact report.
import { useEffect, useState } from "react";
import { METRICS, amountOf, counted, effect, mdy, position, short, usd, usd2 } from "@/lib/us/model";
import { Ic, tip } from "../fx/ui";
import { Card, HRows, downloadCSV } from "../fx/fin/kit";
import { Big, Mono, Table, hue, icon, toCsv } from "./parts";

const open = (state) => (f) => !state.approved[f.id];
const BEF = "#D1242F", AFT = "#178548";
const SRC = { doc: ["Document", "doc"], evi: ["Record", "gst"], miss: ["Missing", "miss"] };

export function Band({ D, L, state, area, areas, onSeg, onImpact }) {
  const fs = area ? L.filter((f) => f.area === area) : L, op = fs.filter(open(state)), found = amountOf(fs), stake = amountOf(op), act = found - stake, ob = Math.max(found, 1), pc = (v) => Math.round((v / ob) * 100);
  const B = effect(D, L, { approved: {} }), N = effect(D, L, state), P = effect(D, L, state, true), p = position(D), label = area ? areas.find((a) => a[0] === area)[1] : D.name;
  const dl = (v, good, f = short) => (Math.abs(v) < 0.05 ? <span className="fx-dl">no change yet</span> : <span className={`fx-dl ${v * good > 0 ? "up" : "dn"}`}>{v > 0 ? "+" : "−"}{f(Math.abs(v))} since you started</span>);
  const trk = (a, n, q) => <span className="fx-trk"><i style={{ width: `${q === a ? 0 : Math.max(0, Math.min(100, ((n - a) / (q - a)) * 100))}%` }} /></span>;
  const d1 = (v) => `${v.toFixed(1)} days`;
  const mix = Object.entries(METRICS).map(([k, m]) => [m[2], amountOf(op.filter((f) => f.metric === k)), { cash: "#5FD6C4", cost: "#9FB8FF", margin: "#D9C27A", risk: "#F3C96B" }[k]]), mt = mix.reduce((s, m) => s + m[1], 0) || 1;
  const st = (k, v, sub, cls, go) => <button className={`fx-stn ${cls}`} onClick={go}><span className="v num">{v}</span><span className="k">{k}</span><span className="s">{sub}</span></button>;
  return (
    <section className={`fx-hero ${area ? "scoped" : ""}`} aria-label="Position">
      <div className="fx-hx">
        <div className="fx-hx-l">
          <div className="fx-hx-k"><span className="fx-live"><i />From QuickBooks</span><span>Books to {mdy(D.asOf)}</span>{area && <span className="fx-scope">{label}</span>}</div>
          <button className="fx-big" onClick={() => onSeg("todo")}><span className="v num"><Big v={stake} /></span><span className="t">still at stake across <b>{op.length} open item{op.length === 1 ? "" : "s"}</b>{fs.length > op.length ? <> · <b>{fs.length - op.length}</b> approved so far</> : " · nothing approved yet"}</span></button>
          <div className="fx-read">
            <div className="fx-r"><span className="l">Cash in bank</span><span className="v num">{short(N.cash)}</span>{dl(N.cash - p.cash, 1)}{trk(B.cash, N.cash, P.cash)}<span className="p">→ {short(P.cash)} if all approved</span></div>
            <div className="fx-r"><span className="l">Days to collect</span><span className="v num">{d1(N.dso)}</span>{dl(N.dso - B.dso, -1, d1)}{trk(B.dso, N.dso, P.dso)}<span className="p">→ {d1(P.dso)} if all approved</span></div>
            <div className="fx-r"><span className="l">Past due from customers</span><span className="v num">{short(N.overdue)}</span>{dl(N.overdue - B.overdue, -1)}{trk(B.overdue, N.overdue, P.overdue)}<span className="p">→ {short(P.overdue)} if all approved</span></div>
          </div>
        </div>
        <div className="fx-rib">
          <h3>From finding to impact <span>{label}</span></h3>
          {[["Found", found, ""], ["Approved", act, "act"], ["Still open", stake, "opn"]].map(([l, v, k]) => <div key={l} className={`fx-rb ${k}`} data-tip={tip(l, [[l, usd(v)], ["Share of found", pc(v) + "%"]])}><span>{l}</span><span className="fx-rbt"><i style={{ width: `${Math.max(v ? 1.5 : 0, (v / ob) * 100).toFixed(1)}%` }} /></span><b className="num">{short(v)}</b></div>)}
          <div className="fx-mixw"><span className="fx-mixh">What the open items are worth</span>
            <div className="fx-mix">{mix.map(([l, v, c]) => v > 0 && <i key={l} style={{ width: `${(v / mt) * 100}%`, background: c }} data-tip={tip(l, [["Amount", usd(v), c]])} />)}</div>
            <div className="fx-mixl">{mix.filter((m) => m[1]).map(([l, v, c]) => <span key={l}><i style={{ background: c }} />{l} {Math.round((v / mt) * 100)}%</span>)}</div></div>
        </div>
      </div>
      <div className="fx-flow">
        {st("Read from QuickBooks", D.ledgerEntries.toLocaleString("en-US"), "ledger entries", "done", () => onSeg("all"))}{st("Items found", fs.length, `${short(found)} at the start`, "", () => onSeg("all"))}
        {st("Needs your approval", op.length, `${short(stake)} at stake`, "you", () => onSeg("todo"))}{st("Approved", fs.length - op.length, `${short(act)} approved`, fs.length > op.length ? "done" : "", () => onSeg("done"))}{st("Impact so far", short(act), "cash, cost, margin and risk", act ? "done" : "", onImpact)}
      </div>
    </section>
  );
}

function Row({ f, state, max, onOpen, onEdit, onUndo, may }) {
  const done = !!state.approved[f.id];
  return (
    <div className={`fx-row sev-${f.sev} ${done ? "done" : ""}`} role="button" tabIndex={0} onClick={() => onOpen(f)} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) onOpen(f); }} aria-label={`Open ${f.party}`}>
      <Mono f={f} sev />
      <div className="fx-row-m"><div className="who">{f.party}<span className={`fx-sev ${f.sev}`}>{f.sev}</span></div><div className="meta"><span>{f.check}</span><i /><span>{f.act}</span></div><div className="what">{f.title}</div></div>
      <div className="fx-row-a" onClick={(e) => e.stopPropagation()}>
        {f.plan ? <span className="fx-hint">For decision</span> : <label className="fx-amt" title={done ? "Undo the approval to change the amount" : "Edit the amount to see its effect"}><input className="num" size={Math.max(6, usd(f.amount).length)} value={usd(f.amount)} onChange={(e) => onEdit(f, e.target.value)} disabled={done} aria-label={`Amount for ${f.party}`} /></label>}
        {!f.plan && <span className="fx-mb"><i style={{ width: `${Math.max(3, (f.amount / Math.max(max, 1)) * 100).toFixed(1)}%` }} /></span>}
      </div>
      <div className="fx-row-n" onClick={(e) => done && e.stopPropagation()}>{done ? <span className="fx-ok"><Ic n="check" s={14} />Approved{may && <button className="fx-lnk" onClick={() => onUndo(f)}><Ic n="undo" s={13} />Undo</button>}</span> : <span className="fx-go">Review</span>}</div>
    </div>
  );
}

export function Hub({ D, L, state, seg, setSeg, area, setArea, uc, setUc, onOpen, onEdit, onUndo, onApproveAll, may }) {
  const isOpen = open(state), pool = L.filter((f) => (seg === "todo" ? isOpen(f) : seg === "done" ? !isOpen(f) : true));
  const rows = pool.filter((f) => (uc ? f.uc === uc : area ? f.area === area : true)), max = Math.max(0, ...rows.map((f) => f.amount));
  const cnt = (k) => L.filter((f) => (k === "todo" ? isOpen(f) : k === "done" ? !isOpen(f) : true)).length;
  const A = D.areas.map(([id, label]) => { const xs = pool.filter((f) => f.area === id); return { id, label, n: xs.length, a: amountOf(xs) }; }), mx = Math.max(1, ...A.map((x) => x.a)), clear = A.filter((x) => !x.n);
  const bulk = uc ? L.filter((f) => f.uc === uc && isOpen(f)).length : 0, checks = (id) => D.order.filter((u) => D.checks[u].a === id && L.some((f) => f.uc === u));
  const xm = (on, click, name, ic, n, a, bar, cls = "") => <button className={`fx-xm ${cls} ${n ? "" : "zero"}`} aria-pressed={on} onClick={click}><span className="n">{ic}{name}</span><span className="c"><b>{n}</b>{a ? ` · ${short(a)}` : ""}</span>{bar != null && <span className="bar"><i style={{ width: `${bar}%` }} /></span>}</button>;
  return (
    <div className="fx-hub">
      <div className="fx-qhead">
        <div className="fx-seg" role="tablist">{[["todo", may ? "Needs your approval" : "Awaiting approval", "alert"], ["done", "Approved", "checkc"], ["all", "All", "list"]].map(([k, l, i]) => <button key={k} aria-pressed={seg === k} onClick={() => setSeg(k)}><Ic n={i} s={15} />{l}<em className="num">{cnt(k)}</em></button>)}</div>
        <span className="fx-qsum"><b>{rows.length}</b> item{rows.length === 1 ? "" : "s"} · <b>{short(amountOf(rows))}</b> · {uc ? D.checks[uc].n : area ? D.areas.find((a) => a[0] === area)[1] : "all areas"} · most severe first</span>
      </div>
      <div className="fx-ws">
        <aside className="fx-mapw"><div className="fx-map"><h3>Exposure map <span>{seg === "todo" ? "open" : seg === "done" ? "approved" : "all"}</span></h3>
          {xm(!area && !uc, () => { setArea(null); setUc(null); }, "All areas", <Ic n="grid" s={15} />, pool.length, amountOf(pool), 100, "all")}
          {A.map((x) => (x.n || x.id === area) && <div key={x.id}>{xm(area === x.id && !uc, () => { setArea(x.id); setUc(null); }, x.label, <span className="sw" style={{ background: hue(x.id) }}><Ic n={icon(x.id)} s={12} /></span>, x.n, x.a, ((x.a / mx) * 100).toFixed(1))}
            {area === x.id && checks(x.id).map((u) => { const xs = pool.filter((f) => f.uc === u); return <div key={u}>{xm(uc === u, () => setUc(u), D.checks[u].n, null, xs.length, amountOf(xs), null, "sub")}</div>; })}</div>)}
          {clear.length > 0 && <p className="fx-clear"><Ic n="checkc" s={14} />Clear: {clear.map((x) => x.label).join(", ")}</p>}
        </div></aside>
        <div className="fx-queue">
          {uc && <details className="fx-how"><summary><span><Ic n="layers" s={15} />How the {D.checks[uc].n} check works</span></summary><p>{D.checks[uc].d}</p></details>}
          {bulk > 1 && seg !== "done" && may && <div className="fx-bulk"><span><b>{bulk}</b> open {D.checks[uc].n} actions</span><button className="fx-btn ghost sm" onClick={() => onApproveAll(uc)}>Approve all {bulk}</button></div>}
          {rows.length ? <div className="fx-list">{rows.map((f) => <Row key={f.id} {...{ f, state, max, onOpen, onEdit, onUndo, may }} />)}</div>
            : <div className="fx-empty"><Ic n="checkc" s={22} /><b>{seg === "done" ? "Nothing approved here yet" : "Nothing waiting here"}</b><span>{seg === "done" ? "Approve an action and it moves here." : "No open actions in this view."}</span></div>}
        </div>
      </div>
    </div>
  );
}

// One area: its checks, before and after, what was cleared and the records behind it.
export function Area({ D, L, state, area, onHub, onOpen, onImpact }) {
  const us = D.order.filter((u) => D.checks[u].a === area), [pick, setPick] = useState(null);
  const uc = us.includes(pick) ? pick : us.find((u) => L.some((f) => f.uc === u)) || us[0], c = D.checks[uc], fs = L.filter((f) => f.uc === uc), op = fs.filter(open(state)), E = D.records[uc], clear = D.clear[uc] || [];
  const a = amountOf(fs), b = amountOf(op), by = (xs) => Object.entries(xs.reduce((m, f) => ({ ...m, [f.party]: (m[f.party] || 0) + f.amount }), {})).map(([k, v]) => ({ k, v })).sort((x, y) => y.v - x.v).slice(0, 8), name = D.areas.find((x) => x[0] === area)[1];
  const kpi = (tag, label, now, t) => <div className="fx-kpi2" data-tip={t}><div className="ktag"><b>{tag}</b>{label}</div><div className="now num">{now}</div><div className="aft num" /></div>;
  return (
    <div className="fx-cx">
      <section className="fx-card">
        <div className="fx-cxh"><span className="fx-cxi" style={{ background: hue(area) }}><Ic n={icon(area)} s={18} /></span><div><h2>{c.n}</h2><div className="sub">{name} · QuickBooks entries to {mdy(D.asOf)}</div></div></div>
        <div className="fx-pbar"><div className="why">{c.d}</div></div>
        <div className="fx-kpis">{kpi("Found", "items", fs.length)}{kpi("At stake", "still open", short(b))}{kpi("Approved", "value", short(a - b))}{kpi("Tested", "records", D.tested[uc]?.toLocaleString("en-US") ?? "—")}</div>
        <div className="fx-ptabs">{us.map((u) => <button key={u} className="fx-ptab" aria-pressed={u === uc} onClick={() => setPick(u)}><Ic n={icon(area)} s={15} />{D.checks[u].n}<em className="num">{L.filter((f) => f.uc === u && !state.approved[f.id]).length}</em></button>)}</div>
      </section>
      <Card icon="scale" title="Before and after" sub="At the start against now, after your approvals">
        <div className="fx-ba2">
          <div className="side b"><div className="sh"><b>At the start</b><span className="tot num">{short(a)}</span></div>{a ? <HRows rows={by(fs)} color={BEF} fmt={short} /> : <span className="fx-na">No amount at stake</span>}</div>
          <div className="side a"><div className="sh"><b>Still open</b><span className="tot num">{short(b)}</span></div>{b ? <HRows rows={by(op)} color={AFT} fmt={short} /> : <span className="fx-na">Nothing open</span>}</div>
        </div>
      </Card>
      <Card icon="checkc" title="Actions" sub={c.act} right={op.length > 0 && <button className="fx-btn pri sm" onClick={() => onHub(area, uc)}>Review {op.length} in the Action Hub →</button>}>
        <div className="fx-flow2"><div className="grp"><ol>
          <li><div className="t">FlowIQ prepares the message or note</div><div className="m">Nothing is sent until you approve it.</div></li>
          <li><div className="t">After approval</div><div className="m">{c.then}.</div></li>
          <li className="end"><div className="t">Closes when</div><div className="m">{c.closes}.</div></li></ol></div></div>
        {fs.length > 0 && <div className="fx-rank">{fs.slice(0, 8).map((f, i) => <button key={f.id} onClick={() => onOpen(f)}><span className="i">{i + 1}</span><Mono f={f} /><span className="p"><b>{f.party}</b><small>{f.title}</small></span><em className="num">{f.plan ? "" : short(f.amount)}</em></button>)}</div>}
      </Card>
      {clear.length > 0 && <Card icon="shield" title="Reviewed and cleared" sub="Looked unusual, but the records explain it"><ul className="fx-hint" style={{ paddingLeft: 18, display: "grid", gap: 6 }}>{clear.map((x) => <li key={x}>{x}</li>)}</ul></Card>}
      {E?.r?.length > 0 && <Card icon="table" title="Records behind this check" sub={`${E.r.length} rows`}><Table head={E.h} rows={E.r} /></Card>}
    </div>
  );
}

export function CaseFile({ D, L, f, state, may, demo, email, waOk, onClose, onApprove, onUndo }) {
  const [subject, setS] = useState(f.mail.s), [body, setB] = useState(f.mail.b), [mail, setMail] = useState(!demo), [wa, setWa] = useState(false), done = !!state.approved[f.id];
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const rest = { ...state.approved }; delete rest[f.id];
  const a = effect(D, L, { approved: rest }), b = effect(D, L, { approved: { ...rest, [f.id]: 1 } }), dy = (v) => `${v.toFixed(1)} days`;
  const eff = [["Cash in bank", a.cash, b.cash, short], ["Days to collect", a.dso, b.dso, dy], ["Past due from customers", a.overdue, b.overdue, short], ["Still at stake", a.atStake, b.atStake, short]].filter((x) => Math.abs(x[1] - x[2]) > 0.04);
  const step = done ? 3 : 1;
  return (
    <>
      <div className="fx-scrim" onClick={onClose} />
      <aside className="fx-drawer" role="dialog" aria-label={`${f.party} – review and approve`}>
        <div className="fx-cf-top">
          <div className="fx-cf-band"><Mono f={f} sev size="lg" /><div><span className="area">{D.areas.find((x) => x[0] === f.area)[1]} · {f.check} · {done ? "Approved" : may ? "Ready for you" : "Awaiting approval"}</span><h2>{f.party}</h2></div><div className="fx-cf-amt"><b className="num">{f.plan ? "For decision" : usd(f.amount)}</b>{!f.plan && <span>{f.nc ? "not added to totals" : "at stake"}</span>}</div></div>
          <button className="fx-x" onClick={onClose} aria-label="Close"><Ic n="x" s={16} /></button>
          <div className="fx-step">{["Found", may ? "Your decision" : "Approval", "Message prepared", "Numbers updated"].map((l, k) => <div key={l} className={k < step ? "on" : k === step ? "cur" : ""}>{l}</div>)}</div>
        </div>
        <div className="fx-cf-body">
          <section className="fx-sec"><h3>Why this was raised</h3><div className="fx-why"><div className="ttl">{f.title}</div><p>{f.what}</p><p>{f.why}</p>
            <div className="fx-facts">{[["Severity", f.sev], ["Owner", f.owner], ["Act within", `${f.within} days`], ...f.facts].map(([k, v]) => <span key={k}>{k} <b>{v}</b></span>)}</div>
            <p className="rev"><b>FlowIQ review:</b> kept - {f.rev}.{f.nc ? ` Not added to totals: ${f.nc.toLowerCase()}.` : ""}</p></div></section>
          <section className="fx-sec"><h3>{done ? "What approving did to the numbers" : "What approving does to the numbers"}</h3>{eff.length ? <div className="fx-eff">{eff.map(([l, x, y, m]) => <div key={l}><span>{l}</span><s className="num">{m(x)}</s><b className="num">{m(y)}</b></div>)}</div> : <p className="fx-hint">The totals do not change.</p>}</section>
          <section className="fx-sec"><h3>{done ? "What was done" : "When you approve"}</h3><div className="fx-plan">
            <div><span>Action</span><b>{f.act}</b></div><div><span>Goes to</span>{f.internal ? "The person named in the message (internal note)." : `The ${f.party} accounts team, by email.`} Here it comes to you{email ? <> at <code>{email}</code></> : null} as a test copy.</div>
            <div><span>Steps</span>{f.steps.join("; ")}</div><div><span>Then</span>{f.then}</div><div><span>Closes when</span>{f.closes}</div></div></section>
          <section className="fx-sec"><h3>Message</h3><div className="fx-mail"><input value={subject} onChange={(e) => setS(e.target.value)} aria-label="Subject" disabled={done} /><textarea value={body} onChange={(e) => setB(e.target.value)} rows={12} aria-label="Message" disabled={done} /></div></section>
          <details className="fx-more"><summary>Evidence and records</summary><div className="fx-checks">{f.ev.map(([k, t], i) => <div key={i}><span className={`fx-src ${SRC[k][1]}`}>{SRC[k][0]}</span>{t}</div>)}{f.eff.map(([k, v]) => <div key={k}><span className="fx-src doc">Effect</span><b>{k}:</b> {v}</div>)}</div></details>
        </div>
        <div className="fx-dact">
          {done ? <><span className="fx-ok big"><Ic n="checkc" s={18} />Approved</span>{may && <button className="fx-btn ghost" onClick={() => onUndo(f)}><Ic n="undo" s={15} />Undo</button>}<button className="fx-btn ghost" onClick={onClose}>Close</button></>
            : !may ? <><span className="fx-hint">An owner or finance manager approves this item.</span><button className="fx-btn ghost" onClick={onClose}>Close</button></>
              : <><button className="fx-btn pri" onClick={() => onApprove({ ...f, subject, body }, mail, wa && waOk)}>{mail || wa ? "Approve and send" : "Approve"}</button><button className="fx-btn ghost" onClick={onClose}>Not now</button>
                <span className="fx-to"><label className={demo ? "off" : ""}><input type="checkbox" checked={mail} disabled={demo} onChange={(e) => setMail(e.target.checked)} /><Ic n="mail" s={14} />Email me</label>{waOk && <label><input type="checkbox" checked={wa} onChange={(e) => setWa(e.target.checked)} /><Ic n="chat" s={14} />WhatsApp me</label>}</span></>}
        </div>
      </aside>
    </>
  );
}

export function Impact({ D, L, state, onOpen }) {
  const [m, setM] = useState(""), [a, setA] = useState(""), [s, setS] = useState(""), [q, setQ] = useState("");
  const C = L.filter(counted), dn = (xs) => xs.filter((f) => state.approved[f.id]), E = effect(D, L, state), mx = Math.max(1, E.found);
  const led = L.filter((f) => (!m || f.metric === m) && (!a || f.area === a) && (!s || (s === "done") === !!state.approved[f.id]) && (!q || `${f.party} ${f.title} ${f.docs.join(" ")} ${f.check}`.toLowerCase().includes(q.toLowerCase())));
  const byU = D.order.map((u) => { const xs = C.filter((f) => f.uc === u); return { u, xs, t: amountOf(xs), d: amountOf(dn(xs)) }; }).filter((x) => x.xs.length);
  const ref = (f) => f.docs.map((d) => d.split(/[|#]/)[0]).slice(0, 2).join(", ");
  const csv = () => downloadCSV(`${D.name.replace(/\W+/g, "_")}_impact.csv`, toCsv([["ID", "Party", "Check", "Outcome", "Finding", "Amount (USD)", "Counted in totals", "Status"], ...led.map((f) => [f.id, f.party, f.check, METRICS[f.metric][0], f.title, Math.round(f.amount * 100) / 100, f.nc ? "No" : "Yes", state.approved[f.id] ? "Approved" : "Open"])]));
  return (
    <div className="fx-imp cf">
      <section className="fx-hero cf-hero" aria-label="Value of approved actions">
        <div className="cf-hl"><div className="fx-hx-k"><span className="fx-live"><i />Updated by your approvals</span><span>All to date</span></div><div className="fx-big" role="group"><span className="v num"><Big v={E.value} /></span><span className="t">value of the actions you approved · <b>{E.done}</b> of {E.total} items approved</span></div></div>
        <div className="fx-rib"><h3>From finding to value</h3>{[["Found", E.found, ""], ["Approved", E.value, "act"], ["Still open", E.atStake, "opn"]].map(([l, v, k]) => <div key={l} className={`fx-rb ${k}`}><span>{l}</span><span className="fx-rbt"><i style={{ width: `${Math.max(v ? 1.5 : 0, (v / mx) * 100).toFixed(1)}%` }} /></span><b className="num">{short(v)}</b></div>)}</div>
      </section>
      <section className="cf-ms" aria-label="Value by outcome">{Object.entries(METRICS).map(([k, [l, col]]) => { const xs = C.filter((f) => f.metric === k), t = amountOf(xs), d = amountOf(dn(xs)); return <button key={k} className={`cf-m ${m === k ? "on" : ""}`} style={{ "--mc": col }} aria-pressed={m === k} onClick={() => setM(m === k ? "" : k)}><span className="l"><i />{l}</span><span className="v num">{short(d)}</span><span className="s">from approved actions</span><span className="g"><span>Found <b>{short(t)}</b></span><span>{dn(xs).length}/{xs.length} approved</span></span></button>; })}</section>
      <section className="fx-tile"><div className="cf-h"><h3>Impact by check</h3><span className="sub">Each document is counted once</span></div><div className="fx-tw"><table className="fx-t cf-t"><thead><tr><th>Check</th><th>Outcome</th><th className="r">Found</th><th className="r">Approved</th><th className="r">Still open</th><th className="r">Items</th></tr></thead>
        <tbody>{byU.map((x) => <tr key={x.u}><td><b>{D.checks[x.u].n}</b></td><td><span className="cf-ochip" style={{ "--mc": METRICS[D.checks[x.u].m][1] }}>{METRICS[D.checks[x.u].m][0]}</span></td><td className="r num">{usd(x.t)}</td><td className="r num">{x.d ? usd(x.d) : "—"}</td><td className="r num">{usd(x.t - x.d)}</td><td className="r num">{dn(x.xs).length}/{x.xs.length}</td></tr>)}</tbody></table></div></section>
      <section className="fx-tile"><div className="cf-h"><h3>Evidence ledger</h3><span className="sub">{led.length} of {L.length} items</span><span className="sp" /><button className="fx-btn sm" onClick={csv}><Ic n="download" s={15} />Download these (CSV)</button></div>
        <div className="cf-f"><input type="search" placeholder="Party, document or issue" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the ledger" />
          <select value={m} onChange={(e) => setM(e.target.value)} aria-label="Outcome"><option value="">All outcomes</option>{Object.entries(METRICS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
          <select value={a} onChange={(e) => setA(e.target.value)} aria-label="Area"><option value="">All areas</option>{D.areas.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <select value={s} onChange={(e) => setS(e.target.value)} aria-label="Status"><option value="">All statuses</option><option value="open">Open</option><option value="done">Approved</option></select></div>
        <div className="fx-tw"><table className="fx-t cf-t cf-led"><thead><tr><th>Party and issue</th><th>Check</th><th className="r">Amount</th><th>Evidence</th><th>Status</th></tr></thead><tbody>{led.map((f) => <tr key={f.id} className="click" onClick={() => onOpen(f)}><td><b>{f.party}</b><span className="sub cl">{f.title}</span></td><td>{f.check}</td><td className="r num">{f.plan ? "—" : usd2(f.amount)}{f.nc && !f.plan && <span className="sub">counted once, elsewhere</span>}</td><td><span className="cf-ref">{ref(f)}</span></td><td><span className={`fx-sev ${state.approved[f.id] ? "clear" : f.sev}`}>{state.approved[f.id] ? "Approved" : f.sev}</span></td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
