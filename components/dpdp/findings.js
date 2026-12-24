"use client";
// FlowIQ Privacy · Findings: what the company's own records show, use case by use case, each with its evidence,
// the law, what has been done, the next steps and who owns it. The rules are in lib/dpdp/findings.js.
import { useMemo, useState } from "react";
import { Ic } from "../fx/ui";
import { Card } from "../fx/fin/kit";
import { LABELS, LABEL_HELP, UCS, UC_ORDER, findings, labelOf, readiness, statusOf } from "@/lib/dpdp/findings";
import { dayGap } from "@/lib/dpdp/model";
import { Due, Facts, Field, FilePick, Panel, Table, Tabs, Tag, Tile } from "./kit";

const TONE = { "Verified": "bad", "Potential risk": "warn", "Evidence missing": "", "Recommendation": "info" };
export const Label = ({ f }) => <Tag c={TONE[labelOf(f)]}>{labelOf(f)}</Tag>;
const SEV = { high: "High", medium: "Medium", low: "Low" };

export function Findings({ o, s, open }) {
  const [lab, setLab] = useState(""), [tab, setTab] = useState("open");
  const all = useMemo(() => findings(s, o), [s, o]), live = all.filter((f) => statusOf(f) !== "Dismissed"), gone = all.filter((f) => statusOf(f) === "Dismissed");
  const shown = (tab === "open" ? live : gone).filter((f) => !lab || labelOf(f) === lab);
  const n = (l) => live.filter((f) => labelOf(f) === l).length;
  return <>
    <div className="dp-kpis">
      {LABELS.map((l) => <Tile key={l} v={n(l)} l={l.toLowerCase()} c={l === "Verified" && n(l) ? "bad" : l === "Potential risk" && n(l) ? "warn" : ""} pressed={lab === l} on={() => setLab(lab === l ? "" : l)} />)}
    </div>
    <p className="fx-hint dp-fdnote">FlowIQ read {o.own ? "your file" : "the books"} and checked them for the eight duties every business has from 13 May 2027. {readiness()} {lab ? LABEL_HELP[lab] : "Press a number to see one kind only."}</p>
    <div className="dp-bar2"><Tabs label="Show" v={tab} set={setTab} items={[["open", "Open", live.length], ["gone", "Not an issue", gone.length]]} /></div>
    {UC_ORDER.map((uc) => { const L = shown.filter((f) => f.uc === uc); if (!L.length) return null; const u = UCS[uc];
      return <Card key={uc} icon="pulse" title={`${uc} · ${u.name}`} sub={`${u.group} · ${u.law}`}>
        <Table head={["Finding", "Label", "Severity", "Owner", "Due", ""]} rows={L.map((f) => ({ key: f.id, cells: [
          <button key="t" className="dp-name" onClick={() => open({ p: "finding", id: f.id })}>{f.title}</button>, <Label key="l" f={f} />, SEV[f.sev], f.own,
          <Due key="d" d={f.due} n={dayGap(f.due)} />, <button key="b" className="fx-btn sm" onClick={() => open({ p: "finding", id: f.id })}>Open</button>] }))} />
      </Card>; })}
    {!shown.length && <p className="dp-empty"><Ic n="checkc" s={18} />{tab === "open" ? (lab ? "None of this kind." : "No open findings. Scan again when the books change.") : "Nothing marked as not an issue."}</p>}
  </>;
}

