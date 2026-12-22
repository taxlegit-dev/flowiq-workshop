"use client";
// Website DPDP Readiness Assessment: address in, checklist out. The server reads the site, asks the AI, and keeps the record and the PDF (app/api/dpdp-site).
// This browser keeps the last few results, so a reload does not use up another assessment.
import { useEffect, useMemo, useRef, useState } from "react";
import { Ic } from "../fx/ui";
import { Bar, Field, Tabs, Tag, Warn } from "./kit";
import { AREAS, REQ, STATUS, answer, cleanUrl, firstFixes, fixOf, ranked, shareText } from "@/lib/dpdp/site/requirements";
import "./dpdp.css";
import "./site.css";

const KEEP = 5, TONE = { met: "ok", partial: "warn", missing: "bad", confirm: "info", na: "" };
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const parse = (x) => { try { const r = JSON.parse(x.text); return Array.isArray(r.items) && r.sum ? r : null; } catch { return null; } };
const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const api = (body) => fetch("/api/dpdp-site", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const failed = async (r) => new Error((await r.json().catch(() => ({}))).error || "Something went wrong. Please try again.");

export default function Site({ user, demo, onBack, onSwitch, onSignOut }) {
  const K = `flowiq:dpdpsite:${user.id}`;
  const [list, setList] = useState(() => { const l = read(K, []); return (Array.isArray(l) ? l : []).filter(parse); });
  const [at, setAt] = useState(() => (list[0] ? parse(list[0]).id : null)), [menu, setMenu] = useState(false), [toast, setToast] = useState("");
  const [url, setUrl] = useState(""), [agreed, setAgreed] = useState(() => read(`${K}:ok`, false) === true), [tick, setTick] = useState(false), [busy, setBusy] = useState(null), [err, setErr] = useState("");
  const t = useRef(null), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; clearTimeout(t.current); }; }, []);
  const say = (m) => { setToast(m); clearTimeout(t.current); t.current = setTimeout(() => setToast(""), 4200); };
  const cur = list.find((x) => parse(x).id === at);
  const put = (x) => { const id = parse(x).id, old = read(K, []), next = [x, ...(Array.isArray(old) ? old : []).filter((y) => parse(y) && parse(y).id !== id)].slice(0, KEEP); store(K, next); if (live.current) setList(next); };
  const open = (id) => { setAt(id); setErr(""); setMenu(false); window.scrollTo({ top: 0 }); };

  async function check(e) {
    e.preventDefault(); setErr("");
    let clean; try { clean = cleanUrl(url); } catch (x) { return setErr(x.message); }
    if (!agreed && !tick) return setErr("Please tick the consent box to continue.");
    setBusy({ step: "read", pages: 0 });
    try {
      const r = await api({ token: user.token, do: "check", url: clean, consent: agreed || tick });
      if (!r.ok) throw await failed(r);
      setAgreed(true); store(`${K}:ok`, true);
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "", done = null;
      for (;;) {
        const { value, done: end } = await rd.read(); buf += dec.decode(value || new Uint8Array(), { stream: !end });
        const lines = buf.split("\n"); buf = lines.pop();
        for (const l of lines) { const m = l.trim() ? JSON.parse(l) : {}; if (m.error) throw new Error(m.error); if (m.done) done = m.done; else if (m.step && live.current) setBusy(m); }
        if (end) break;
      }
      if (!done) throw new Error("The connection was lost before the result arrived. Please try again.");
      put(done); if (!live.current) return;
      setUrl(""); open(parse(done).id);
    } catch (x) {
      if (live.current) { if (/consent box/.test(x.message)) { setAgreed(false); store(`${K}:ok`, false); } setErr(x instanceof TypeError ? "The connection was lost. Please try again." : x.message); }
    } finally { if (live.current) setBusy(null); }
  }

  const initials = (user.name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={`fx dp ${menu ? "nav-open" : ""}`}>
      {menu && <div className="ws-scrim" onClick={() => setMenu(false)} />}
      <aside className="fx-rail" aria-label="Navigation">
        <div className="fx-mark"><div><b>FlowIQ</b><small>Privacy · DPDP</small></div></div>
        <button className="ws-switch" onClick={onSwitch}><Ic n="layers" s={15} />Switch product</button>
        <nav className="fx-nav">
          <button className="fx-tab" onClick={onBack}><Ic n="undo" />DPDP options</button>
          <button className="fx-tab" aria-current={!cur ? "page" : undefined} onClick={() => open(null)}><Ic n="search" />Check a website</button>
          {list.length > 0 && <div className="fx-grpl">Your assessments</div>}
          {list.map((x) => { const r = parse(x); return <button key={r.id} className="fx-tab" aria-current={at === r.id ? "page" : undefined} onClick={() => open(r.id)} title={`${r.host}, ${day(r.at)}`}><Ic n="report" /><span className="dpw-cut">{r.host}</span><em className="num">{r.sum.score}%</em></button>; })}
        </nav>
        <div className="fx-foot"><div className="fx-user"><span className="av">{initials}</span><div><b>{user.name}</b><span>FlowIQ Privacy</span></div>{!demo && <button className="fx-icon" title="Sign out" aria-label="Sign out" onClick={onSignOut}><Ic n="logout" /></button>}</div></div>
      </aside>
      <div className="fx-stage">
        <header className="fx-top"><div className="in">
          <button className="fx-icon ws-menu" onClick={() => setMenu(true)} aria-label="Open menu"><Ic n="list" s={18} /></button>
          <div className="fx-crumb"><h1>{cur ? parse(cur).host : "Check a website"}</h1><span>Website DPDP readiness</span></div>
          {cur && <button className="fx-btn sm" onClick={() => open(null)}><Ic n="search" s={15} /><span className="lbl">Check another</span></button>}
        </div></header>
        <main className="fx-wrap">
          {cur ? <Result key={at} x={cur} user={user} put={put} say={say} /> : busy ? <Working b={busy} /> : (
            <section className="fx-card dpw-start">
              <h2>Is your website ready for the DPDP Act?</h2>
              <p>We read your privacy notice, forms and other public pages, then list what is in place, what is missing and how to fix it. This usually takes a minute or two.</p>
              {demo ? <Warn>Website checks are off in demo mode. Register from the welcome page to use them.</Warn> : (
                <form onSubmit={check} noValidate>
                  <Field l="Website address"><input value={url} onChange={(e) => { setUrl(e.target.value); setErr(""); }} placeholder="www.yourcompany.com" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} aria-invalid={!!err || undefined} autoFocus /></Field>
                  {!agreed && <label className="dp-ok"><input type="checkbox" checked={tick} onChange={(e) => { setTick(e.target.checked); setErr(""); }} /><span>I agree that FlowIQ may analyse this website using AI (Claude, by Anthropic) and save the report with my contact details. Anyone who has the link to the PDF can open it.</span></label>}
                  {err && <p className="dpw-err" role="alert">{err}</p>}
                  <button className="fx-btn pri">Check my website</button>
                </form>
              )}
            </section>
          )}
          <p className="fx-legal">Prepared with the help of AI. A working guide, not legal advice.</p>
        </main>
      </div>
      {toast && <div className="fx-toast" role="status">{toast}</div>}
    </div>
  );
}

