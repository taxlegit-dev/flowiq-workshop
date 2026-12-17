"use client";
// Documents, Website check and Company details: the three pages built around the document library.
import { useEffect, useRef, useState } from "react";
import { Ic } from "../fx/ui";
import { Card } from "../fx/fin/kit";
import { AUD, NEXT_STEP, PF, audLabel, docState, extra, gaps, isOptional, isOut, library, missing } from "@/lib/dpdp/library";
import { BOOKMARK, hostOf, parseLive, scanSite } from "@/lib/dpdp/site";
import { plainName, plural, shortName } from "@/lib/dpdp/model";
import { FilePick, Li, Table, Tag, Warn, copy } from "./kit";

// The documents are for viewing here; the FlowIQ team hands over the final copies. Set to false to let people select and copy the text.
const VIEW_ONLY = true;
const TEAM = process.env.NEXT_PUBLIC_FLOWIQ_CONTACT || ""; // an email address or a WhatsApp number with country code
export const AskTeam = ({ about }) => !TEAM ? null : <a className="fx-btn sm" target="_blank" rel="noreferrer" href={TEAM.includes("@") ? `mailto:${TEAM}?subject=${encodeURIComponent(about)}` : `https://wa.me/${TEAM.replace(/\D/g, "")}?text=${encodeURIComponent(about)}`}><Ic n="chat" s={14} />Ask the FlowIQ team</a>;
const stTag = (st) => <Tag c={isOut(st) ? "ok" : st === "Approved" ? "info" : st === "Draft" ? "" : "warn"}>{st}</Tag>;
export const Reset = ({ on, label }) => <button className="fx-btn sm dp-rst" onClick={on} aria-label={label ? `Reset ${label}` : undefined}><Ic n="reset" s={14} />Reset</button>;

