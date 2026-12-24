"use client";
// Every piece of work that opens in the side panel. Each gets x = { o, s, run, open, close, go, say, user, demo, testMail }.
import { useState } from "react";
import { Ic } from "../fx/ui";
import { SAMPLE_CSV, decode, readFile, toCompany } from "@/lib/dpdp/scan";
import { DOCS, KINDS, LANGS, RATE, REFUSE, RTYPES, VQ, boardText, docText, eraseItems, fill, heldOf, replyText, template } from "@/lib/dpdp/texts";
import { agreement, keepRows } from "@/lib/dpdp/library";
import { Reset } from "./library";
import { LIB, OWNERS, addDays, audience, ctlStatus, dueIn, dueOn, fmt, iso, isDone, mask, people, plainName, plural, reach, risk, steps, STEP_TEXT, tasks, toCSV } from "@/lib/dpdp/model";
import { Facts, Field, FilePick, Letter, Li, Panel, Tag, Warn, copy, saveText } from "./kit";
import { FindingPanel } from "./findings";

const Go = ({ children, ...p }) => <button className="fx-btn pri" {...p}>{children}</button>;
const mobOk = (v) => !v || /^[6-9]\d{9}$/.test(v), mailOk = (v) => !v || /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v);
const safe = (t) => t.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");

/* ---- scan a file exported from Tally */
function Import({ o, close, onImport }) {
  const [name, setName] = useState(o?.own ? o.name : ""), [res, setRes] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setErr(""); setRes(null);
    if (/\.(xlsx?|zip|pdf)$/i.test(f.name)) return setErr("Save it as CSV first. In Excel: File, Save As, CSV.");
    if (f.size > 25e6) return setErr("The file is over 25 MB. Export only the ledgers (masters), without vouchers.");
    setBusy(true); try { setRes({ rows: readFile(decode(await f.arrayBuffer())), file: f.name }); } catch (x) { setErr(x.message); } setBusy(false);
  };
  let c = null, bad = err; if (res) try { c = toCompany(name.trim() || "My company", res.rows); } catch (x) { bad = x.message; }
  const L = c?.people || [];
  return <Panel title="Scan a Tally file" sub="FlowIQ finds the people in your books and builds your programme" onClose={close}
    foot={<><Go disabled={!c || !name.trim()} onClick={() => onImport(c)}>{o?.own ? "Update my company" : "Build my programme"}</Go><button className="fx-btn" onClick={close}>Cancel</button></>}>
    <div className="dp-note"><Ic n="shield" /><span><b>Your file is not uploaded.</b> It is read in this browser. Names, phones and emails are saved only in this browser. PAN and GSTIN are used to tell a person from a company and are not saved.</span></div>
    <Field l="Company name"><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="As it should appear in messages" /></Field>
    <div className="dp-file"><label className="fx-btn"><Ic n="file" s={15} />{busy ? "Reading…" : res ? "Choose another file" : "Choose CSV or XML"}<input type="file" accept=".csv,.txt,.xml,.tsv" className="dp-sr" onChange={pick} /></label>{res && <span><b>{res.file}</b></span>}</div>
    {bad && <Warn>{bad}</Warn>}
    {c ? <>
      <Facts rows={[["Ledgers read", c.tally.ledgers], ["People found", L.filter((p) => p.cls === "person").length], ["To confirm", L.filter((p) => p.cls === "doubt").length], ["Companies left out", c.firms], ["Vendors that handle data", c.procs.length], ["No phone or email", L.filter((p) => !p.mob && !p.em).length]]} />
      {res.rows[0].guess && <Warn>There is no Group column, so everyone was read as a customer. Add a Group column for vendors and staff.</Warn>}
      <div className="dp-mini">{L.slice(0, 8).map((p) => <Li key={p.id} b={p.n} r={<Tag c={p.cls === "doubt" ? "warn" : "ok"}>{p.cls === "doubt" ? "To confirm" : "Person"}</Tag>}>{p.k} · {p.why}</Li>)}{L.length > 8 && <p className="fx-hint">and {L.length - 8} more</p>}</div>
    </> : <div className="dp-how"><h3>How to get the file</h3><ol><li>In TallyPrime press Alt+E (Export) and choose Masters.</li><li>Type of master: All Masters. File format: XML.</li><li>Or use any list as CSV with headings: Name, Group, PAN, GSTIN, Mobile, Email, Address, Bank Account.</li></ol><button className="fx-lnk" onClick={() => saveText("flowiq_sample_parties.csv", SAMPLE_CSV, "text/csv")}><Ic n="download" s={14} />Download a sample CSV</button></div>}
  </Panel>;
}