function Working({ b }) {
  const steps = [["read", "Reading the website", b.pages ? `${b.pages} page${b.pages === 1 ? "" : "s"} read` : "Opening the homepage"], ["assess", "Checking it against the DPDP requirements", "This is the longest step"], ["save", "Preparing the PDF", ""]], n = steps.findIndex(([k]) => k === b.step);
  return <section className="fx-card dpw-start" role="status"><h2>Checking your website</h2><p>Keep this page open until the checklist appears.</p>
    <ol className="dpw-steps">{steps.map(([k, l, s], i) => <li key={k} className={i < n ? "done" : i === n ? "now" : ""}><span className="dp-no">{i < n ? <Ic n="check" s={14} /> : i + 1}</span><div><b>{l}</b>{(i === n || (i < n && k === "read")) && s && <small>{i < n ? `${b.pages || ""} pages read` : s}</small>}</div></li>)}</ol></section>;
}

function Result({ x, user, put, say }) {
  const saved = useMemo(() => parse(x), [x]), [ans, setAns] = useState({}), [tab, setTab] = useState("all"), [busy, setBusy] = useState(false), [pdf, setPdf] = useState(null);
  const r = useMemo(() => answer(saved, ans), [saved, ans]), s = r.sum, dirty = Object.keys(ans).some((k) => saved.items.find((i) => i.id === k)?.ans !== ans[k]);
  const name = `DPDP_Readiness_${r.host.replace(/[^a-z0-9]+/gi, "_")}_${r.at.slice(0, 10)}.pdf`;

  // The file is fetched as soon as the result is on screen, so that download and share work at once when tapped.
  const want = () => api({ token: user.token, do: "pdf", text: x.text, sig: x.sig }).then(async (q) => { if (!q.ok) throw await failed(q); return new File([await q.blob()], name, { type: "application/pdf" }); });
  useEffect(() => { let on = true; setPdf(null); want().then((f) => on && setPdf(f), () => {}); return () => { on = false; }; }, [x]); // eslint-disable-line react-hooks/exhaustive-deps
  const canFile = !!pdf && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [pdf] });

  async function download() {
    try { const f = pdf || await want(); setPdf(f); const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } catch (e) { say(e.message); }
  }
  async function shareFile() { try { await navigator.share({ files: [pdf], text: shareText(saved, "") }); } catch (e) { if (e.name !== "AbortError") say("Sharing is blocked in this browser. Download the PDF and attach it instead."); } }
  const wa = `https://wa.me/?text=${encodeURIComponent(shareText(saved, x.open ? x.pdfUrl : ""))}`;
  async function save() {
    setBusy(true);
    try { const q = await api({ token: user.token, do: "answers", text: x.text, sig: x.sig, answers: ans }); if (!q.ok) throw await failed(q); const j = await q.json(); put(j); setAns({}); say(j.saved ? "Saved. Your PDF is up to date." : "Your PDF is up to date, but we could not save a copy."); } catch (e) { say(e instanceof TypeError ? "The connection was lost. Please try again." : e.message); }
    setBusy(false);
  }
  const asks = saved.items.filter((i) => i.st === "confirm" || i.ans), left = r.items.filter((i) => i.st === "confirm" && !i.ans).length, top = firstFixes(r.items), val = (id) => r.items.find((i) => i.id === id).ans;
  const shown = r.items.filter((i) => tab === "all" || i.st === tab);

  return <>
    {!x.saved && <Warn act={<button className="fx-btn sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Try again"}</button>}><b>We could not save a copy of this assessment.</b> {x.note} You can still download the PDF.</Warn>}
    <section className="fx-hero-x dp-hero dpw-hero">
      <div><h2>{r.profile.name}</h2><p>{r.profile.summary}</p><p>{r.read.length} pages read on {day(r.at)}</p></div>
      <div className="r"><b className="num">{s.score}%</b><span>in place, of {s.applies} requirements that apply</span><Bar v={s.score} w="100%" /></div>
      <div className="dp-row dpw-acts">
        <button className="fx-btn dp-onnavy" onClick={download} disabled={dirty}><Ic n="download" s={16} />Download PDF</button>
        {dirty ? <button className="fx-btn dp-onnavy" disabled><Ic n="chat" s={16} />Share on WhatsApp</button> : <a className="fx-btn dp-onnavy" href={wa} target="_blank" rel="noopener noreferrer"><Ic n="chat" s={16} />Share on WhatsApp</a>}
        {canFile && !dirty && <button className="fx-btn dp-onnavy" onClick={shareFile}><Ic n="file" s={16} />Share the PDF file</button>}
        {dirty ? <span>Save your answers below to update the PDF.</span> : !x.open && <span>The WhatsApp message has the summary only, because the PDF has no public link.</span>}
      </div>
    </section>

    {top.length > 0 && <section className="fx-card dpw-card"><h2>Fix these first</h2><ol className="dpw-top">{top.map((i) => <li key={i.id}><b>{REQ[i.id].title}</b><span>{fixOf(i)}</span></li>)}</ol></section>}

    {asks.length > 0 && <section className="fx-card dpw-card">
      <div className="dp-bar2"><div><h2>Complete your checklist</h2><p className="fx-hint">A website cannot show these. Your answers go into the score and the PDF.</p></div><Tag c={left ? "info" : "ok"}>{left ? `${left} to answer` : "All answered"}</Tag></div>
      <div className="dpw-asks">{asks.map((i) => { const q = REQ[i.id]; return <div key={i.id} className="dpw-ask" role="group" aria-label={q.ask}><div><b>{q.ask}</b>{i.find && i.find !== "A website cannot show this." && <small>{i.find}</small>}</div>
        <div className="dp-two">{[["yes", q.yes || "Yes"], ["no", q.no || "No"], ["unsure", "Not sure"]].map(([k, l]) => <button key={k} className="fx-chip" aria-pressed={val(i.id) === k} onClick={() => setAns({ ...ans, [i.id]: k })}>{l}</button>)}</div></div>; })}</div>
      <div className="dp-row"><button className="fx-btn pri" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save answers and update PDF"}</button></div>
    </section>}

    <section className="fx-card dpw-card">
      <h2>Full checklist</h2>
      <Tabs label="Show" v={tab} set={setTab} items={[["all", "All", s.total], ...Object.keys(STATUS).filter((k) => s[k]).map((k) => [k, STATUS[k], s[k]])]} />
      {AREAS.map((a) => { const rows = ranked(shown.filter((i) => REQ[i.id].area === a)); return rows.length ? <div key={a}><h3 className="dp-h3">{a}</h3>{rows.map((i) => <Item key={i.id} i={i} />)}</div> : null; })}
    </section>

    <details className="fx-card dpw-card dpw-how"><summary>How this was checked</summary>
      <p>We read {r.read.length} public pages. Pages behind a login were not read.{r.facts.trackers.length > 0 && ` Third-party tools found: ${r.facts.trackers.join(", ")}.`}</p>
      <ul>{r.read.map((u) => <li key={u}>{u}</li>)}</ul>
      {r.gaps.length > 0 && <><p><b>Not read, or read only in part</b></p><ul>{r.gaps.map((u) => <li key={u}>{u}</li>)}</ul></>}
    </details>
  </>;
}

function Item({ i }) {
  const q = REQ[i.id], bad = i.st === "missing" || i.st === "partial";
  return <div className="dpw-item"><div><b>{q.title}</b><small>{q.ref}</small>
    {i.ans ? <p>{i.ans === "unsure" ? "You were not sure." : i.st === "na" ? "You said this does not apply." : i.st === "met" ? "You said this is in place." : "You said this is not in place."}</p> : i.find && <p>{i.find}</p>}
    {i.quote && !i.ans && <blockquote>{i.quote} <a href={i.page} target="_blank" rel="noopener noreferrer">See page</a></blockquote>}
    {bad && <p className="do"><b>To do:</b> {fixOf(i)}</p>}</div><Tag c={TONE[i.st]}>{STATUS[i.st]}</Tag></div>;
}
