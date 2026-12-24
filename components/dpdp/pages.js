"use client";
// The pages of FlowIQ Privacy. Each gets the company (o), its record (s), the counts (n), run() for actions and open() for the side panel.
import { useEffect, useMemo, useState } from "react";
import { Ic } from "../fx/ui";
import { Card } from "../fx/fin/kit";
import { KINDS, PLAYBOOK, VQ, docTabs, when } from "@/lib/dpdp/texts";
import { PHASES, QUESTIONS, REPORTS, TOLD, WA_TEMPLATES, advice, controls, ctlStatus, daysLeft, dueIn, dueOn, fmt, isDone, people, plainName, plural, queue, report, risk, shortName, steps, summary, tasks, toCSV, toICS, waiting } from "@/lib/dpdp/model";
import { Company, Documents, Reset, Site } from "./library";
import { Findings } from "./findings";
import { Bar, Due, Facts, Li, Table, Tabs, Tag, Tile, Warn, num, saveText } from "./kit";


const safe = (t) => t.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");

/* ---- portfolio */
function All({ list, all, openCo, open }) {
  const rows = list.map((o) => { const s = all[o.key], q = queue(s, o); return { o, n: summary(s), q, late: q.filter((x) => x.in < 0).length }; });
  return <>
    <Card icon="building" title={plural(list.length, "company", "companies")} sub={`${people(rows.reduce((a, r) => a + r.n.people, 0))} found in the books. Open a company to work on it.`} right={<button className="fx-btn pri sm" onClick={() => open({ p: "import", fresh: true })}><Ic n="sync" s={14} />Scan a Tally file</button>}>
      <Table head={["Company", "People", "Told", "Open requests", "Vendors unsigned", "Open work", "Ready", ""]} rows={rows.map(({ o, n, q, late }) => ({ key: o.key, cells: [
        <div key="n"><b>{o.name}</b><small>{o.own ? "Your file, kept in this browser" : `Sample ${o.soc ? "housing society" : "company"}`} · {o.tally.ledgers ? `${num(o.tally.ledgers)} ledgers, ` : ""}{o.tally.vouchers ? `${num(o.tally.vouchers)} vouchers, ` : ""}{plural(o.risks.length, "risk")} found</small></div>, n.people, `${n.told} of ${n.people}`, <span key="r">{n.open}{n.due30 ? <> <Tag c="warn">{n.due30} due in 30 days</Tag></> : null}</span>, n.unsigned, <span key="q">{q.length}{late ? <> <Tag c="bad">{late} late</Tag></> : null}</span>,
        <div key="p"><Bar v={n.pct} w={100} /><small>{n.pct}%</small></div>, <button key="b" className="fx-btn sm" onClick={() => openCo(o.key)}>Open</button>] }))} />
    </Card>
    {!list.some((o) => o.own) && <section className="fx-card dp-cta"><div><h2>Start with your own books</h2><p>Export ledgers from Tally and scan the file here. FlowIQ finds the people in it, lists what to do and opens each message ready to send. The file is not uploaded.</p></div><button className="fx-btn" onClick={() => open({ p: "import", fresh: true })}>Scan a Tally file</button></section>}
  </>;
}