/* ---- people */
function Confirm({ s, run, close }) {
  const [first] = useState(() => s.ppl.filter((p) => p.cls === "doubt" && !p.gone).map((p) => p.id)), L = first.map((id) => s.ppl.find((p) => p.id === id)).filter(Boolean), left = L.filter((p) => p.cls === "doubt").length;
  return <Panel title="Person or company?" sub="A proprietor counts as a person: the business and the owner are the same in law" onClose={close} foot={<Go onClick={close}>{left ? `Done for now, ${left} left` : "Done"}</Go>}>
    {L.map((p) => <div className="dp-li" key={p.id}><div><b>{p.n}</b><small>{p.k} · {p.why}</small></div>
      <div className="dp-two" role="group" aria-label={p.n}><button className="fx-chip" aria-pressed={p.cls === "person"} onClick={() => run({ t: "person", id: p.id, cls: "person" })}>Person</button><button className="fx-chip" aria-pressed={p.cls === "firm"} onClick={() => run({ t: "person", id: p.id, cls: "firm" })}>Company</button></div></div>)}
    {!L.length && <p className="fx-hint">Nothing to confirm.</p>}
    <p className="fx-hint">FlowIQ remembers your answer for the next scan.</p>
  </Panel>;
}
function Person({ id, s, o, run, open, close }) {
  const p = s.ppl.find((x) => x.id === id), [show, setShow] = useState(false), [mob, setMob] = useState(p?.mob || ""), [em, setEm] = useState(p?.em || ""), [edit, setEdit] = useState(false);
  if (!p) return null;
  const rq = s.dsr.filter((r) => r.pid === id), sent = s.msgs.filter((m) => m.to.some((t) => t.id === id)), yes = p.cls === "person";
  return <Panel title={p.n} sub={`${p.k} · ${p.kind}`} onClose={close} foot={<>
    <button className="fx-btn pri" onClick={() => open({ p: "newRequest", pid: id })}>Log a request</button>{yes && !s.own && p.notice === "Failed" && <button className="fx-btn" onClick={() => open({ p: "send", kind: "notice", who: "failed", ch: "email" })}>Send the notice again</button>}{!s.own && (p.notice !== "Not sent" || p.offers !== "Not asked") && <Reset label={p.n} on={() => run({ t: "undoItem", k: "person", id, name: p.n })} />}</>}>
    <Facts rows={[["Person or company", <Tag key="t" c={yes ? "ok" : p.cls === "doubt" ? "warn" : ""}>{{ person: "Person", firm: "Company", doubt: "To confirm" }[p.cls]}</Tag>], ["Why", p.why], ["Data held", heldOf(p)], yes && ["Privacy notice", <span key="n"><Tag>{p.notice}</Tag> {p.nAt}</span>], yes && ["Consent for updates", <span key="c"><Tag>{p.offers}</Tag> {p.oAt}</span>]]} />
    <div className="dp-row"><button className="fx-btn sm" onClick={() => run({ t: "person", id, cls: yes ? "firm" : "person" })}>{yes ? "This is a company" : "This is a person"}</button></div>
    <h3>Contact</h3>
    {!s.own ? <p className="fx-hint">Phone and email are hidden in the sample companies.</p> : edit ? <div className="dp-grid2">
      <Field l="Mobile (10 digits)"><input inputMode="numeric" value={mob} onChange={(e) => setMob(e.target.value.replace(/\D/g, "").slice(0, 10))} aria-invalid={!mobOk(mob)} /></Field><Field l="Email"><input type="email" value={em} onChange={(e) => setEm(e.target.value.trim())} aria-invalid={!mailOk(em)} /></Field>
      <div className="dp-row"><button className="fx-btn sm pri" disabled={!mobOk(mob) || !mailOk(em)} onClick={() => { run({ t: "contact", id, mob, em }); setEdit(false); }}>Save contact</button></div>
    </div> : <div className="dp-row"><span>{p.mob ? (show ? p.mob : mask(p.mob)) : "No mobile"} · {p.em ? (show ? p.em : mask(p.em)) : "No email"}</span>{(p.mob || p.em) && !show && <button className="fx-lnk" onClick={() => { setShow(true); run({ t: "look", id }); }}>Show</button>}<button className="fx-lnk" onClick={() => setEdit(true)}>Edit</button></div>}
    {yes && <><h3>Consent</h3><p className="fx-hint">Record a reply that reached you by phone, WhatsApp or in person.</p>
      <div className="dp-row">{[["Agreed", "Said yes"], ["Declined", "Said no"], ["Withdrawn", "STOP"]].map(([v, l]) => <button key={v} className="fx-chip" aria-pressed={p.offers === v} disabled={v === "Withdrawn" && !["Agreed", "Withdrawn"].includes(p.offers)} onClick={() => run({ t: "reply", id, v })}>{l}</button>)}</div></>}
    <h3>History</h3>
    {rq.map((r) => <Li key={r.id} b={`${r.type} request ${r.id}`} r={<button className="fx-lnk" onClick={() => open({ p: "request", id: r.id })}>Open</button>}>{r.st} · received {fmt(r.got)}</Li>)}
    {sent.map((m) => <Li key={m.id} b={KINDS[m.kind].l} r={<Tag>{m.to.find((t) => t.id === id).st}</Tag>}>{m.at} · by {m.by}</Li>)}
    {!rq.length && !sent.length && <p className="fx-hint">No messages or requests yet.</p>}
  </Panel>;
}

