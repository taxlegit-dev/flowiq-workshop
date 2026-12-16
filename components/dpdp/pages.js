"use client";
// The thirteen pages of FlowIQ Privacy. Each one gets the company (o), its record (s), the counts (n) and run() for actions.
import { useEffect, useState } from "react";
import { Ic } from "../fx/ui";
import { Card } from "../fx/fin/kit";
import { PHASES, PLAYBOOK, QUESTIONS, WA_TEMPLATES, controls, ctlStatus, daysLeft, docOf, docTabs, drillSteps, dueIn, dueOn, fmt, plural, shortName, summary, tasks, waBreach, waNotice } from "@/lib/dpdp/model";

/* ---- shared pieces */
const num = (v) => Number(v).toLocaleString("en-IN");
const pick = (v, ok, warn, bad) => (ok.includes(v) ? "ok" : warn.includes(v) ? "warn" : bad.includes(v) ? "bad" : "");
const Tag = ({ c = "", children }) => <span className={`dp-tag ${c}`}>{children}</span>;
const Bar = ({ v, w }) => <span className="dp-bar" style={w ? { width: w } : undefined}><i style={{ width: `${v}%` }} /></span>;
const Kpi = ({ l, v, c = "" }) => <div className={`dp-kpi ${c}`}><span>{l}</span><b className="num">{v}</b></div>;
function Table({ head, rows, wide }) {
  if (!rows.length) return <p className="fx-hint">Nothing yet.</p>;
  return (
    <div className="dp-tw" tabIndex={wide ? 0 : undefined}>
      <table className={wide ? "wide" : ""}><thead><tr>{head.map((h, i) => <th key={i}>{h || <span className="dp-sr">Action</span>}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.key ?? i}>{(r.cells || r).map((c, j) => <td key={j} data-l={head[j]}>{c}</td>)}</tr>)}</tbody></table>
    </div>
  );
}
function Hero({ title, text, side, big, after, children }) {
  return (
    <section className="fx-hero dp-hero">
      <div><h2>{title}</h2><p>{text}</p>{children}</div>
      <div className="r">{side && <span>{side}</span>}{big != null && <b className="num">{big}</b>}{after}</div>
    </section>
  );
}
const NotConnected = ({ name, text, go }) => (
  <div className="dp-warn"><Ic n="alert" /><span><b>{name} is not connected.</b> {text}</span><button className="fx-btn sm pri" onClick={() => go("int")}>Connect</button></div>
);
const Wa = ({ children }) => <div className="dp-wa">{children}</div>;
const stTone = { Tested: "ok", Implemented: "info", "In progress": "warn" };

/* ---- portfolio */
function All({ list, all, openCo }) {
  return <>
    <Hero title={`DPDP programmes generated for ${list.length} companies from their Tally data`} text="Each company's ledgers were read for customers, members, vendors and expenses that point to personal data. Open one to run it."
      side="Individuals and proprietors found" big={list.reduce((t, o) => t + o.people.length, 0)} />
    <Card icon="building" title="Companies" sub="Your FlowIQ team reviews each programme with the company before it goes live">
      <Table head={["Company", "Ledgers / vouchers", "People in ledgers", "Processors", "Controls", "Risks found", "Ready", ""]} rows={list.map((o) => {
        const n = summary(all[o.key]);
        return { key: o.key, cells: [<div key="n"><b>{o.name}</b><small>{o.soc ? "Housing society" : "Company"} · books {fmt(o.asof)}</small></div>, `${o.tally.ledgers || "—"} / ${num(o.tally.vouchers)}`, o.people.length, o.procs.length, n.controls, o.risks.length,
          <div key="r"><Bar v={n.pct} w={110} /><small>{n.pct}%</small></div>, <button key="b" className="fx-btn sm" onClick={() => openCo(o.key)}>Open</button>] };
      })} />
    </Card>
  </>;
}