/* ---- home: the work queue */
function Next({ o, s, n, go, open, act }) {
  const [f, setF] = useState("all"), [own, setOwn] = useState(""), [more, setMore] = useState(false), q = useMemo(() => queue(s, o), [s, o]), W = waiting(s);
  const late = q.filter((x) => x.in < 0), week = q.filter((x) => x.in <= 7), owners = [...new Set(q.map((x) => x.own))].sort();
  const L = (f === "late" ? late : f === "week" ? week : q).filter((x) => !own || x.own === own), show = more ? L : L.slice(0, 10), T = tasks(s);
  return <>
    <div className="dp-kpis">
      <Tile v={daysLeft()} l="days to 13 May 2027" on={() => go("reports")} /><Tile v={late.length} l="overdue" c={late.length ? "bad" : "ok"} pressed={f === "late"} on={() => setF(f === "late" ? "all" : "late")} />
      <Tile v={`${n.people - n.told} of ${n.people}`} l="people without a notice" c={n.people - n.told ? "warn" : "ok"} on={() => go("people")} /><Tile v={`${n.proven} of ${n.controls}`} l="controls proven" on={() => go("controls")} />
    </div>
    <div className="dp-side">
      <Card icon="checkc" title="Do next" sub={L.length ? `${plural(L.length, "thing")} to do, most urgent first` : undefined} right={<><button className="fx-btn sm" onClick={() => open({ p: "newTask" })}>Add task</button><button className="fx-btn sm" disabled={!L.length} onClick={() => saveText(`${safe(plainName(o))}_dpdp_dates.ics`, toICS(L, o), "text/calendar")}><Ic n="clock" s={14} />Add to calendar</button></>}>
        <div className="dp-filter"><Tabs label="Show" v={f} set={(x) => { setF(x); setMore(false); }} items={[["all", "All", q.length], ["late", "Overdue", late.length], ["week", "Next 7 days", week.length]]} />
          <select value={own} onChange={(e) => setOwn(e.target.value)} aria-label="Owner"><option value="">All owners</option>{owners.map((x) => <option key={x}>{x}</option>)}</select></div>
        {show.map((x, i) => <div className={`dp-job ${x.hot ? "hot" : ""}`} key={x.key}>
          <div className="m"><b>{x.title}</b><small>{x.sub}</small></div>
          <button className="dp-meta" onClick={() => open({ p: "plan", item: { key: x.key, title: x.title, own: x.own, due: x.due, page: x.page } })} aria-label={`Change owner or date: ${x.title}`}><Due d={x.due} n={x.in} /><span>{x.own}</span></button>
          <button className={`fx-btn sm ${i === 0 ? "pri" : ""}`} onClick={() => act(x.panel)}>{x.act}</button>
        </div>)}
        {!L.length && <p className="dp-empty"><Ic n="checkc" s={18} />{f === "all" && !own ? "Nothing left to do. Scan again when the books change." : "Nothing here."}</p>}
        {L.length > 10 && <button className="fx-lnk" onClick={() => setMore(!more)}>{more ? "Show fewer" : `Show all ${L.length}`}</button>}
      </Card>
      <div className="dp-col">
        <Card icon="clock" title="Waiting for others">{W.map((w) => <Li key={w.key} b={w.t} r={<button className="fx-btn sm" onClick={() => act(w.panel)}>Open</button>}>{w.sub}</Li>)}{!W.length && <p className="fx-hint">Nobody owes you anything right now.</p>}</Card>
        <Card icon="trend" title={`${n.pct}% ready`} sub={`${n.done} of ${n.tasks} tasks done`}>{PHASES.map(([name, by], i) => { const ts = T.filter((t) => t.ph === i), d = ts.filter((t) => isDone(s, t.id)).length; return <Li key={name} b={name} r={<span className="dp-pc"><Bar v={ts.length ? (d / ts.length) * 100 : 0} w={84} /></span>}>by {fmt(by)} · {d} of {ts.length}</Li>; })}</Card>
      </div>
    </div>
  </>;
}