/* ---- write, check, approve and send a message */
function Send({ kind: k0 = "notice", who: w0 = "", ch: c0, s, o, run, open, close, user, demo, testMail, say }) {
  const [kind, setKind] = useState(k0), [who, setWho] = useState(w0), [ch, setCh] = useState(c0 || "whatsapp"), [lang, setLang] = useState("en"), [own, setOwn] = useState(null), [ok, setOk] = useState(false);
  const body = own ?? template(kind, lang, o, s), { to, out } = audience(s, kind, who, ch), K = KINDS[kind], rate = RATE[K.cat], cost = to.length * rate * 1.18, gap = /\[[^\]]{4,}\]/.test(fill(body, to[0] || { n: "Asha", k: "Customer" }, o, s));
  const set = (f) => (v) => { f(v); setOk(false); }, preview = fill(body, to[0] || { n: "Asha", k: o.soc ? "Member" : "Customer" }, o, s), roles = [...new Set(s.ppl.map((p) => p.k))];
  const noWa = !s.own && ch === "whatsapp" && !s.int.wa, mob = String(user.mobile || "").replace(/\D/g, "").slice(-10);
  function send() {
    if (ch === "print") { const w = window.open("", "_blank"); if (!w) return say("Allow pop-ups to print"); w.opener = null; const e = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]); w.document.write(`<title>${e(K.l)}</title><style>body{font:15px/1.6 sans-serif;margin:0}section{padding:48px;white-space:pre-wrap;page-break-after:always}</style>${to.map((p) => `<section>${e(fill(body, p, o, s))}</section>`).join("")}`); w.document.close(); w.print(); }
    const r = run({ t: "send", kind, who, ch, lang, body }); if (s.own && ch !== "print" && r?.s.msgs[0]?.own) open({ p: "batch", id: r.s.msgs[0].id }); else close();
  }
  return <Panel title={kind === "breach" ? "Tell the people affected" : "Send a message"} sub="Nothing goes out until you approve it" onClose={close} foot={<>
    <label className="dp-ok"><input type="checkbox" checked={ok} disabled={!to.length || noWa || gap} onChange={(e) => setOk(e.target.checked)} />I have checked the text and the list</label>
    <Go disabled={!ok || !to.length || noWa || gap} onClick={send}>{ch === "print" ? `Approve and print ${to.length}` : s.own ? `Approve for ${people(to.length)}` : `Approve and send to ${to.length}`}</Go></>}>
    {noWa && <Warn act={<button className="fx-btn sm pri" onClick={() => run({ t: "connect", k: "wa" })}>Connect sample WhatsApp</button>}><b>WhatsApp is not connected.</b> This sample company uses a simulated connection.</Warn>}
    <div className="dp-grid2">
      {kind !== "breach" && <Field l="Message"><select value={kind} onChange={(e) => { setKind(e.target.value); setOwn(null); setWho(""); setOk(false); }}>{["notice", "consent", "offer"].map((k) => <option key={k} value={k}>{KINDS[k].l}</option>)}</select></Field>}
      {kind !== "breach" && <Field l="Who gets it"><select value={who} onChange={(e) => set(setWho)(e.target.value)}><option value="">Everyone who should get it</option>{roles.length > 1 && roles.map((r) => <option key={r} value={r}>Only {r.toLowerCase()}s</option>)}{kind === "notice" && <option value="failed">Only those it could not reach</option>}{kind === "notice" && <option value="again">Everyone again (new version)</option>}</select></Field>}
      <Field l="Send by"><select value={ch} onChange={(e) => set(setCh)(e.target.value)}><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="print">Printed letter</option></select></Field>
      <Field l="Language"><select value={lang} onChange={(e) => { setLang(e.target.value); setOwn(null); setOk(false); }}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
    </div>
    <Field l="Text" hint="{name}, {company}, {held}, {email} and {web} are filled in for each person."><textarea rows={9} value={body} maxLength={2000} onChange={(e) => set(setOwn)(e.target.value)} /></Field>
    {gap && <Warn act={kind !== "offer" && <button className="fx-btn sm" onClick={() => open({ p: "contact" })}>Add contact</button>}>Fill in the parts in [brackets] before sending.</Warn>}
    <h3>As {to[0]?.n || "a person"} will see it</h3><div className="dp-wa">{preview}</div>
    <Facts rows={[["Goes to", people(to.length)], out.length > 0 && ["Left out", out.map(([r, n]) => `${n} ${r}`).join("; ")], ch === "whatsapp" && ["Estimated cost", s.own ? "Free: you send from your own WhatsApp" : `₹${cost.toFixed(2)} with GST, at Meta's ${K.cat.toLowerCase()} rate of ₹${rate}; provider fee extra`], ["Approved by", user.name], ["How it is sent", s.own ? (ch === "print" ? "You print and hand it over" : "FlowIQ opens each message ready to send; you press send") : ch === "print" ? "You print and hand it over" : "Simulated for this sample company"]]} />
    {!demo && <div className="dp-row">{user.email && <button className="fx-btn sm" onClick={() => testMail({ party: to[0]?.n || "the person", subject: K.subject, body: preview })}><Ic n="mail" s={14} />Email a test to me</button>}{mob.length === 10 && <a className="fx-btn sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/91${mob}?text=${encodeURIComponent(`[FlowIQ test]\n\n${preview}`)}`}><Ic n="chat" s={14} />Test on my WhatsApp</a>}</div>}
    {lang === "hi" && <p className="fx-hint">Ask a Hindi reader to check the text before you send it.</p>}
  </Panel>;
}
// The user's own list: each message opens ready in WhatsApp or mail, and the user confirms that it went.
function Batch({ id, s, o, run, close }) {
  const m = s.msgs.find((x) => x.id === id); if (!m) return null;
  const left = m.to.filter((t) => !["Sent", "Skipped"].includes(t.st)).length;
  return <Panel title={`${KINDS[m.kind].l}: ${left ? `${left} to send` : "all done"}`} sub="Open each message, press send, then mark it sent" onClose={close} foot={<Go onClick={close}>{left ? "Continue later" : "Done"}</Go>}>
    {m.to.map((t) => {
      const p = s.ppl.find((x) => x.id === t.id); if (!p) return null; const text = fill(m.body, p, o, s), end = ["Sent", "Skipped"].includes(t.st);
      const href = m.ch === "email" ? `mailto:${encodeURIComponent(p.em)}?subject=${encodeURIComponent(KINDS[m.kind].subject)}&body=${encodeURIComponent(text)}` : `https://wa.me/91${p.mob}?text=${encodeURIComponent(text)}`;
      return <div className="dp-li" key={t.id}><div><b>{p.n}</b><small>{mask(m.ch === "email" ? p.em : p.mob)}</small></div>{end ? <Tag c={t.st === "Sent" ? "ok" : ""}>{t.st}</Tag> : <div className="dp-two">
        <a className="fx-btn sm" href={href} target={m.ch === "email" ? undefined : "_blank"} rel="noopener noreferrer" onClick={() => run({ t: "mark", id, pid: t.id, st: "Opened" })}>{m.ch === "email" ? "Open mail" : "Open WhatsApp"}</a>
        <button className={`fx-btn sm ${t.st === "Opened" ? "pri" : ""}`} onClick={() => run({ t: "mark", id, pid: t.id, st: "Sent" })}>Mark sent</button><button className="fx-lnk" onClick={() => run({ t: "mark", id, pid: t.id, st: "Skipped" })}>Skip</button></div>}</div>;
    })}
  </Panel>;
}
function Campaign({ s, o, run, close }) {
  const L = reach(s).filter((p) => p.offers === "Agreed"), rest = reach(s).length - L.length;
  return <Panel title="Campaign list" sub="Only people who said yes" onClose={close} foot={<Go disabled={!L.length} onClick={() => { saveText(`${safe(plainName(o))}_campaign_list.csv`, toCSV({ head: ["Name", "Mobile", "Email", "Agreed on"], rows: L.map((p) => [p.n, p.mob || "", p.em || "", p.oAt || ""]) }), "text/csv"); run({ t: "campaign" }); close(); }}><Ic n="download" s={15} />Download {people(L.length)}</Go>}>
    <Facts rows={[["On the list", people(L.length)], ["Left out", `${people(rest)} who said no, stopped or have not replied`]]} />
    {!L.length && <Warn>Nobody has agreed yet. Ask for consent first.</Warn>}
    <p className="fx-hint">Get a new list before every campaign, because people can stop at any time.</p>
  </Panel>;
}

/* ---- requests */
function NewRequest({ pid, s, run, open, close }) {
  const P = s.ppl.find((p) => p.id === pid), [who, setWho] = useState(P?.n || ""), [type, setType] = useState("Access"), [ch, setCh] = useState("WhatsApp"), [note, setNote] = useState(""), [got, setGot] = useState(iso(new Date()));
  const hit = s.ppl.find((p) => p.n.toLowerCase() === who.trim().toLowerCase()), ok = who.trim() && got && got <= iso(new Date()) && got >= "2025-01-01";
  return <Panel title="Log a request" sub="Write down a request that reached you. The 90-day clock starts on the day it came in." onClose={close} foot={<Go disabled={!ok} onClick={() => { const r = run({ t: "rqNew", who: hit?.n || who.trim(), pid: hit?.id, type, ch, note: note.trim(), got }); open({ p: "request", id: r.s.dsr[0].id }); }}>Save and continue</Go>}>
    <Field l="Who asked" hint={who.trim() ? (hit ? `Found in the books: ${hit.k.toLowerCase()}` : "Not found in the books. You can still log it.") : "Start typing a name"}><input list="dp-names" value={who} maxLength={120} onChange={(e) => setWho(e.target.value)} /><datalist id="dp-names">{s.ppl.map((p) => <option key={p.id} value={p.n} />)}</datalist></Field>
    <div className="dp-grid2"><Field l="What they want"><select value={type} onChange={(e) => setType(e.target.value)}>{RTYPES.map((x) => <option key={x}>{x}</option>)}</select></Field><Field l="How it came"><select value={ch} onChange={(e) => setCh(e.target.value)}>{["WhatsApp", "Email", "Phone", "In person", "Letter", "Website form"].map((x) => <option key={x}>{x}</option>)}</select></Field><Field l="Received on"><input type="date" value={got} max={iso(new Date())} onChange={(e) => setGot(e.target.value)} /></Field></div>
    <Field l="In their words"><textarea rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
  </Panel>;
}
function Request({ id, s, o, run, open, close, say, user }) {
  const r = s.dsr.find((x) => x.id === id), p = s.ppl.find((x) => x.id === r?.pid);
  const [how, setHow] = useState(""), [outcome, setOutcome] = useState(r?.outcome === "Refused" ? "Refused" : "Done"), [reason, setReason] = useState(r?.reason || REFUSE[1]), [items, setItems] = useState(r?.items || eraseItems(p, o)), [fix, setFix] = useState(r?.fix || ""), [edit, setEdit] = useState(null);
  if (!r) return null;
  const d = dueIn(r), stage = ["Open", "Identity checked", "Response ready", "Closed"].indexOf(r.st), needFix = ["Correction", "Grievance", "Nomination"].includes(r.type) && outcome !== "Refused";
  const draft = () => { const res = r.type === "Erasure" && outcome !== "Refused" ? (items.every((x) => x.d === "Remove") ? "Done" : items.some((x) => x.d === "Remove") ? "Done in part" : "Refused") : outcome, x = { ...r, outcome: res, reason: res === "Refused" ? (outcome === "Refused" ? reason : REFUSE[1]) : "", items: r.type === "Erasure" ? items : undefined, fix: fix.trim() }; setEdit(null); run({ t: "rqDraft", id, outcome: res, reason: x.reason, items: x.items, fix: x.fix, reply: replyText(x, o, s) }); };
  const foot = stage === 0 ? <><Go disabled={!how.trim()} onClick={() => run({ t: "rqVerify", id, how: "self", note: how.trim() })}>Identity confirmed</Go>{!s.own && <button className="fx-btn" onClick={() => run({ t: "rqVerify", id, how: "code" })}>Send code on WhatsApp</button>}<button className="fx-btn" onClick={() => run({ t: "rqRefuseId", id })}>Could not confirm</button></>
    : stage === 1 ? <Go disabled={needFix && !fix.trim()} onClick={draft}>Write the reply</Go>
    : stage === 2 ? <><Go disabled={/\[[^\]]{4,}\]/.test(edit ?? r.reply)} onClick={() => { run({ t: "rqClose", id, reply: edit ?? r.reply }); }}>{s.own ? "I have sent it. Close" : "Approve and send"}</Go><button className="fx-btn" onClick={() => copy(edit ?? r.reply, say)}>Copy text</button><button className="fx-btn" onClick={() => run({ t: "rqBack", id })}>Change decision</button></> : <button className="fx-btn" onClick={() => copy(r.reply, say)}>Copy the reply</button>;
  return <Panel title={`${r.type} request`} sub={`${r.who} · ${r.id} · by ${r.ch}`} onClose={close} foot={<>{foot}{!s.own && stage > 0 && /^DR-1/.test(id) && <Reset label={id} on={() => { run({ t: "undoItem", k: "request", id }); close(); }} />}</>}>
    <ol className="dp-steps">{["Confirm identity", "Decide", "Approve reply", "Closed"].map((x, i) => <li key={x} className={i < stage || stage === 3 ? "on" : i === stage ? "cur" : ""}>{x}</li>)}</ol>
    <Facts rows={[r.note && ["They said", `“${r.note}”`], ["Received", fmt(r.got)], ["Reply by", stage === 3 ? `Closed ${r.closed} by ${r.by}` : <span key="d">{fmt(dueOn(r))} <Tag c={d < 0 ? "bad" : d < 30 ? "warn" : "ok"}>{d < 0 ? `${plural(-d, "day")} late` : `${plural(d, "day")} left`}</Tag></span>], r.how && ["Identity", r.how], r.outcome && ["Result", `${r.outcome}${r.reason ? `: ${r.reason}` : ""}`]]} />
    {stage === 0 && <><h3>Are they who they say they are?</h3><p className="fx-hint">Sending data to the wrong person is itself a breach. Check against details you already hold. Do not ask for new documents unless you must.</p><Field l="How you confirmed it"><input value={how} maxLength={200} onChange={(e) => setHow(e.target.value)} placeholder="For example: called the number in Tally" /></Field></>}
    {stage === 1 && <>
      <h3>What we hold</h3>{p ? <div className="dp-mini"><Li b="Details">{heldOf(p)}</Li><Li b="Where">Tally, WhatsApp and mail</Li><Li b="Vendors who may have it">{s.env.slice(0, 4).map((v) => v.n).join(", ") || "None listed"}</Li></div> : <p className="fx-hint">This name is not in the books. Search by phone or GSTIN in Tally before you reply.</p>}
      <Field l="Decision"><select value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="Done">{{ Access: "Send the details", Correction: "Correct it", Erasure: "Remove what we can", "Withdraw consent": "Stop the messages", Grievance: "Accept and fix", Nomination: "Record the nominee" }[r.type]}</option><option value="Refused">Refuse, with a reason</option></select></Field>
      {outcome === "Refused" && <Field l="Reason"><select value={reason} onChange={(e) => setReason(e.target.value)}>{REFUSE.map((x) => <option key={x}>{x}</option>)}</select></Field>}
      {needFix && <Field l={{ Correction: "What was wrong and what is right", Grievance: "What you found", Nomination: "Name of the nominee" }[r.type]}><input value={fix} maxLength={200} onChange={(e) => setFix(e.target.value)} /></Field>}
      {r.type === "Erasure" && outcome !== "Refused" && <><h3>Keep or remove</h3>{items.map((x, i) => <div className="dp-li" key={x.l}><div><b>{x.l}</b><small>{x.why}</small></div><div className="dp-two" role="group" aria-label={x.l}>{["Keep", "Remove"].map((v) => <button key={v} className="fx-chip" aria-pressed={x.d === v} onClick={() => setItems(items.map((y, j) => (j === i ? { ...y, d: v } : y)))}>{v}</button>)}</div></div>)}<p className="fx-hint">Ask your CA before removing anything that appears on an invoice or return.</p></>}
    </>}
    {stage === 2 && <Field l={`Reply, to be approved by ${user.name}`}><textarea rows={14} value={edit ?? r.reply} onChange={(e) => setEdit(e.target.value)} /></Field>}
    {stage === 3 && <><h3>Reply sent</h3><Letter text={r.reply} /></>}
  </Panel>;
}
function Channels({ s, o, run, close, say }) {
  const [note, setNote] = useState(""), wa = s.info.wa.replace(/\D/g, "").slice(-10), link = wa.length === 10 ? `https://wa.me/91${wa}?text=PRIVACY` : "";
  const text = `Your data, your rights\n\nYou can ask ${plainName(o)} to show, correct or erase your personal data, stop messages or raise a complaint.\n\n• Email: ${s.info.email || "[privacy email]"}${link ? `\n• WhatsApp: send the word PRIVACY to ${s.info.wa}, or open ${link}` : ""}\n• In person or by letter at our office\n\nPlease write from the phone or email we already have for you. We reply within 90 days.`;
  return <Panel title="Tell people how to ask" sub="Put this on your website, invoices and notice board" onClose={close} foot={<><Go disabled={!note.trim() || text.includes("[privacy")} onClick={() => { run({ t: "task", id: "PRV-10-1", note: note.trim() }); close(); }}>Published. File proof</Go><button className="fx-btn" onClick={() => copy(text, say)}>Copy text</button></>}>
    <Letter text={text} />{!link && <p className="fx-hint">Add a WhatsApp number in Settings to get a one-tap link.</p>}
    <Field l="Where you published it"><input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="For example: website footer and invoice format" /></Field>
  </Panel>;
}