/* ---- documents */
export function Documents({ o, s, run, go, open, act, say, focus }) {
  const D = library(o, s), [aud, setAud] = useState("all"), [sel, setSel] = useState(focus || ""), [dv, setDv] = useState(0), [note, setNote] = useState(""), [file, setFile] = useState(null), paper = useRef(null);
  useEffect(() => { if (focus) { setSel(focus); setAud("all"); } }, [focus]);
  const groups = AUD.map(([k]) => { const L = D.filter((d) => d.aud === k); return [k, L.length, L.filter((d) => isOut(docState(s, d).st)).length]; }).filter(([, n]) => n);
  const list = aud === "all" ? D : D.filter((d) => d.aud === aud), d = list.find((x) => x.id === sel) || list[0] || D[0], v = s.env[dv] || s.env[0], blocks = d.body(Math.max(0, s.env.indexOf(v))), gap = gaps(blocks), state = docState(s, d), st = state.st, mp = missing(s).length, out = D.filter((x) => isOut(docState(s, x).st)).length;
  const pick = (id) => { setSel(id); setNote(""); setFile(null); if (window.matchMedia("(max-width:960px)").matches) setTimeout(() => paper.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  const zoho = ["Zoho Sign", "Board"].includes(d.ch), noConn = !s.own && st === "Approved" && ((zoho && !s.int.zs && "zs") || (d.ch === "WhatsApp" && !s.int.wa && "wa")), viaMsg = { C1: "notice", C2: "consent" }[d.id];
  const stop = (e) => { if (!VIEW_ONLY) return; e.preventDefault(); if (e.type !== "dragstart") say("Documents are view only in the workshop."); };
  return <>
    <section className="fx-hero dp-hero"><div><h2>{D.length} documents {shortName(o)} needs, already filled in</h2><p>Chosen from {o.own ? "your file" : "the Tally books"} and your answers. {mp ? "Highlighted parts are the ones the books cannot show." : "All company details are in."}</p></div>
      <div className="r"><span>Sent, signed or published</span><b className="num">{out} of {D.length}</b>{mp > 0 && <button className="fx-btn dp-onnavy" onClick={() => go("company")}>Fill {plural(mp, "company detail")}</button>}</div></section>
    <div className="dp-chips" role="group" aria-label="Show documents for"><button className="fx-chip" aria-pressed={aud === "all"} onClick={() => setAud("all")}>All · {D.length}</button>{groups.map(([k, n, dn]) => <button key={k} className="fx-chip" aria-pressed={aud === k} onClick={() => { setAud(k); setSel(""); }}>{audLabel(k, o)} · {dn} of {n} out</button>)}</div>
    <div className="dp-docs">
      <section className="fx-card dp-dlist" aria-label="Documents">{list.map((x) => <button key={x.id} aria-current={x.id === d.id ? "true" : undefined} onClick={() => pick(x.id)}><span className="id">{x.id}</span><span className="t"><b>{x.title}</b><small>{audLabel(x.aud, o)} · {x.law}</small></span>{stTag(docState(s, x).st)}</button>)}</section>
      <div className="dp-col" ref={paper}>
        <section className="fx-card dp-dhead">
          <div className="dp-bar2"><div><h2>{d.title}</h2><p>{d.law} · control {d.ctl} · goes out by {d.ch === "Board" ? "approval" : d.ch}</p></div>{stTag(st)}</div>
          {d.why && <p className="why"><b>Why you need it:</b> {d.why}</p>}
          {d.vendor && <label className="dp-pick"><span>Vendor</span><select value={s.env.indexOf(v)} onChange={(e) => setDv(+e.target.value)}>{s.env.map((x, i) => <option key={x.id} value={i}>{x.n} · {x.p}</option>)}</select></label>}
          {noConn && <Warn act={<button className="fx-btn sm pri" onClick={() => run({ t: "connect", k: noConn })}>Connect sample {noConn === "wa" ? "WhatsApp" : "Zoho Sign"}</button>}><b>{noConn === "wa" ? "WhatsApp" : "Zoho Sign"} is not connected.</b> This sample company uses a simulated connection.</Warn>}
          {st === "Approved" && s.own && !viaMsg && <div className="dp-mini2"><label className="dp-f"><span>Where it went and when</span><input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="For example: signed by all staff on 12 January" /></label><FilePick file={file} set={setFile} label={zoho || d.ch === "Paper" ? "Attach the signed copy" : "Attach proof"} /></div>}
          <div className="dp-row">
            {d.vendor ? <button className="fx-btn pri" onClick={() => open({ p: "vendor", id: v.id })}>{v.st === "Completed" ? `Open the agreement with ${v.n}` : `Send to ${v.n}`}</button>
              : st === "Draft" ? <><button className="fx-btn pri" disabled={gap > 0} onClick={() => run({ t: "libApprove", id: d.id })}>Approve</button>{gap > 0 && <><span className="fx-hint">{plural(gap, "highlighted part")} to fill first</span><button className="fx-btn sm" onClick={() => go("company")}>Company details</button></>}</>
              : st === "Approved" ? (viaMsg ? <button className="fx-btn pri" onClick={() => act({ p: "send", kind: viaMsg })}>Send to people</button> : <button className="fx-btn pri" disabled={!!noConn || (s.own && !note.trim() && !file)} onClick={() => { run({ t: "libSend", id: d.id, note: note.trim(), file }); setNote(""); setFile(null); }}>{s.own && (zoho || d.ch === "WhatsApp") ? (zoho ? "File the signed copy" : "I have sent it") : NEXT_STEP[d.ch]}</button>)
              : <span className="fx-hint">{st}{state.at ? ` · ${state.at}` : ""}{state.by ? ` · ${state.by}` : ""}</span>}
            {st !== "Draft" && !d.vendor && !state.wait && <Reset label={d.title} on={() => run({ t: "undoItem", k: "doc", id: d.id, name: `${d.id} ${d.title}` })} />}
            {VIEW_ONLY && <Tag c="">View only</Tag>}<AskTeam about={`${plainName(o)}: ${d.id} ${d.title}`} />
          </div>
        </section>
        <article className={`fx-card dp-doc ${VIEW_ONLY ? "ro" : ""}`} onCopy={stop} onCut={stop} onContextMenu={stop} onDragStart={stop}>
          <small className="wm">Draft by FlowIQ from {o.own ? "your file" : "Tally data"}. Have a lawyer review it before use. Version 1.0</small>
          <h2>{d.title}</h2><p className="sub">{s.prof.legal || plainName(o)} · {d.law}</p>
          {blocks.map(([h, t], i) => <div key={i}>{h && <h3>{h}</h3>}<div className="b" dangerouslySetInnerHTML={{ __html: t }} /></div>)}
        </article>
      </div>
    </div>
  </>;
}

/* ---- company details */
export function Company({ o, s, run, go }) {
  const X = extra(o), mp = missing(s).length, n = PF.filter(([k]) => s.prof[k]).length, E = X.emp;
  return <>
    <section className="fx-hero dp-hero"><div><h2>Details used in every document</h2><p>{mp ? `${plural(mp, "detail")} to confirm. Each one stays highlighted in the documents until you fill it.` : "Everything the documents need is filled in."}</p></div><div className="r"><span>Filled in</span><b className="num">{n} of {PF.length}</b><button className="fx-btn dp-onnavy" onClick={() => go("docs")}>See the documents</button></div></section>
    <Card icon="list" title="Details" sub={`A change here updates all ${library(o, s).length} documents at once`}>{PF.map(([k, l]) => <Detail key={`${k}:${s.prof[k] || ""}`} {...{ k, l, s, run }} src={X.src[k]} was={X.prof[k] || ""} />)}</Card>
    <Card icon="users" title={o.own ? "Employees in your file" : "Employees seen in Tally"} sub="Only ledger names are read, never salary amounts">{E.has ? <><Li b="Ledgers">{E.signals.join(", ")}</Li><Li b="Employee data this points to">{E.data.join(" · ")}</Li><Li b="Shared with">{E.shares.join(", ") || "Bank"}</Li></> : <p className="fx-hint">No salary or employee ledgers found, so employee documents are left out.</p>}</Card>
  </>;
}
function Detail({ k, l, s, run, src, was }) {
  const cur = s.prof[k] || "", [v, setV] = useState(cur), bad = k === "email" && v.trim() && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v.trim()), save = () => { if (!bad && v.trim() !== cur) run({ t: "prof", k, v }); };
  return <div className="dp-q dp-det"><div><label htmlFor={`pf-${k}`}><b>{l}</b></label><small>{bad ? "Enter a full email address" : cur ? (cur === was && src ? src : "Filled in") : isOptional(s, k) ? "Optional" : "Not in the books. Confirm with the company"}</small></div>
    <input id={`pf-${k}`} type={k === "eff" ? "date" : k === "email" ? "email" : "text"} value={v} maxLength={200} aria-invalid={!!bad} placeholder={l} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => e.key === "Enter" && save()} />
    {cur !== was ? <Reset label={l} on={() => run({ t: "undoItem", k: "prof", id: k })} /> : <span className="dp-rstgap" />}</div>;
}