/* ---- answers read from Tally */
function Setup({ o, s, n, run, go }) {
  return <>
    <Hero title={`${o.name}: answers read from Tally`} side="Most obligations apply from 13 May 2027" big={`${daysLeft()} days`}
      text={`${o.tally.ledgers ? `${o.tally.ledgers} ledgers · ` : ""}${num(o.tally.vouchers)} vouchers · ${plural(o.tally.debtors, o.soc ? "member" : "customer")}${o.soc ? " named" : ""} · ${o.tally.creditors} vendors · books as on ${fmt(o.asof)}. Change any answer the books can't show and regenerate.`} />
    <Card icon="sliders" title="What personal data does the company handle?" sub="Each answer shows what in Tally led to it">
      {QUESTIONS.map(([k, l]) => (
        <div className="dp-q" key={k}><div><b>{l}</b><small>{o.why[k] || ""}</small></div>
          <button className="dp-sw" role="switch" aria-checked={!!s.A[k]} aria-label={l} onClick={() => run({ t: "answer", k })} /></div>
      ))}
    </Card>
    <div className="dp-row"><button className="fx-btn pri" onClick={() => { run({ t: "generate" }); go("home"); }}>Regenerate programme</button>
      <span className="fx-hint">{o.groups.length} data groups · {n.controls} controls · {n.tasks} checklist tasks</span></div>
  </>;
}

/* ---- readiness */
function Home({ o, s, n, go }) {
  const T = tasks(s), both = !n.toConnect, left = s.ppl.length - n.read;
  const att = [
    [both ? "ok" : "warn", both ? "WhatsApp and Zoho Sign connected" : "Connect WhatsApp Business API and Zoho Sign", "int"],
    [left ? "warn" : "ok", left ? `${left} of ${s.ppl.length} people in the ledgers have not read the privacy notice` : "Everyone in the ledgers has read the privacy notice", "consent"],
    [n.due30 ? "bad" : "ok", `${plural(n.due30, "rights request")} due within 30 days`, "rights"],
    [n.unsigned ? "warn" : "ok", `${plural(n.unsigned, "processor")} without a signed agreement`, "vendors"],
    [s.breach?.closed ? "ok" : "warn", s.breach ? (s.breach.closed ? "Breach drill recorded" : "Breach drill is running") : "No breach drill yet", "breach"],
  ];
  return <>
    <Hero title={`${n.pct}% ready for 13 May 2027`} text={`${n.placed} of ${n.controls} controls in place · ${n.done} of ${n.tasks} tasks done · ${plural(s.ev.length, "piece")} of evidence`} side="Days left" big={daysLeft()}><Bar v={n.pct} /></Hero>
    <div className="dp-kpis">
      <Kpi l="Notice read (people in ledgers)" v={`${n.read} / ${s.ppl.length}`} c={left ? "warn" : "ok"} /><Kpi l="Open rights requests" v={n.open} c={n.open ? "warn" : "ok"} />
      <Kpi l="Processor agreements signed" v={`${s.env.length - n.unsigned} / ${s.env.length}`} c={n.unsigned ? "" : "ok"} /><Kpi l="Breach drill" v={s.breach ? (s.breach.closed ? "Done" : "Running") : "Not run"} c={s.breach?.closed ? "ok" : "warn"} />
    </div>
    <div className="dp-g2">
      <div className="dp-col">
        <Card icon="alert" title="Needs attention">{att.map(([c, t, g]) => <div className="dp-li" key={g}><i className={`dp-dot ${c}`} /><div>{t}</div><button className="fx-btn sm" onClick={() => go(g)}>Open</button></div>)}</Card>
        <Card icon="trend" title="Plan to 13 May 2027">{PHASES.map(([name, by], i) => {
          const ts = T.filter((t) => t.ph === i), d = ts.filter((t) => s.done[t.id]).length;
          return <div className="dp-li" key={name}><div><b>{name}</b><small>by {fmt(by)} · {d} of {ts.length} done</small><Bar v={ts.length ? (d / ts.length) * 100 : 0} /></div></div>;
        })}</Card>
      </div>
      <Card icon="search" title="Found in the books" sub="Privacy risks FlowIQ spotted in this company's Tally data">
        {o.risks.map(([t, w, f]) => <div className="dp-li top" key={t}><i className="dp-dot warn" /><div><b>{t}</b><small>{w}</small><small><b>Fix:</b> {f}</small></div></div>)}
      </Card>
    </div>
  </>;
}

