"use client";
// Small shared pieces of FlowIQ Privacy: tags, tiles, tables, the side panel and the proof box.
import { useEffect, useRef, useState } from "react";
import { Ic } from "../fx/ui";
import { fmt } from "@/lib/dpdp/model";

export const num = (v) => Number(v).toLocaleString("en-IN");
const TONE = { ok: ["Read", "Emailed", "Sent by you", "Given in print", "Agreed", "Completed", "Approved", "Tested", "Closed", "Low", "Done", "Connected", "Pass", "Sent to person"], warn: ["Sent", "Viewed", "Asked", "In progress", "Medium", "Draft", "Not sent", "To send", "Opened", "Not checked", "To confirm"], bad: ["Failed", "Withdrawn", "Declined", "High", "Failed test", "Fail"], info: ["Ready to test", "Identity checked", "Response ready", "Open"] };
const toneOf = (v) => Object.keys(TONE).find((k) => TONE[k].includes(v)) || "";
export const Tag = ({ c, children }) => <span className={`dp-tag ${c ?? toneOf(children)}`}>{children}</span>;
export const Bar = ({ v, w }) => <span className="dp-bar" style={w ? { width: w } : undefined}><i style={{ width: `${v}%` }} /></span>;
export const Tile = ({ v, l, c = "", on, pressed }) => <button className={`dp-kpi ${c}`} onClick={on} aria-pressed={pressed}><b className="num">{v}</b><span>{l}</span></button>;
export const Due = ({ d, n }) => <Tag c={n < 0 ? "bad" : n <= 3 ? "warn" : ""}>{n < 0 ? `${-n} ${n === -1 ? "day" : "days"} late` : n === 0 ? "Today" : n === 1 ? "Tomorrow" : n <= 14 ? `${n} days` : fmt(d)}</Tag>;
export const Tabs = ({ items, v, set, label }) => <div className="fx-seg dp-seg" role="group" aria-label={label}>{items.map(([k, l, n]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)}>{l}{n != null && <em>{n}</em>}</button>)}</div>;
export function Table({ head, rows, wide, empty = "Nothing here yet." }) {
  if (!rows.length) return <p className="fx-hint">{empty}</p>;
  return (
    <div className="dp-tw" tabIndex={wide ? 0 : undefined}>
      <table className={wide ? "wide" : ""}><thead><tr>{head.map((h, i) => <th key={i}>{h || <span className="dp-sr">Action</span>}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.key ?? i}>{(r.cells || r).map((c, j) => <td key={j} data-l={head[j]}>{c}</td>)}</tr>)}</tbody></table>
    </div>
  );
}
export const Li = ({ b, children, r }) => <div className="dp-li"><div><b>{b}</b>{children && <small>{children}</small>}</div>{r}</div>;
export const Field = ({ l, hint, children }) => <label className="dp-f"><span>{l}</span>{children}{hint && <small>{hint}</small>}</label>;
export const Warn = ({ children, act }) => <div className="dp-warn"><Ic n="alert" /><span>{children}</span>{act}</div>;
export const Facts = ({ rows }) => <dl className="dp-facts">{rows.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

// The side panel. Work opens here so that the list behind it stays in place.
export function Panel({ title, sub, foot, onClose, children }) {
  const ref = useRef(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const was = document.activeElement; ref.current?.focus();
    const key = (e) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const f = [...ref.current.querySelectorAll("button,a[href],input,select,textarea")].filter((x) => !x.disabled && x.offsetParent), a = document.activeElement;
      if (e.shiftKey && (a === f[0] || a === ref.current)) { e.preventDefault(); f.at(-1)?.focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0]?.focus(); }
    };
    window.addEventListener("keydown", key); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = ""; was?.focus?.(); };
  }, []);
  return <>
    <div className="fx-scrim" onClick={onClose} />
    <aside className="fx-drawer dp-panel" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <header><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div><button className="fx-icon" onClick={onClose} aria-label="Close"><Ic n="x" s={18} /></button></header>
      <div className="dp-pb">{children}</div>
      {foot && <footer>{foot}</footer>}
    </aside>
  </>;
}

// A file is proof by its name, size and fingerprint (SHA-256). The file itself stays with the user.
export async function fingerprint(file) {
  const h = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return { name: file.name.slice(0, 120), size: file.size, sha: [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("") };
}
export function FilePick({ file, set, label = "Attach a file" }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const pick = async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setErr(""); if (f.size > 50e6) return setErr("Choose a file under 50 MB."); setBusy(true); try { set(await fingerprint(f)); } catch { setErr("This file could not be read."); } setBusy(false); };
  return <div className="dp-file">
    <label className="fx-btn sm"><Ic n="file" s={14} />{busy ? "Reading…" : file ? "Change file" : label}<input type="file" className="dp-sr" onChange={pick} /></label>
    {file && <span><b>{file.name}</b> · {Math.max(1, Math.round(file.size / 1024))} KB <button type="button" className="fx-lnk" onClick={() => set(null)}>Remove</button></span>}
    {err && <small className="dp-err">{err}</small>}
    <small>The file stays on your device. FlowIQ saves its name and fingerprint. Keep the file safe.</small>
  </div>;
}
export async function copy(text, say) { try { await navigator.clipboard.writeText(text); say("Copied"); } catch { say("Copy is blocked in this browser. Select the text and copy it."); } }
export function saveText(name, text, type = "text/plain") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([type === "text/csv" ? `﻿${text}` : text], { type: `${type};charset=utf-8` })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const Letter = ({ text }) => <div className="dp-letter">{text.split("\n\n").map((b, i) => <p key={i}>{b}</p>)}</div>;