/* ---- vendors */
function Vendor({ id, s, o, run, close, say, go }) {
  const v = s.env.find((x) => x.id === id), [txt, setTxt] = useState(null), [file, setFile] = useState(null); if (!v) return null;
  const text = txt ?? v.text ?? agreement(v, o, s), R = risk(v), sent = ["Sent", "Viewed"].includes(v.st), noZs = !s.own && !s.int.zs, gap = v.st === "Draft" && /\[(Registered address|CIN|Where data|Legal name)/.test(text);
  const foot = v.st === "Draft" ? <><Go disabled={noZs || gap || R === "Not checked"} onClick={() => run({ t: "vSend", id, text })}>{s.own ? "I have sent it" : "Send on Zoho Sign"}</Go><button className="fx-btn" onClick={() => saveText(`${safe(v.n)}_data_agreement.txt`, text)}><Ic n="download" s={15} />Download</button><button className="fx-btn" onClick={() => { run({ t: "vDrop", id }); close(); }}>Not a data vendor</button></>
    : sent ? <>{(s.own || file) && <Go disabled={!file} onClick={() => run({ t: "vSigned", id, file })}>Signed copy received</Go>}<button className={`fx-btn ${s.own ? "" : "pri"}`} onClick={() => run({ t: "vRemind", id })}>{s.own ? "Note a reminder" : "Send reminder"}</button></> : <button className="fx-btn" onClick={() => copy(text, say)}>Copy the agreement</button>, undo = !s.own && v.st !== "Draft" && <Reset label={v.n} on={() => run({ t: "undoItem", k: "vendor", id, name: v.n })} />;
  return <Panel title={v.n} sub={`${v.p} · ${v.g}`} onClose={close} foot={<>{foot}{undo}</>}>
    {noZs && v.st === "Draft" && <Warn act={<button className="fx-btn sm pri" onClick={() => run({ t: "connect", k: "zs" })}>Connect sample Zoho Sign</button>}><b>Zoho Sign is not connected.</b> This sample company uses a simulated connection.</Warn>}
    {gap && <Warn act={<button className="fx-btn sm" onClick={() => go("company")}>Company details</button>}>The agreement has company details in [brackets]. Fill them in first.</Warn>}
    <Facts rows={[["Risk", <Tag key="r">{R}</Tag>], ["Agreement", <Tag key="s">{v.st}</Tag>], v.rem && ["Reminders", v.rem], v.signed && ["Signed", fmt(v.signed)], v.renew && ["Renew by", fmt(v.renew)]]} />
    <h3>Five questions</h3>
    {VQ.map(([k, l]) => <div className="dp-li" key={k}><div><b>{l}</b></div><div className="dp-two" role="group" aria-label={l}>{[[true, "Yes"], [false, "No / not sure"]].map(([y, t]) => <button key={t} className="fx-chip" aria-pressed={v.q[k] === y} onClick={() => run({ t: "vAsk", id, k, v: y })}>{t}</button>)}</div></div>)}
    {R === "Not checked" && <p className="fx-hint">Answer all five, then send the agreement.</p>}
    {sent && <FilePick file={file} set={setFile} label="Attach the signed copy" />}
    <Field l="Agreement"><textarea rows={12} value={text} readOnly={v.st !== "Draft"} onChange={(e) => setTxt(e.target.value)} /></Field>
  </Panel>;
}
function NewVendor({ run, open, close }) {
  const [n, setN] = useState(""), [p, setP] = useState(""), [g, setG] = useState("");
  return <Panel title="Add a vendor" sub="Anyone outside who handles personal data for you" onClose={close} foot={<Go disabled={!n.trim() || !p.trim() || !g.trim()} onClick={() => { const r = run({ t: "vNew", n: n.trim(), p: p.trim(), g: g.trim() }); open({ p: "vendor", id: r.s.env.at(-1).id }); }}>Add vendor</Go>}>
    <Field l="Vendor name"><input value={n} maxLength={100} onChange={(e) => setN(e.target.value)} /></Field><Field l="What they do for you"><input value={p} maxLength={100} onChange={(e) => setP(e.target.value)} placeholder="Payroll, courier, software…" /></Field><Field l="Personal data they see"><input value={g} maxLength={160} onChange={(e) => setG(e.target.value)} placeholder="Employee names and bank details" /></Field>
  </Panel>;
}

/* ---- notices, retention, contact, connections */
function Doc({ tab, s, o, run, open, close, user }) {
  const d = s.docs[tab], base = d?.text || docText(tab, o, s), [t, setT] = useState(base), [file, setFile] = useState(null), title = DOCS.find(([k]) => k === tab)[1], dirty = t !== base, gap = /\[(privacy email|website link|list your vendors)\]/.test(t), pol = tab === "policy", ok = d?.st === "Approved" && !dirty, noZs = pol && !s.own && !s.int.zs;
  const approve = () => { if (dirty) run({ t: "docSave", tab, text: t }); run({ t: "docApprove", tab, file }); if (!pol || s.own) close(); };
  return <Panel title={title} sub={d ? `Version ${d.v} · ${d.st.toLowerCase()}${d.at ? ` · ${d.at}` : ""}` : "First draft by FlowIQ. Have it reviewed by a lawyer."} onClose={close} foot={<>
    <Go disabled={gap || ok || d?.st === "Sent" || noZs || (pol && s.own && !file)} onClick={approve}>{ok ? "Approved" : d?.st === "Sent" ? "Waiting for signatures" : pol ? (s.own ? "File the signed policy" : "Send to directors on Zoho Sign") : `Approve as ${user.name}`}</Go>
    <button className="fx-btn" disabled={!dirty} onClick={() => run({ t: "docSave", tab, text: t })}>Save version</button><button className="fx-btn" onClick={() => saveText(`${safe(title)}_${safe(plainName(o))}.txt`, t)}><Ic n="download" s={15} />Download</button></>}>
    {noZs && <Warn act={<button className="fx-btn sm pri" onClick={() => run({ t: "connect", k: "zs" })}>Connect sample Zoho Sign</button>}><b>Zoho Sign is not connected.</b> This sample company uses a simulated connection.</Warn>}
    {gap && <Warn act={<button className="fx-btn sm" onClick={() => open({ p: "contact" })}>Add contact</button>}>Fill in the parts in [brackets] first.</Warn>}
    <Field l="Text"><textarea rows={22} value={t} onChange={(e) => setT(e.target.value)} /></Field>
    {pol && s.own && <FilePick file={file} set={setFile} label="Attach the signed policy" />}
    {d?.log?.length > 0 && <><h3>History</h3>{d.log.map((x, i) => <Li key={i} b={`Version ${x.v}: ${x.what.toLowerCase()}`}>{x.at} · {x.by}</Li>)}</>}
  </Panel>;
}
function Retain({ s, o, run, close }) {
  const [rows, setRows] = useState(keepRows(o, s));
  return <Panel title="How long to keep data" sub="Keep it while the purpose or the law needs it, then remove it" onClose={close} foot={<Go disabled={rows.some((r) => !r.keep.trim())} onClick={() => { run({ t: "retain", rows }); close(); }}>Approve periods</Go>}>
    {rows.map((r, i) => <Field key={r.l} l={r.l} hint={r.why}><input value={r.keep} maxLength={80} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, keep: e.target.value } : x)))} /></Field>)}
    <p className="fx-hint">These are starting points. Confirm them with your CA and lawyer.</p>
  </Panel>;
}
function Contact({ s, run, close }) {
  const [v, setV] = useState({ name: s.info.name, email: s.info.email, wa: s.info.wa, web: s.info.web }), f = (k) => ({ value: v[k], onChange: (e) => setV({ ...v, [k]: e.target.value }) }), wa = v.wa.replace(/\D/g, ""), ok = v.name.trim() && v.email.trim() && mailOk(v.email.trim()) && (!wa || /^(91)?[6-9]\d{9}$/.test(wa));
  return <Panel title="Privacy contact" sub="The person people write to. Used in every notice, reply and report." onClose={close} foot={<Go disabled={!ok} onClick={() => { run({ t: "info", v }); close(); }}>Save contact</Go>}>
    <Field l="Name or role"><input {...f("name")} maxLength={80} /></Field><Field l="Email"><input type="email" {...f("email")} maxLength={120} /></Field><Field l="WhatsApp number (optional)"><input inputMode="tel" {...f("wa")} maxLength={16} /></Field><Field l="Link to your privacy notice (optional)"><input {...f("web")} maxLength={160} placeholder="yourcompany.in/privacy" /></Field>
  </Panel>;
}
function Connect({ k, s, run, close }) {
  const wa = k === "wa", on = s.int[k];
  return <Panel title={wa ? "WhatsApp" : "Zoho Sign"} sub="A simulated connection for the sample companies" onClose={close} foot={<button className={`fx-btn ${on ? "" : "pri"}`} onClick={() => { run({ t: "connect", k, off: on }); close(); }}>{on ? "Switch off" : `Connect sample ${wa ? "WhatsApp" : "Zoho Sign"}`}</button>}>
    <p>{wa ? "With it on, notices, consent questions, identity codes and breach alerts go out and replies come back. All of it is simulated, so no real person gets a message." : "With it on, vendor agreements and the policy go for signature and come back signed. All of it is simulated."}</p>
    <p className="fx-hint">To send real messages today, scan your own Tally file. FlowIQ then opens each message in your WhatsApp or mail.</p>
  </Panel>;
}