// One finding in the side panel, always in the same seven parts.
export function FindingPanel({ id, o, s, run, act, close }) {
  const f = findings(s, o).find((x) => x.id === id), [why, setWhy] = useState(""), [note, setNote] = useState(""), [file, setFile] = useState(null), [ask, setAsk] = useState("");
  if (!f) return <Panel title="Finding closed" onClose={close}><p className="fx-hint">The records no longer show this finding. It was fixed, or the data changed.</p></Panel>;
  const u = UCS[f.uc], st = statusOf(f), d = (x) => run({ t: "fd", uc: f.uc, id: f.id, title: f.title, ...x });
  const go = () => { if (f.act?.run) { f.act.run.forEach((a) => run(a)); close(); } else if (f.act?.panel) act(f.act.panel); };
  const history = s.ev.filter((e) => e.src.startsWith("Findings") && e.item.startsWith(f.title)).slice(0, 5);
  return <Panel title={f.title} sub={`${f.uc} · ${u.name}`} onClose={close} foot={<>
    {f.act && <button className="fx-btn pri" onClick={go}>{f.act.l}</button>}
    {f.label === "Potential risk" && !f.dec && <><button className="fx-btn" onClick={() => d({ st: "Confirmed" })}>Confirm</button><button className="fx-btn" onClick={() => setAsk("no")}>Not an issue</button></>}
    {f.decide && f.decide !== "Add proof" && <button className={`fx-btn ${f.act ? "" : "pri"}`} onClick={() => d({ st: f.decide === "Approve" ? "Approved" : f.decide })}>{f.decide}</button>}
    {f.decide === "Add proof" && <button className="fx-btn pri" onClick={() => setAsk("proof")}>Add proof</button>}
    {!f.dec && f.label !== "Potential risk" && <button className="fx-btn" onClick={() => d({ st: "In progress" })}>Mark in progress</button>}
    {f.dec && <button className="fx-btn" onClick={() => d({ st: "" })}>Undo decision</button>}
  </>}>
    <h3>1 · Company assessment</h3>
    <Facts rows={[["Company", o.name], ["What was read", f.assess], ["Checked", "On this screen, from the latest data"]]} />
    <h3>2 · Identified issue</h3>
    <p><Label f={f} /> <Tag>{SEV[f.sev]} severity</Tag></p><p>{f.issue}</p>
    <h3>3 · Supporting evidence</h3>
    {f.ev && <Table head={f.ev.head} rows={f.ev.rows.slice(0, 40)} />}{f.ev?.rows.length > 40 && <p className="fx-hint">And {f.ev.rows.length - 40} more.</p>}
    {f.looked.length > 0 && <p className="fx-hint"><b>Looked for and not found:</b> {f.looked.join("; ")}.</p>}
    <p className="fx-hint">Personal values (phone, email, PAN, bank) are never shown here, only which ones are held.</p>
    <h3>4 · Impact and law</h3>
    <Facts rows={[["Why it matters", u.why], ["Law", u.law], ["Applies from", "13 May 2027"], ["Penalty band", u.pen]]} />
    <h3>5 · Corrective measures</h3>
    {f.done.length || f.dec ? <ul className="dp-ul">{f.done.map((x) => <li key={x}>{x}</li>)}{f.dec && <li>{f.dec.st} by {f.dec.by || "you"} on {f.dec.at}{f.dec.why ? `: ${f.dec.why}` : ""}{f.dec.proof ? ` · ${f.dec.proof}` : ""}</li>}</ul> : <p className="fx-hint">Nothing recorded yet.</p>}
    <h3>6 · Recommended actions</h3>
    <ol className="dp-ul">{f.steps.map((x) => <li key={x}>{x}</li>)}</ol>
    <h3>7 · Ownership and tracking</h3>
    <Facts rows={[["Owner", f.own], ["Due", <Due key="d" d={f.due} n={dayGap(f.due)} />], ["Status", st], ["Closes when", f.decide === "Add proof" ? "Proof is added" : f.decide ? `It is marked ${f.decide === "Approve" ? "approved" : f.decide.toLowerCase()}` : "The records no longer show it"]]} />
    {history.length > 0 && <><p className="fx-hint"><b>History</b></p><ul className="dp-ul">{history.map((e) => <li key={e.h}>{e.at} · {e.item.slice(f.title.length + 2)}</li>)}</ul></>}
    {ask === "no" && <div className="dp-box"><Field l="Why is this not an issue?" hint="Kept with the finding, for review."><textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} /></Field>
      <div className="dp-row"><button className="fx-btn pri sm" disabled={!why.trim()} onClick={() => { d({ st: "Not an issue", why }); setAsk(""); }}>Save</button><button className="fx-btn sm" onClick={() => setAsk("")}>Cancel</button></div></div>}
    {ask === "proof" && <div className="dp-box"><Field l="What was done"><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field><FilePick file={file} set={setFile} />
      <div className="dp-row"><button className="fx-btn pri sm" disabled={!note.trim() && !file} onClick={() => { d({ st: "Fixed", note, file }); setAsk(""); }}>Save proof</button><button className="fx-btn sm" onClick={() => setAsk("")}>Cancel</button></div></div>}
  </Panel>;
}