/* ---- website check */
const WORD = { pass: ["Pass", "ok"], warn: ["Check", "warn"], fail: ["Fix", "bad"], info: ["Info", "info"] }, ORDER = ["fail", "warn", "info", "pass"];
export function Site({ o, s, run, go, say }) {
  const last = s.scans[0], X = extra(o), [again, setAgain] = useState(false), runner = <RunCheck {...{ o, s, run, say }} site={X.site} done={() => { setAgain(false); window.scrollTo({ top: 0 }); }} />;
  if (!last) return <><section className="fx-hero dp-hero"><div><h2>Test a website for DPDP issues</h2><p>Checks the privacy notice, cookie consent, trackers, forms, Aadhaar and children&apos;s data, outside services, https and the grievance contact. Each result shows the law and the fix.</p></div><div className="r"><span>{s.A.web ? "Website in use" : "No website seen in the books"}</span><b>Not checked</b></div></section>{runner}</>;
  const C = last.checks, n = (x) => C.filter((c) => c.st === x).length, D = library(o, s), groups = [...new Set(C.map((c) => c.g))], svc = last.svc.filter((x) => x.c !== "cmp");
  return <>
    <section className="fx-hero dp-hero"><div><h2>{last.score >= 80 ? "Mostly ready" : last.score >= 50 ? "Needs work" : "Not ready yet"}: {hostOf(last.url)}</h2><p>{n("fail")} to fix, {n("warn")} to check, {n("pass")} passed. {last.src}, {last.at}. {last.rt ? "Live cookies read" : "Cookies not read"}, {last.policy ? "policy read" : "policy not read"}.</p></div>
      <div className="r"><span>DPDP score{s.scans[1] ? ` · last time ${s.scans[1].score}` : ""}</span><b className="num">{last.score} of 100</b><span className="dp-row"><button className="fx-btn dp-onnavy" onClick={() => setAgain(!again)}>{again ? "Cancel" : "Check again"}</button></span></div></section>
    {again && runner}
    <div className="dp-side">
      <div className="dp-col">{groups.map((g) => <Card key={g} icon="checkc" title={g}>{C.filter((c) => c.g === g).sort((a, b) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st)).map((c) => <div className="dp-li top dp-chk" key={c.id}><i className={`dp-dot ${WORD[c.st][1]}`} /><div><b>{c.t}</b> <Tag c={WORD[c.st][1]}>{WORD[c.st][0]}</Tag><small className="ev">{c.ev}</small>{c.fix && c.st !== "pass" && <small><b>Fix:</b> {c.fix}</small>}<small>{c.ref}</small></div>{c.doc && c.st !== "pass" && D.some((d) => d.id === c.doc) && <button className="fx-btn sm" onClick={() => go("docs", c.doc)}>Open {c.doc}</button>}</div>)}</Card>)}</div>
      <div className="dp-col">
        <Card icon="layers" title="Services the site calls"><Table empty="None found." head={["Service", "Type", "Data abroad?"]} rows={svc.map((x) => [x.n, x.c, x.abroad ? "May be" : "India"])} /></Card>
        <Card icon="file" title="Personal data in forms">{last.forms.map((f, i) => <Li key={i} b={`Form ${i + 1}`}>{f.cats.join(", ")}. Goes to {f.host || "this site"}. {f.notice ? "Notice linked" : "No notice"}.</Li>)}{!last.forms.length && <p className="fx-hint">No forms on this page.</p>}</Card>
        <Card icon="clock" title="Checks run" right={<Reset label="the latest check" on={() => run({ t: "undoItem", k: "scan", id: "site", name: `website check of ${last.at}` })} />}><Table head={["When", "Source", "Score"]} rows={s.scans.map((x, i) => ({ key: i, cells: [x.at, x.src, x.score] }))} /></Card>
      </div>
    </div></>;
}
function RunCheck({ s, run, say, site, done }) {
  const [m, setM] = useState(site ? "sample" : "live"), [a, setA] = useState(""), [b, setB] = useState(""), [url, setUrl] = useState(s.prof.web && !s.prof.web.endsWith(".example") ? `https://${s.prof.web.replace(/^https?:\/\//, "")}` : ""), mark = useRef(null);
  useEffect(() => { mark.current?.setAttribute("href", BOOKMARK); }, [m]); // React does not write javascript: links itself
  const check = (inp) => { let r; try { r = scanSite(inp, s.env.map((v) => v.n)); } catch { return say("This page could not be read. Copy the page source again."); } run({ t: "scan", result: r }); done(); };
  const live = () => { const p = parseLive(a), q = parseLive(b); if (p) check({ ...p, policy: q?.html || "", src: p.runtime ? "Live site" : "Pasted page" }); };
  const load = (set) => async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (f.size > 5e6) return say("Choose a file under 5 MB."); set(await f.text()); say(`Loaded ${f.name}`); };
  return <Card icon="search" title="Run a check" sub="The page is read in this browser and is not sent anywhere">
    <div className="dp-chips" role="group" aria-label="How to check">{[site && ["sample", "Sample site"], ["live", "Your live site"], ["paste", "Paste page source"]].filter(Boolean).map(([k, l]) => <button key={k} className="fx-chip" aria-pressed={m === k} onClick={() => { setM(k); setA(""); setB(""); }}>{l}</button>)}</div>
    {m === "sample" && <><p>{site.note}: <code>{site.url}</code>. It is made up, and so are the cookies it sets.</p><div className="dp-row"><button className="fx-btn pri" onClick={() => check({ ...site, src: "Sample site" })}>Check the sample site</button></div></>}
    {m === "live" && <div className="dp-run"><ol className="dp-ol"><li>Drag this button to your bookmarks bar: <a ref={mark} className="fx-btn sm pri" draggable onClick={(e) => { e.preventDefault(); say("Drag it to the bookmarks bar, then click it on your website."); }}>FlowIQ DPDP check</a> or <button className="fx-lnk" onClick={() => copy(BOOKMARK, say)}>copy it as a bookmark address</button></li><li>Open your website in a private window. <b>Do not touch the cookie banner.</b></li><li>Click the bookmark. It reads the page, the cookies already set and the outside services, then copies the result.</li><li>Paste the result below. Do the same on the privacy policy page for the second box.</li></ol>
      <label className="dp-f"><span>Result from the main page, or a form or checkout page</span><textarea rows={5} value={a} onChange={(e) => setA(e.target.value)} /></label><label className="dp-f"><span>Result from the privacy policy page (optional)</span><textarea rows={3} value={b} onChange={(e) => setB(e.target.value)} /></label><div className="dp-row"><button className="fx-btn pri" disabled={!a.trim()} onClick={live}>Check the site</button></div></div>}
    {m === "paste" && <div className="dp-run"><label className="dp-f"><span>Website address</span><input value={url} maxLength={300} placeholder="https://www.yourcompany.in/checkout" onChange={(e) => setUrl(e.target.value)} /></label>
      <label className="dp-f"><span>Page source</span><textarea rows={6} value={a} placeholder="Press Ctrl+U on the page, select all and copy" onChange={(e) => setA(e.target.value)} /></label><label className="fx-btn sm dp-up">Or choose a saved page<input type="file" accept=".html,.htm,.txt" className="dp-sr" onChange={load(setA)} /></label>
      <label className="dp-f"><span>Privacy policy, text or source (optional)</span><textarea rows={3} value={b} onChange={(e) => setB(e.target.value)} /></label><p className="fx-hint">Page source cannot show cookies that scripts set. Use the live check for that.</p><div className="dp-row"><button className="fx-btn pri" disabled={!a.trim()} onClick={() => check({ url: url.trim() && !/^https?:/i.test(url.trim()) ? `https://${url.trim()}` : url.trim(), html: a, policy: b, runtime: null, src: "Page source" })}>Check the page</button></div></div>}
  </Card>;
}