/* ---- proof, tests, tasks */
function Proof({ title, sub, rows, act, s, run, close, workKey }) {
  const [note, setNote] = useState(""), [file, setFile] = useState(null);
  return <Panel title={title} sub={sub} onClose={close} foot={<Go disabled={!note.trim() && !file} onClick={() => { run({ ...act, note: note.trim(), file }); close(); }}>Mark done and file proof</Go>}>
    {rows && <Facts rows={rows} />}
    <Field l="What was done"><textarea rows={3} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Who did what, and where it can be seen" /></Field>
    <FilePick file={file} set={setFile} />
  </Panel>;
}
const Task = (x) => { const t = tasks(x.s).find((y) => y.id === x.id), c = LIB.find((y) => y.id === t?.c); return t ? <Proof {...x} title={t.t} sub={`${t.c} · ${c.area}`} rows={[["Why it matters", c.risk], ["What good looks like", c.ctl], ["Proof to keep", c.ev], ["Law", c.ref]]} act={{ t: "task", id: x.id }} /> : null; };
const Risk = (x) => { const r = x.s.risks.find((y) => y.id === x.id); return r ? <Proof {...x} title={r.f} sub={`Found in the books: ${r.t.toLowerCase()}`} rows={[["What FlowIQ saw", r.w]]} act={{ t: "risk", id: x.id }} /> : null; };
const Extra = (x) => { const t = x.s.extra.find((y) => y.id === x.id); return t ? <Proof {...x} title={t.t} sub={t.sub} act={{ t: "extra", id: x.id }} /> : null; };
function NewTask({ run, close }) {
  const [t, setT] = useState(""), [due, setDue] = useState(iso(addDays(new Date(), 7))), [own, setOwn] = useState(OWNERS[0]);
  return <Panel title="Add a task" onClose={close} foot={<Go disabled={!t.trim() || !due} onClick={() => { run({ t: "extraNew", title: t.trim(), due, own }); close(); }}>Add task</Go>}><Field l="What needs doing"><input value={t} maxLength={160} onChange={(e) => setT(e.target.value)} /></Field><div className="dp-grid2"><Field l="Owner"><OwnerPick v={own} set={setOwn} /></Field><Field l="Due"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field></div></Panel>;
}
const OwnerPick = ({ v, set }) => <><input list="dp-own" value={v} maxLength={60} onChange={(e) => set(e.target.value)} /><datalist id="dp-own">{OWNERS.map((x) => <option key={x} value={x} />)}</datalist></>;
function Plan({ item, run, close }) {
  const [own, setOwn] = useState(item.own), [due, setDue] = useState(item.due);
  return <Panel title="Owner and due date" sub={item.title} onClose={close} foot={<Go disabled={!own.trim() || !due} onClick={() => { run({ t: "work", key: item.key, own: own.trim(), due }); close(); }}>Save</Go>}><Field l="Owner"><OwnerPick v={own} set={setOwn} /></Field><Field l="Due" hint={item.page === "requests" ? "The law's 90-day limit does not move when you change this date." : undefined}><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field></Panel>;
}
function Control({ id, s, run, open, close }) {
  const c = LIB.find((x) => x.id === id), st = ctlStatus(s, c), T = tasks(s).filter((t) => t.c === id), r = s.run[id], ev = s.ev.filter((e) => e.ctl === id).slice(0, 12), [file, setFile] = useState(null);
  return <Panel title={`${c.id} · ${c.area}`} sub={c.ctl} onClose={close} foot={<><Go disabled={!["Ready to test", "Failed test", "Tested"].includes(st) || id === "PRV-08"} onClick={() => open({ p: "test", id })}>{r ? "Test again" : "Run test"}</Go>{file && <button className="fx-btn" onClick={() => { run({ t: "file", ctl: id, file }); setFile(null); }}>File this proof</button>}{!s.own && r && <Reset label={`the test of ${id}`} on={() => run({ t: "undoItem", k: "test", id, name: `test of ${id}` })} />}</>}>
    <Facts rows={[["Status", <Tag key="s">{st}</Tag>], ["Risk", c.risk], ["Owner", c.own], ["How often", c.freq], ["Law", c.ref], r && ["Last test", `${r.res === "Pass" ? "Passed" : "Failed"} ${r.at} · ${r.n} checked, ${plural(r.exc, "exception")}`]]} />
    <h3>Tasks</h3>{T.map((t) => { const p = s.done[t.id], done = isDone(s, t.id); return <Li key={t.id} b={t.t} r={done ? (p ? <button className="fx-lnk" onClick={() => run({ t: "undo", id: t.id })}>Open again</button> : <Tag c="ok">Done</Tag>) : <Tag c="warn">To do</Tag>}>{p ? `${p.proof} · ${p.at}` : t.own}</Li>; })}
    <h3>Proof</h3><FilePick file={file} set={setFile} label="Add a file" />{ev.map((e, i) => <Li key={i} b={e.item}>{e.at} · {e.src}</Li>)}{!ev.length && <p className="fx-hint">No proof yet.</p>}
  </Panel>;
}
function Test({ id, s, run, close }) {
  const c = LIB.find((x) => x.id === id), [n, setN] = useState("5"), [e, setE] = useState("0"), [note, setNote] = useState(""), [file, setFile] = useState(null), N = Number(n), X = Number(e), ok = Number.isInteger(N) && N > 0 && Number.isInteger(X) && X >= 0 && X <= N && note.trim();
  return <Panel title={`Test ${c.id}: ${c.area.toLowerCase()}`} sub="Does it work in practice, not only on paper?" onClose={close} foot={<Go disabled={!ok} onClick={() => { run({ t: "test", id, n: N, exc: X, note: note.trim(), file }); close(); }}>{X > 0 ? "Record failed test" : "Record passed test"}</Go>}>
    <ol className="dp-ol"><li><b>Pick a sample</b> from: {c.ev.toLowerCase()}.</li><li><b>Check each one</b> against this: {c.ctl}.</li><li><b>Count the exceptions.</b> One or more means the test fails and FlowIQ opens a fix task.</li></ol>
    <div className="dp-grid2"><Field l="Sample size"><input inputMode="numeric" value={n} onChange={(x) => setN(x.target.value.replace(/\D/g, "").slice(0, 5))} /></Field><Field l="Exceptions found" hint={X > N ? "More than the sample size" : undefined}><input inputMode="numeric" value={e} onChange={(x) => setE(x.target.value.replace(/\D/g, "").slice(0, 5))} /></Field></div>
    <Field l="What you checked and found"><textarea rows={3} maxLength={500} value={note} onChange={(x) => setNote(x.target.value)} /></Field><FilePick file={file} set={setFile} label="Attach the sample" />
  </Panel>;
}