/* ---- build */
const DataMap = ({ o }) => <>
  <Card icon="layers" title="Personal data map" sub="Built from the company's own ledgers. Proprietorships count as individuals: the owner's name, phone and PAN are personal data.">
    <Table head={["Who", "From Tally", "Personal data", "Purpose", "Basis", "Where it sits"]} rows={o.groups.map((g) => g.map((x, i) => (i ? x : <b key="w">{x}</b>)))} />
  </Card>
  <Card icon="users" title="Individuals and proprietors found in the ledgers" sub={plural(o.people.length, "name")}>
    <Table head={["Name in Tally", "Role", "Type"]} rows={o.people.map((p) => [p.n, p.k, p.kind])} />
  </Card>
</>;

const Rcm = ({ s, n, run }) => (
  <Card icon="table" title="DPDP risk and control matrix" sub={`${n.controls} controls for your answers. Statuses move as tasks are done and tests run; this becomes the privacy section of the company's RCM in FlowIQ Controls.`}>
    <Table wide head={["Control", "Area", "Risk", "Control activity", "Law", "Type", "Owner", "Frequency", "Evidence", "Status", ""]} rows={controls(s).map((c) => {
      const st = ctlStatus(s, c);
      return { key: c.id, cells: [<code key="i">{c.id}</code>, c.area, c.risk, c.ctl, <code key="l">{c.ref}</code>, c.type, c.own, c.freq, c.ev, <Tag key="s" c={stTone[st]}>{st}</Tag>,
        st === "Implemented" ? <button key="b" className="fx-btn sm" onClick={() => run({ t: "test", id: c.id })}>Test</button> : null] };
    })} />
  </Card>
);

const Check = ({ s, run }) => PHASES.map(([name, by], i) => {
  const ts = tasks(s).filter((t) => t.ph === i), d = ts.filter((t) => s.done[t.id]).length;
  return (
    <Card key={name} icon="checkc" title={`${i + 1}. ${name}`} sub={`by ${fmt(by)}`} right={<Tag c={ts.length && d === ts.length ? "ok" : ""}>{d} of {ts.length}</Tag>}>
      {ts.length ? ts.map((t) => (
        <label className="dp-li" key={t.id}><input type="checkbox" checked={!!s.done[t.id]} onChange={(e) => run({ t: "task", id: t.id, on: e.target.checked })} />
          <div><b>{t.t}</b><small>{t.c} · owner {t.own}</small></div>{s.done[t.id] && <Tag c="ok">Done</Tag>}</label>
      )) : <p className="fx-hint">Nothing in this phase for your answers.</p>}
    </Card>
  );
});