/* ---- people and data */
function People({ o, s, n, run, open }) {
  const [tab, setTab] = useState("people"), [q, setQ] = useState(""), [f, setF] = useState(""), [max, setMax] = useState(50);
  const F = [["", "All", () => true], ["doubt", "To confirm", (p) => p.cls === "doubt"], ["untold", "No notice", (p) => p.cls === "person" && !TOLD.includes(p.notice)], ["agreed", "Agreed to updates", (p) => p.offers === "Agreed"], ["firm", "Companies", (p) => p.cls === "firm"], ["gone", "Not in latest scan", (p) => p.gone]];
  const base = s.ppl.filter((p) => (f === "gone" ? true : !p.gone)), L = base.filter(F.find(([k]) => k === f)[2]).filter((p) => !q || `${p.n} ${p.k}`.toLowerCase().includes(q.toLowerCase()));
  return <>
    <div className="dp-bar2"><Tabs label="View" v={tab} set={setTab} items={[["people", "People", base.filter((p) => p.cls !== "firm").length], ["map", "Data map", o.groups.length], ["biz", "Your business"]]} />
      {o.own ? <button className="fx-btn sm" onClick={() => open({ p: "import" })}><Ic n="sync" s={14} />Scan a newer file</button> : <span className="fx-hint">Read from {o.tally.ledgers ? `${o.tally.ledgers} ledgers and ` : ""}{num(o.tally.vouchers)} vouchers, books to {fmt(o.asof)}</span>}</div>
    {tab === "people" && <>
      {n.doubt > 0 && <Warn act={<button className="fx-btn sm pri" onClick={() => open({ p: "confirm" })}>Confirm</button>}><b>{plural(n.doubt, "party", "parties")} may or may not be a person.</b> They get no notice until you decide.</Warn>}
      <Card icon="users" title="People in the books" sub="A proprietor counts as a person. Open a name to see what you hold and what was sent." right={<button className="fx-btn pri sm" disabled={n.people === n.told} onClick={() => open({ p: "send", kind: "notice" })}>{n.people === n.told ? "Everyone told" : "Send privacy notice"}</button>}>
        <div className="dp-filter"><input type="search" placeholder="Search a name" aria-label="Search a name" value={q} onChange={(e) => setQ(e.target.value)} /><div className="dp-chips" role="group" aria-label="Filter">{F.filter(([k, , t]) => !k || s.ppl.some(t)).map(([k, l]) => <button key={k} className="fx-chip" aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}</div></div>
        <Table empty="No one matches." head={["Name", "Role", "Type", "Notice", "Updates", ""]} rows={L.slice(0, max).map((p) => ({ key: p.id, cells: [<button key="n" className="dp-name" onClick={() => open({ p: "person", id: p.id })}>{p.n}</button>, p.k, p.cls === "doubt" ? <Tag key="t" c="warn">To confirm</Tag> : p.kind, p.cls === "person" ? <Tag key="s">{p.notice}</Tag> : null, p.cls === "person" ? <Tag key="o">{p.offers}</Tag> : null, <button key="b" className="fx-btn sm" onClick={() => open({ p: "person", id: p.id })}>Open</button>] }))} />
        {L.length > max && <button className="fx-lnk" onClick={() => setMax(max + 100)}>Show more ({L.length - max} left)</button>}
      </Card></>}
    {tab === "map" && <>
      <Card icon="layers" title="Personal data map" sub="Whose data you hold, why, and where it sits"><Table head={["Who", "In the books", "Personal data", "Why you use it", "Ground", "Where it sits"]} rows={o.groups.map((g) => g.map((x, i) => (i ? x : <b key="w">{x}</b>)))} /></Card>
      <Card icon="alert" title="Risks found in the books">{s.risks.map((r) => <div className="dp-li top" key={r.id}><i className={`dp-dot ${r.done ? "ok" : "warn"}`} /><div><b>{r.t}</b><small>{r.w}</small><small><b>{r.done ? "Done" : "Fix"}:</b> {r.done ? `${r.done.proof} · ${r.done.at}` : r.f}</small></div>{r.done ? <Tag c="ok">Done</Tag> : <button className="fx-btn sm" onClick={() => open({ p: "risk", id: r.id })}>Add proof</button>}</div>)}{!s.risks.length && <p className="fx-hint">None found.</p>}</Card></>}
    {tab === "biz" && <Card icon="sliders" title="What does the business do with personal data?" sub="Your answers decide which controls and tasks apply">{QUESTIONS.map(([k, l]) => <div className="dp-q" key={k}><div><b>{l}</b><small>{o.why[k] || ""}</small></div>{!!s.A[k] !== !!o.A[k] && <Reset label={l} on={() => run({ t: "undoItem", k: "answer", id: k, name: l })} />}<button className="dp-sw" role="switch" aria-checked={!!s.A[k]} aria-label={l} onClick={() => run({ t: "answer", k })} /></div>)}</Card>}
  </>;
}

/* ---- messages */
function Messages({ o, s, n, open, act }) {
  const [tab, setTab] = useState("send"), asked = s.ppl.filter((p) => p.offers !== "Not asked" && !p.gone), st = (tab) => s.docs[tab]?.st || "Draft";
  const jobs = [["notice", "Tell people what you hold and how to reach you. This comes first.", n.people - n.told, "still to be told"], ["consent", "Ask before sending offers or adding anyone to a group. No reply means no.", n.people - asked.filter((p) => p.cls === "person").length, "not asked yet"], ["offer", "Goes only to people who said yes and have not stopped.", n.agreed, "agreed"]];
  return <>
    <Tabs label="View" v={tab} set={setTab} items={[["send", "Send"], ["texts", "Short texts", docTabs(o, s).length], ["consent", "Consent register", asked.length], ["log", "Sent", s.msgs.length]]} />
    {tab === "send" && <div className="dp-g3">{jobs.map(([k, t, c, l], i) => <section className="fx-card dp-act" key={k}><h2>{KINDS[k].l}</h2><p>{t}</p><div><b className="num">{c}</b> {l}</div><button className={`fx-btn ${i === 0 && c ? "pri" : ""}`} disabled={!c} onClick={() => open({ p: "send", kind: k })}>{k === "offer" ? "Write an update" : "Prepare message"}</button></section>)}</div>}
    {tab === "send" && n.failed > 0 && <Warn act={<button className="fx-btn sm pri" onClick={() => open({ p: "send", kind: "notice", who: "failed", ch: "email" })}>Send again</button>}><b>{plural(n.failed, "notice")} could not be delivered.</b> Use email or a printed copy.</Warn>}
    {tab === "texts" && <Card icon="file" title="Short texts" sub="To paste on a form, a website or a sign. The full versions are in Documents."><Table head={["Text", "Version", "Status", ""]} rows={docTabs(o, s).map(([k, l]) => [<b key="l">{l}</b>, s.docs[k] ? s.docs[k].v : 1, <Tag key="s">{st(k)}</Tag>, <button key="b" className="fx-btn sm" onClick={() => open({ p: "doc", tab: k })}>{st(k) === "Approved" ? "Open" : "Review"}</button>])} /></Card>}
    {tab === "consent" && <Card icon="list" title="Consent register" sub="Who agreed to what, when and how" right={<button className="fx-btn sm" disabled={!n.agreed} onClick={() => open({ p: "campaign" })}><Ic n="download" s={14} />Campaign list</button>}><Table empty="Nobody has been asked yet." head={["Name", "Purpose", "Status", "When", "How", ""]} rows={asked.map((p) => ({ key: p.id, cells: [p.n, o.soc ? "Residents' group" : "Product updates", <Tag key="s">{p.offers}</Tag>, p.oAt, p.oBy || "", <button key="b" className="fx-btn sm" onClick={() => open({ p: "person", id: p.id })}>Record a reply</button>] }))} /></Card>}
    {tab === "log" && <Card icon="chat" title="Messages sent"><Table empty="Nothing sent yet." head={["When", "Message", "By", "To", "Result", "Approved by", ""]} rows={s.msgs.map((m) => { const c = {}; m.to.forEach((t) => { c[t.st] = (c[t.st] || 0) + 1; }); return { key: m.id, cells: [m.at, KINDS[m.kind].l, { whatsapp: "WhatsApp", email: "Email", print: "Print" }[m.ch], people(m.to.length), <span key="r" className="dp-tags">{Object.entries(c).map(([k, v]) => <Tag key={k} c={["Read", "Sent", "Printed"].includes(k) ? "ok" : k === "Failed" ? "bad" : "warn"}>{`${v} ${k.toLowerCase()}`}</Tag>)}{!s.own && m.ch !== "print" && <Tag c="">simulated</Tag>}</span>, m.by, m.own && m.to.some((t) => !["Sent", "Skipped"].includes(t.st)) ? <button key="b" className="fx-btn sm" onClick={() => act({ p: "batch", id: m.id })}>Continue</button> : null] }; })} /></Card>}
  </>;
}

/* ---- requests */
function Requests({ s, n, open }) {
  const [f, setF] = useState("open"), L = s.dsr.filter((r) => (f === "open" ? r.st !== "Closed" : r.st === "Closed")).sort((a, b) => dueIn(a) - dueIn(b));
  return <>
    <div className="dp-bar2"><Tabs label="Show" v={f} set={setF} items={[["open", "Open", n.open], ["closed", "Closed", n.closed]]} /><div className="dp-row"><button className="fx-btn sm" onClick={() => open({ p: "channels" })}>Tell people how to ask</button><button className="fx-btn pri sm" onClick={() => open({ p: "newRequest" })}>Log a request</button></div></div>
    <Card icon="inbox" title={f === "open" ? "Open requests" : "Closed requests"} sub="People can ask to see, correct or erase their data, stop messages or complain. Reply within 90 days.">
      <Table empty={f === "open" ? "No open requests." : "None closed yet."} head={["Request", "From", "Came by", f === "open" ? "Reply by" : "Closed", f === "open" ? "Stage" : "Result", ""]} rows={L.map((r) => { const d = dueIn(r); return { key: r.id, cells: [<div key="i"><b>{r.type}</b><small>{r.id}{r.note ? ` · “${r.note}”` : ""}</small></div>, r.who, r.ch, r.st === "Closed" ? r.closed : <Tag key="d" c={d < 0 ? "bad" : d < 30 ? "warn" : ""}>{`${fmt(dueOn(r))} · ${d < 0 ? `${-d} days late` : `${plural(d, "day")} left`}`}</Tag>, r.st === "Closed" ? <Tag key="s" c={r.outcome === "Refused" ? "warn" : "ok"}>{r.outcome}</Tag> : <Tag key="s">{r.st}</Tag>, <button key="b" className="fx-btn sm" onClick={() => open({ p: "request", id: r.id })}>{{ Open: "Verify", "Identity checked": "Prepare reply", "Response ready": "Review reply", Closed: "View" }[r.st]}</button>] }; })} />
    </Card>
  </>;
}

/* ---- breach room */
const hm = (ms) => { const m = Math.floor(Math.abs(ms) / 6e4); return `${ms < 0 ? "−" : ""}${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
function Breach({ s, run, open }) {
  const b = s.breach, [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!b || b.closed) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, [b?.start, b?.closed]); // eslint-disable-line react-hooks/exhaustive-deps
  const past = s.past.length > 0 && <Card icon="list" title="Past"><Table head={["Opened", "Type", "What happened", "Result"]} rows={s.past.map((p) => [when(p.start), p.mode === "real" ? "Incident" : "Drill", p.what, p.closed ? (p.late?.length ? `Late: ${p.late.join(", ")}` : "In time") : "Not finished"])} /></Card>;
  if (!b) return <>
    <section className="fx-card dp-cta"><div><h2>Is personal data lost, leaked or seen by the wrong person?</h2><p>Open an incident now. FlowIQ runs the clocks, lists who is affected and writes the messages and reports.</p></div><div className="dp-row"><button className="fx-btn dp-red" onClick={() => open({ p: "incident", mode: "real" })}>Report an incident</button><button className="fx-btn" onClick={() => open({ p: "incident", mode: "drill" })}>Practise with a drill</button></div></section>
    <Card icon="list" title="The six steps" right={s.done["PRV-08-1"] ? <Tag c="ok">Accepted</Tag> : <button className="fx-btn sm" onClick={() => run({ t: "task", id: "PRV-08-1", note: "Steps read and accepted" })}>We accept these steps</button>}>{PLAYBOOK.map((x, i) => <div className="dp-li top" key={x}><span className="dp-no">{i + 1}</span><div>{x}</div></div>)}</Card>{past}</>;
  const S = steps(s), nextK = S.find(([k]) => !b.s[k])?.[0], done = !nextK, clocks = S.filter((x) => x[3]);
  return <>
    <section className={`fx-hero dp-hero ${b.mode === "real" ? "real" : ""}`}><div><span className="dp-kind">{b.mode === "real" ? "Incident" : "Practice drill"}{b.closed ? " · closed" : ""}</span><h2>{b.what}</h2><p>{b.data} · {b.who} · aware since {when(b.start)}</p></div>
      <div className="dp-clocks">{clocks.map(([k, t, , h]) => { const left = b.start + h * 36e5 - (b.s[k]?.ms ?? now); return <div key={k}><span>{t}</span><b className={`num ${left < 0 ? "late" : ""}`}>{b.s[k] ? (left < 0 ? "Late" : "In time") : hm(left)}</b><small>{b.s[k] ? `filed ${b.s[k].at}` : `${left < 0 ? "was due" : "left, by"} ${when(b.start + h * 36e5)}`}</small></div>; })}</div></section>
    <Card icon="checkc" title="Steps" right={b.closed ? <button className="fx-btn sm" onClick={() => open({ p: "incident", mode: "drill" })}>Start a new one</button> : <button className={`fx-btn sm ${done ? "pri" : ""}`} disabled={!done} onClick={() => run({ t: "closeBreach" })}>{b.mode === "real" ? "Close incident" : "Close drill"}</button>}>
      {S.map(([k, t, own], i) => { const d = b.s[k], msg = k === "people" && !(s.own && b.mode === "drill"); return <div className="dp-li" key={k}><span className={`dp-no ${d ? "ok" : ""}`}>{d ? <Ic n="check" s={14} /> : i + 1}</span><div><b>{t}</b><small>{d ? `${d.note} · ${d.at} · ${d.by}` : own}</small></div>{!b.closed && <div className="dp-two">{msg && d && <button className="fx-lnk" onClick={() => open({ p: "send", kind: "breach" })}>Send again</button>}{!d && <button className={`fx-btn sm ${k === nextK ? "pri" : ""}`} onClick={() => open(msg ? { p: "send", kind: "breach" } : { p: "step", k })}>{msg ? "Write message" : ["certin", "board1", "board2"].includes(k) ? "Get report text" : "Record"}</button>}{msg && !d && s.own && <button className="fx-lnk" onClick={() => open({ p: "step", k })}>Told another way</button>}</div>}</div>; })}
    </Card>{past}</>;
}

/* ---- vendors */
function Vendors({ o, s, open }) {
  const done = s.env.filter((v) => v.st === "Completed").length;
  return <Card icon="wallet" title="Vendors that handle personal data" sub={`${done} of ${s.env.length} agreements signed. You stay responsible for what they do with it.${o.key === "aanya" ? " Amazon is not listed: it decides how it uses buyer data, so it is not your processor." : ""}`} right={<button className="fx-btn sm" onClick={() => open({ p: "newVendor" })}>Add vendor</button>}>
    <Table empty="No vendor found. Add anyone outside who sees personal data, such as a courier, payroll or software vendor." head={["Vendor", "Personal data", "Risk", "Agreement", "Renew by", ""]} rows={s.env.map((v) => ({ key: v.id, cells: [<div key="n"><b>{v.n}</b><small>{v.p}</small></div>, v.g, <Tag key="r">{risk(v)}</Tag>, <Tag key="s">{v.st}</Tag>, v.renew ? fmt(v.renew) : "", <button key="b" className="fx-btn sm" onClick={() => open({ p: "vendor", id: v.id })}>{v.st === "Draft" ? (VQ.every(([k]) => v.q[k] !== undefined) ? "Send agreement" : "Check") : v.st === "Completed" ? "Open" : "Remind"}</button>] }))} />
  </Card>;
}

/* ---- controls and proof */
function Controls({ s, o, n, open }) {
  const [tab, setTab] = useState("controls"), [q, setQ] = useState(""), E = s.ev.filter((e) => !q || `${e.ctl} ${e.item} ${e.src}`.toLowerCase().includes(q.toLowerCase()));
  return <>
    <Tabs label="View" v={tab} set={setTab} items={[["controls", "Controls", n.controls], ["proof", "Evidence log", s.ev.length], ["files", "Files", s.files.length], ["keep", "How long to keep"]]} />
    {tab === "controls" && <Card icon="shield" title="Controls" sub="Finish the tasks, then test that it works"><Table head={["Control", "What we do", "Owner", "Tasks", "Status", ""]} rows={controls(s).map((c) => { const T = tasks(s).filter((t) => t.c === c.id), st = ctlStatus(s, c), ready = ["Ready to test", "Failed test"].includes(st) && c.id !== "PRV-08"; return { key: c.id, cells: [<div key="n"><b>{c.area}</b><small>{c.id} · {c.ref}</small></div>, c.ctl, c.own, `${T.filter((t) => isDone(s, t.id)).length} of ${T.length}`, <Tag key="s">{st}</Tag>, <button key="b" className="fx-btn sm" onClick={() => open(ready ? { p: "test", id: c.id } : { p: "control", id: c.id })}>{ready ? "Run test" : "Open"}</button>] }; })} /></Card>}
    {tab === "proof" && <Card icon="list" title="Evidence log" sub="Written by FlowIQ as you work. Entries cannot be edited." right={<button className="fx-btn sm" onClick={() => saveText(`${safe(plainName(o))}_evidence.csv`, toCSV(report("evidence", s, o)), "text/csv")}><Ic n="download" s={14} />CSV</button>}><div className="dp-filter"><input type="search" placeholder="Search the log" aria-label="Search the log" value={q} onChange={(e) => setQ(e.target.value)} /></div><Table empty="No match." head={["When", "Control", "What happened", "Source", "Mark"]} rows={E.slice(0, 200).map((e, i) => ({ key: i, cells: [e.at, e.ctl, e.item, e.src, <code key="h">{e.h}</code>] }))} /></Card>}
    {tab === "files" && <Card icon="file" title="Files filed as proof" sub="FlowIQ keeps the name and fingerprint. The files stay with you."><Table empty="Attach files when you finish a task or a test." head={["File", "Control", "Size", "Filed", "SHA-256"]} rows={s.files.map((f, i) => ({ key: i, cells: [<b key="n">{f.name}</b>, f.ctl, `${Math.max(1, Math.round(f.size / 1024))} KB`, f.at, <code key="h" title={f.sha}>{f.sha.slice(0, 16)}…</code>] }))} /></Card>}
    {tab === "keep" && <Card icon="clock" title="How long to keep data" sub={s.retain ? `Approved ${s.retain.at} by ${s.retain.by}` : "Not approved yet"} right={<button className="fx-btn sm pri" onClick={() => open({ p: "retain" })}>{s.retain ? "Change" : "Review and approve"}</button>}><Table empty="Review the suggested periods and approve them." head={["Data", "Keep for", "Why"]} rows={(s.retain?.rows || []).map((r) => [<b key="l">{r.l}</b>, r.keep, r.why])} /></Card>}
  </>;
}

/* ---- reports */
function Reports({ o, s, n, act, user }) {
  const [k, setK] = useState("summary"), R = k === "summary" ? null : report(k, s, o), A = advice(s, o), q = queue(s, o), bad = controls(s).filter((c) => ctlStatus(s, c) === "Failed test");
  return <>
    <div className="dp-bar2 dp-noprint"><label className="dp-pick"><span>Report</span><select value={k} onChange={(e) => setK(e.target.value)}>{REPORTS.map(([x, l]) => <option key={x} value={x}>{l}</option>)}</select></label><div className="dp-row">{R && <button className="fx-btn sm" onClick={() => saveText(`${safe(plainName(o))}_${k}.csv`, toCSV(R), "text/csv")}><Ic n="download" s={14} />Download CSV</button>}<button className="fx-btn pri sm" onClick={() => window.print()}>Print or save as PDF</button></div></div>
    <article className="fx-card dp-paper dp-print"><small>{plainName(o)} · {fmt(new Date())} · prepared by {user.name}{s.own ? "" : " · sample data, sends are simulated"}</small><h2>{REPORTS.find(([x]) => x === k)[1]}</h2>
      {R ? <Table wide={R.head.length > 6} empty="Nothing to report." head={R.head} rows={R.rows} /> : <>
        <p className="dp-lead">{plainName(o)} is {n.pct}% ready, with {plural(daysLeft(), "day")} left until the main DPDP duties start on 13 May 2027. {q.filter((x) => x.in < 0).length ? `${plural(q.filter((x) => x.in < 0).length, "item")} overdue.` : "Nothing is overdue."}</p>
        <Facts rows={[["People told what you hold", `${n.told} of ${n.people}`], ["Agreed to updates", n.agreed], ["Requests", `${n.open} open, ${n.closed} closed${n.due30 ? `, ${n.due30} due within 30 days` : ""}`], ["Vendor agreements", `${s.env.length - n.unsigned} of ${s.env.length} signed`], ["Controls proven by a test", `${n.proven} of ${n.controls}`], ["Breach drill", s.run["PRV-08"] ? `${s.run["PRV-08"].res === "Pass" ? "Passed" : "Not passed"} ${s.run["PRV-08"].at}` : "Not done"]]} />
        <h3>What to do first</h3><ol className="dp-adv">{A.map((x) => <li key={x.t}><div><b>{x.t}</b><span>{x.why}</span></div><button className="fx-btn sm dp-noprint" onClick={() => act(x.panel)}>Do it</button></li>)}{!A.length && <li><div><b>Keep going</b><span>Test each control and scan the books every month.</span></div></li>}</ol>
        {bad.length > 0 && <><h3>Controls that failed a test</h3><ul>{bad.map((c) => <li key={c.id}>{c.area} ({c.id}): {s.run[c.id].note}</li>)}</ul></>}
        <h3>Penalties the law allows</h3><p>Up to ₹250 crore for weak security, up to ₹200 crore for not reporting a breach or failing children&apos;s duties, and up to ₹50 crore for other failures.</p></>}
    </article>
  </>;
}

/* ---- settings */
function Settings({ o, s, open, backup, restore, reset, forget }) {
  return <div className="dp-g2">
    <div className="dp-col">
      <Card icon="chat" title="Privacy contact" sub="Used in every notice, reply and report" right={<button className={`fx-btn sm ${s.info.saved ? "" : "pri"}`} onClick={() => open({ p: "contact" })}>{s.info.saved ? "Change" : "Add"}</button>}><Facts rows={[["Name", s.info.name || "Not set"], ["Email", s.info.email || "Not set"], ["WhatsApp", s.info.wa || "Not set"], ["Notice link", s.info.web || "Not set"]]} /></Card>
      <Card icon="sync" title="How messages go out">{s.own ? <><Li b="WhatsApp and email" r={<Tag c="ok">Ready</Tag>}>FlowIQ opens each message in your own WhatsApp or mail. You press send.</Li><Li b="Signatures" r={<Tag c="ok">Ready</Tag>}>Download the agreement, get it signed and attach the signed copy.</Li><Li b="Automatic sending" r={<Tag c="">Not available yet</Tag>}>Needs your WhatsApp Business and Zoho Sign accounts and a server to hold the keys.</Li></>
        : <><Li b="WhatsApp (simulated)" r={<button className="fx-btn sm" onClick={() => open({ p: "connect", k: "wa" })}>{s.int.wa ? "Connected" : "Connect"}</button>}>Notices, consent, identity codes, breach alerts</Li><Li b="Zoho Sign (simulated)" r={<button className="fx-btn sm" onClick={() => open({ p: "connect", k: "zs" })}>{s.int.zs ? "Connected" : "Connect"}</button>}>Vendor agreements and the privacy policy</Li><h3 className="dp-h3">WhatsApp templates</h3><Table head={["Template", "Meta category", "Status"]} rows={WA_TEMPLATES.map(([t, c]) => [<code key="t">{t}</code>, c, <Tag key="s" c={s.int.wa ? "ok" : ""}>{s.int.wa ? "Approved" : "Not submitted"}</Tag>])} /></>}</Card>
    </div>
    <div className="dp-col">
      <Card icon="db" title="Your work" sub="Saved only in this browser, on this device"><Li b="Back up" r={<button className="fx-btn sm" onClick={backup}><Ic n="download" s={14} />Download</button>}>{s.own ? "The file holds names, phones and emails. Keep it safe." : "Take your progress to another device."}</Li><Li b="Restore" r={<label className="fx-btn sm">Choose file<input type="file" accept=".json" className="dp-sr" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) restore(f); }} /></label>}>From a FlowIQ Privacy backup of this company</Li><Li b="Start again" r={<button className="fx-btn sm" onClick={reset}>Start again</button>}>Clears the work for {shortName(o)} and keeps the scan</Li>{o.own && <Li b="Delete this company" r={<button className="fx-btn sm dp-redl" onClick={forget}>Delete</button>}>Removes the names and all work from this browser</Li>}</Card>
      <Card icon="sync" title="Recent activity" sub={s.own ? undefined : "Simulated events"}><Table empty="Nothing yet." head={["When", "Source", "Detail"]} rows={(s.own ? s.ev.map((e) => ({ at: e.at, src: e.src, detail: e.item })) : s.hooks.map((h) => ({ ...h, detail: `${h.detail} (${h.ev.split(".").pop()})` }))).slice(0, 12).map((h, i) => ({ key: i, cells: [h.at, h.src, h.detail] }))} /></Card>
    </div>
  </div>;
}

export const PAGES = { all: All, next: Next, findings: Findings, people: People, messages: Messages, docs: Documents, site: Site, company: Company, requests: Requests, breach: Breach, vendors: Vendors, controls: Controls, reports: Reports, settings: Settings };