/* ---- breach */
const local = (d) => `${iso(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
function Incident({ mode: m0 = "drill", s, o, run, go, close }) {
  const [mode, setMode] = useState(m0), dr = mode === "drill", L = reach(s).concat(s.ppl.filter((p) => p.cls === "doubt" && !p.gone)), roles = [...new Set(L.map((p) => p.k))];
  const [what, setWhat] = useState(m0 === "drill" ? o.breach : ""), [data, setData] = useState("Name and contact details"), [impact, setImpact] = useState("Unwanted calls and fraud attempts"), [at, setAt] = useState(local(new Date())), [cyber, setCyber] = useState(false), [g, setG] = useState(roles);
  const aud = L.filter((p) => g.includes(p.k)), t = new Date(at).getTime(), ok = what.trim() && data.trim() && aud.length && (dr || (t <= Date.now() + 6e4 && t > Date.now() - 366 * 864e5));
  return <Panel title={dr ? "Start a breach drill" : "Report an incident"} sub={dr ? "Practice only. No real notice is needed." : "The clocks run from when you became aware"} onClose={close} foot={<Go disabled={!ok} onClick={() => { run({ t: "incident", mode, start: dr ? Date.now() : t, what: what.trim().replace(/\.$/, ""), data: data.trim(), impact: impact.trim(), cyber, aud: aud.map((p) => p.id), who: dr && !s.own ? `${o.affected} in this scenario` : people(aud.length) }); close(); go("breach"); }}>{dr ? "Start the drill" : "Open the incident"}</Go>}>
    <div className="dp-row" role="group" aria-label="Type"><button className="fx-chip" aria-pressed={!dr} onClick={() => { setMode("real"); if (what === o.breach) setWhat(""); }}>Real incident</button><button className="fx-chip" aria-pressed={dr} onClick={() => { setMode("drill"); if (!what) setWhat(o.breach); }}>Practice drill</button></div>
    {s.breach && !s.breach.closed && <Warn>One is already open. Starting a new one moves it to past incidents, unfinished.</Warn>}
    <Field l="What happened"><textarea rows={2} maxLength={300} value={what} onChange={(e) => setWhat(e.target.value)} /></Field><Field l="What data"><input maxLength={160} value={data} onChange={(e) => setData(e.target.value)} /></Field><Field l="Likely harm"><input maxLength={160} value={impact} onChange={(e) => setImpact(e.target.value)} /></Field>
    {!dr && <Field l="When you became aware"><input type="datetime-local" value={at} max={local(new Date())} onChange={(e) => setAt(e.target.value)} /></Field>}
    <Field l="Who may be affected"><span className="dp-row">{roles.map((r) => <button type="button" key={r} className="fx-chip" aria-pressed={g.includes(r)} onClick={() => setG(g.includes(r) ? g.filter((x) => x !== r) : [...g, r])}>{r}s · {L.filter((p) => p.k === r).length}</button>)}</span></Field>
    <label className="dp-ok"><input type="checkbox" checked={cyber} onChange={(e) => setCyber(e.target.checked)} />It is a cyber incident (hacking, malware, stolen login). CERT-In may need a report within 6 hours.</label>
  </Panel>;
}
function Step({ k, s, o, run, close, say }) {
  const st = steps(s).find(([x]) => x === k), [note, setNote] = useState(""), T = STEP_TEXT[k], [t, setT] = useState(T ? boardText(T, o, s) : ""); if (!st) return null;
  return <Panel title={st[1]} sub={T ? "FlowIQ writes the text. You file it and record the reference." : `Usually done by: ${st[2]}`} onClose={close} foot={<><Go disabled={!note.trim()} onClick={() => { run({ t: "step", k, note: note.trim() }); close(); }}>{T ? "Filed" : "Record step"}</Go>{T && <button className="fx-btn" onClick={() => copy(t, say)}>Copy text</button>}{T && <button className="fx-btn" onClick={() => saveText(`${k}_report.txt`, t)}><Ic n="download" s={15} />Download</button>}</>}>
    {T && <Field l="Report text"><textarea rows={18} value={t} onChange={(e) => setT(e.target.value)} /></Field>}
    {k === "board1" || k === "board2" ? <p className="fx-hint">File it on the Data Protection Board&apos;s website, dpbi.gov.in. Check there how breach reports are accepted.</p> : null}
    <Field l={T ? "Reference number or how it was filed" : "What was done"}><input value={note} maxLength={240} onChange={(e) => setNote(e.target.value)} placeholder={{ contain: "Login disabled, passwords reset, logs saved", assess: "Export log shows 46 records with phone and address", lessons: "Two-step login switched on" }[k] || (s.breach?.mode === "drill" ? "Practice: draft checked" : "")} /></Field>
  </Panel>;
}

export const PANELS = { finding: FindingPanel, import: Import, confirm: Confirm, person: Person, send: Send, batch: Batch, campaign: Campaign, newRequest: NewRequest, request: Request, channels: Channels, vendor: Vendor, newVendor: NewVendor, doc: Doc, retain: Retain, contact: Contact, connect: Connect, task: Task, risk: Risk, extra: Extra, newTask: NewTask, plan: Plan, control: Control, test: Test, incident: Incident, step: Step };