/* ---- notice and consent */
const FILTERS = [["", "All"], ["pending", "Notice not read"], ["agreed", "Agreed"], ["withdrawn", "Withdrawn"]];
function Consent({ o, s, n, run, go }) {
  const [f, setF] = useState("");
  const L = s.ppl.map((p, i) => ({ ...p, i })).filter((p) => !f || (f === "pending" ? p.notice !== "Read" : f === "agreed" ? p.offers === "Agreed" : p.offers === "Withdrawn"));
  const offers = (v) => <Tag c={pick(v, ["Agreed"], ["Asked"], ["Withdrawn", "Declined"])}>{v}</Tag>;
  return <>
    {!s.int.wa && <NotConnected name="WhatsApp Business API" text="Messages below can't be sent yet." go={go} />}
    <Hero title={`Every ${o.soc ? "member" : "customer and vendor"} told, every consent recorded, on WhatsApp`} text="One approved template carries the notice and asks for consent with two buttons. Replies update the register; replying STOP withdraws consent at once." side="Consented" big={`${n.agreed} / ${s.ppl.length}`} />
    <div className="dp-side">
      <Card icon="users" title="People in the ledgers" right={<button className="fx-btn pri sm" disabled={!s.int.wa || !n.unsent} onClick={() => run({ t: "send" })}>{n.unsent ? `Send notice to ${n.unsent} on WhatsApp` : "Notice sent to everyone"}</button>}>
        <div className="dp-chips" role="group" aria-label="Show">{FILTERS.map(([k, l]) => <button key={k} className="fx-chip" aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}</div>
        <Table head={["Name in Tally", "Role", "Privacy notice", "Updates (consent)", ""]} rows={L.map((p) => ({ key: p.i, cells: [<div key="n"><b>{p.n}</b><small>{p.kind}</small></div>, p.k, <Tag key="t" c={pick(p.notice, ["Read"], ["Sent", "Delivered"], ["Not sent"])}>{p.notice}</Tag>, <span key="o">{offers(p.offers)}</span>,
          p.offers === "Agreed" ? <button key="b" className="fx-lnk" onClick={() => run({ t: "stop", i: p.i })}>Simulate STOP</button> : null] }))} />
      </Card>
      <div className="dp-col">
        <Card icon="chat" title="WhatsApp template" sub="privacy_notice_v1">
          <Wa>{waNotice(o, (s.ppl[0]?.n || "there").replace(/^[A-D]-\d{4} /, ""))}</Wa>
          <div className="dp-row"><Tag>{o.soc ? "Yes, add me" : "Yes, send updates"}</Tag><Tag>No thanks</Tag></div>
          <p className="fx-hint">Utility template · {s.int.wa ? "approved by Meta" : "submitted when WhatsApp is connected"} · reply STOP any time to withdraw</p>
        </Card>
        <Card icon="list" title="Consent register">
          <Table head={["Name", "Purpose", "Status"]} rows={s.ppl.filter((p) => p.offers !== "Not asked").map((p) => [p.n, `${o.soc ? "Residents' group" : "Updates"} · notice v1.0`, offers(p.offers)])} />
        </Card>
      </div>
    </div>
  </>;
}

/* ---- notices and policy */
function Docs({ o, s, run, askTeam, go }) {
  const tabs = docTabs(o, s), [t, setT] = useState("cust"), tab = tabs.some(([k]) => k === t) ? t : "cust", [title, parts] = docOf(o, tab);
  return <>
    <div className="dp-chips" role="group" aria-label="Document">{tabs.map(([k, l]) => <button key={k} className="fx-chip" aria-pressed={tab === k} onClick={() => setT(k)}>{l}</button>)}</div>
    <div className="dp-side">
      <article className="fx-card dp-paper"><small>Draft generated by FlowIQ · legal review required before use · v1.0</small><h2>{title}</h2>{parts.map(([h, x]) => <section key={h}><h3>{h}</h3><p>{x}</p></section>)}</article>
      <Card icon="checkc" title="Version and approval" sub="Templates are maintained by the FlowIQ team">
        <div className="dp-li"><div><b>v1.0 · draft</b><small>Generated {fmt(new Date())} from the data map</small></div></div>
        <div className="dp-li"><div><b>Approval</b><small>{tab === "policy" ? "Directors sign on Zoho Sign" : "Owner approves; counsel reviews"}</small></div></div>
        <div className="dp-row">
          {tab === "policy" && (s.polSigned === true ? <Tag c="ok">Signed by the board</Tag> : s.int.zs
            ? <button className="fx-btn sm pri" disabled={!!s.polSigned} onClick={() => run({ t: "policy" })}>{s.polSigned ? "Waiting for directors" : "Send to directors on Zoho Sign"}</button>
            : <button className="fx-btn sm pri" onClick={() => go("int")}>Connect Zoho Sign to send</button>)}
          <button className="fx-btn sm" onClick={askTeam}>Request a wording change</button>
        </div>
      </Card>
    </div>
  </>;
}

/* ---- rights requests */
const STEP = { Open: ["verify", "Verify by WhatsApp OTP", ""], "Identity checked": ["draft", "Prepare response", "pri"], "Response ready": ["close", "Approve & reply", "pri"] };
const Rights = ({ s, n, run, go }) => <>
  {!s.int.wa && n.open > 0 && <NotConnected name="WhatsApp Business API" text="Identity checks and replies need it." go={go} />}
  <div className="dp-kpis"><Kpi l="Open requests" v={n.open} /><Kpi l="Due within 30 days" v={n.due30} c={n.due30 ? "bad" : "ok"} /><Kpi l="Closed" v={n.closed} c="ok" /></div>
  <Card icon="inbox" title="Rights requests and grievances" sub="Names come from the ledgers of this company; requests are simulated. People can WhatsApp the word PRIVACY, use the website form or email. FlowIQ gathers their data from the CRM, Tally and order systems and drafts the reply; a person approves it. Reply within 90 days (Rule 14(3)).">
    <Table head={["Request", "From", "Channel", "Type", "Respond by", "Stage", ""]} rows={s.dsr.map((r) => {
      const d = dueIn(r), b = STEP[r.st];
      return { key: r.id, cells: [<div key="i"><code>{r.id}</code><small>{r.note}</small></div>, r.who, r.ch, r.type, r.st === "Closed" ? "—" : <Tag key="d" c={d < 30 ? "bad" : "warn"}>{fmt(dueOn(r))} · {d < 0 ? `${plural(-d, "day")} late` : plural(d, "day")}</Tag>,
        <Tag key="s" c={r.st === "Closed" ? "ok" : "info"}>{r.st}</Tag>, b ? <button key="b" className={`fx-btn sm ${b[2]}`} onClick={() => run({ t: "right", id: r.id, k: b[0] })}>{b[1]}</button> : null] };
    })} />
  </Card>
</>;

/* ---- breach drill */
function Breach({ o, s, run }) {
  const b = s.breach, [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!b || b.closed) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, [b?.start, b?.closed]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!b) return <>
    <Hero title="Practise the 72-hour breach clock before you need it" text={`Scenario for this company: ${o.breach}.`} after={<button className="fx-btn dp-onnavy" onClick={() => run({ t: "drill" })}>Start breach drill</button>} />
    <Card icon="list" title="Playbook" sub="DPDP s.8(6) and Rule 7">{PLAYBOOK.map((x, i) => <div className="dp-li top" key={x}><span className="dp-no">{i + 1}</span><div>{x}</div></div>)}</Card>
  </>;
  const due = new Date(b.start + 72 * 36e5), left = Math.max(0, due - now), h = Math.floor(left / 36e5), m = Math.floor((left % 36e5) / 6e4), steps = drillSteps(o), done = steps.every(([k]) => b.s[k]);
  return <>
    <Hero title={b.closed ? "Drill complete" : "Breach drill running"} text={`${o.breach} · ${o.affected} affected · started ${new Date(b.start).toLocaleString("en-IN")}`} side="Detailed report to the Board due in"
      big={b.closed ? "—" : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`} after={<span>by {due.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>} />
    <div className="dp-side">
      <Card icon="checkc" title="Steps" right={b.closed ? <button className="fx-btn sm" onClick={() => run({ t: "drill" })}>Run a new drill</button> : null}>
        {steps.map(([k, t, own]) => <label className="dp-li" key={k}><input type="checkbox" checked={!!b.s[k]} disabled={!!b.closed} onChange={(e) => run({ t: "step", k, on: e.target.checked })} /><div><b>{t}</b><small>{own}{b.s[k] ? ` · done ${b.s[k]}` : ""}</small></div></label>)}
        {!b.closed && <div className="dp-row"><button className="fx-btn pri" disabled={!done} onClick={() => run({ t: "closeDrill" })}>Close drill and log evidence</button>{!done && <span className="fx-hint">Tick every step first.</span>}</div>}
      </Card>
      <Card icon="chat" title="WhatsApp template" sub="breach_alert_v1"><Wa>{waBreach(o, b.start)}</Wa><p className="fx-hint">Pre-approved so it can go out without waiting for Meta approval during an incident. A person approves each send.</p></Card>
    </div>
  </>;
}

/* ---- processors, evidence, connections */
const Vendors = ({ o, s, run, go }) => <>
  {!s.int.zs && <NotConnected name="Zoho Sign" text="Agreements can't be sent yet." go={go} />}
  <Card icon="wallet" title="Processor agreements on Zoho Sign" sub={`Each agreement covers purpose, security, breach notice to us within 24 hours, sub-processors and deletion at contract end (s.8(2)). Status updates arrive from Zoho Sign webhooks; the completion certificate is filed as evidence.${o.key === "aanya" ? " Amazon is not listed: it decides how buyer data is used, so it is a separate data fiduciary, not a processor." : ""}`}>
    <Table head={["Vendor (from Tally)", "Role", "Personal data they handle", "Envelope", "Status", ""]} rows={s.env.map((v) => ({ key: v.id, cells: [<b key="n">{v.n}</b>, v.p, v.g, <code key="e">{v.id}</code>, <Tag key="s" c={pick(v.st, ["Completed"], ["Sent", "Viewed"], [])}>{v.st}</Tag>,
      v.st === "Draft" ? <button key="b" className="fx-btn sm" disabled={!s.int.zs} onClick={() => run({ t: "sign", id: v.id })}>Send for signature</button> : <span key="w" className="fx-hint">{v.st === "Completed" ? "certificate filed" : "waiting for signer"}</span>] }))} />
  </Card>
</>;
const Evidence = ({ s }) => (
  <Card icon="shield" title="Evidence log" sub="Every action leaves evidence linked to its control: the same trail auditors see in FlowIQ Controls." right={<Tag>{plural(s.ev.length, "record")}</Tag>}>
    <Table head={["When", "Control", "Evidence", "Source", "Fingerprint"]} rows={s.ev.map((e, i) => ({ key: s.ev.length - i, cells: [e.at, <code key="c">{e.ctl}</code>, e.item, e.src, <code key="h">{e.h}</code>] }))} />
  </Card>
);
const Li = ({ b, children, r }) => <div className="dp-li"><div><b>{b}</b><small>{children}</small></div>{r}</div>;
const Int = ({ o, s, run }) => <>
  <div className="dp-g2">
    <Card icon="chat" title="WhatsApp Business API" sub="Key stays in the vault on the company's own FlowIQ server">
      <Li b="Status" r={s.int.wa ? <Tag c="ok">Connected</Tag> : <button className="fx-btn sm pri" onClick={() => run({ t: "connectWa" })}>Connect</button>}>{s.int.wa ? `Connected · ${shortName(o)} WhatsApp Business account` : "Not connected"}</Li>
      <Li b="Provider">Meta Cloud API or your BSP (e.g. SmartPing) · your own WhatsApp Business account</Li>
      <Li b="Used for">Privacy notice and consent buttons · STOP / PRIVACY keywords · identity OTP for requests · breach alerts · replies to requests</Li>
      <h3 className="dp-h3">Templates</h3>
      <Table head={["Template", "Category", "Status"]} rows={WA_TEMPLATES.map(([t, c]) => [<code key="t">{t}</code>, c, <Tag key="s" c={s.int.wa ? "ok" : ""}>{s.int.wa ? "Approved" : "Not submitted"}</Tag>])} />
    </Card>
    <Card icon="file" title="Zoho Sign" sub="Agreements and approvals that need a signature">
      <Li b="Status" r={s.int.zs ? <Tag c="ok">Connected</Tag> : <button className="fx-btn sm pri" onClick={() => run({ t: "connectZs" })}>Connect</button>}>{s.int.zs ? "Connected · OAuth with the company's Zoho account (zoho.in)" : "Not connected"}</Li>
      <Li b="Used for">Data-processing agreements · board approval of the privacy policy · signed consents where a signature is needed</Li>
      <Li b="Webhooks">Sent, viewed, signed, declined, completed → envelope status + completion certificate to evidence</Li>
      <h3 className="dp-h3">Templates</h3>
      <Table head={["Template", "Signers"]} rows={[["Data-processing agreement v1", "Vendor + company"], ["Privacy policy approval", "Directors"]]} />
    </Card>
  </div>
  <Card icon="sync" title="Integration events" sub="Webhook events received on this server; no message content is sent to FlowIQ.">
    <Table head={["When", "Source", "Event", "Detail"]} rows={s.hooks.slice(0, 30).map((h, i) => ({ key: s.hooks.length - i, cells: [h.at, h.src, <code key="e">{h.ev}</code>, h.detail] }))} />
  </Card>
</>;

export const PAGES = { all: All, setup: Setup, home: Home, map: DataMap, rcm: Rcm, check: Check, consent: Consent, docs: Docs, rights: Rights, breach: Breach, vendors: Vendors, evidence: Evidence, int: Int };
