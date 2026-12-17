"use client";
// Small pieces shared by the pages of a US client. Same classes as the rest of the dashboard.
import { AREA_LOOK, short, usd, usd2 } from "@/lib/us/model";
import { Ic, initials } from "../fx/ui";
import { Stmt } from "../fx/fin/kit";

export const hue = (a) => AREA_LOOK[a]?.[0] || "#4B5563";
export const icon = (a) => AREA_LOOK[a]?.[1] || "grid";
export function Mono({ f, sev, size = "" }) {
  return <span className={`fx-mono ${sev ? "sev-" + f.sev : ""} ${size}`} style={{ background: hue(f.area) }} aria-hidden="true">{initials(f.party)}</span>;
}
// "$1.24M" with the unit set smaller.
export function Big({ v }) {
  const m = short(v), u = /[KM]$/.test(m);
  return u ? <>{m.slice(0, -1)}<small>{m.slice(-1)}</small></> : <>{m}</>;
}
export const Tile = ({ title, sub, right, children, id }) => (
  <section className="fx-tile" id={id}><div className="cf-h"><h3>{title}</h3>{sub && <span className="sub">{sub}</span>}{right && <><span className="sp" />{right}</>}</div>{children}</section>
);
// Statement with one or two value columns and, for a budget, the difference.
export function Statement({ rows, cols, diff, cents }) {
  const m = cents ? usd2 : usd;
  return <Stmt cols={diff ? [...cols, "Difference"] : cols} rows={rows.map((r) => ({ l: r.l, cls: r.sec ? "sec" : r.tot ? "tot" : "ind", v: r.sec ? cols.slice(1).concat(diff ? [""] : []).map(() => "") : [m(r.a), m(r.b)].slice(0, cols.length - 1).concat(diff ? [m(r.a - r.b)] : []) }))} />;
}
export function Table({ head, rows, money = [] }) {
  const num = (j) => money.includes(j) || rows.some((r) => typeof r[j] === "number");
  return (
    <div className="fx-tw"><table className="fx-tbl">
      <thead><tr>{head.map((h, j) => <th key={j} className={num(j) ? "n" : ""}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={num(j) ? "n num" : ""}>{money.includes(j) && typeof c === "number" ? usd2(c) : c}</td>)}</tr>)}</tbody>
    </table></div>
  );
}
export const Link = ({ onClick, children }) => <button className="fx-lnk" onClick={onClick}>{children}</button>;
export const toCsv = (rows) => rows.map((r) => r.map((c) => { const s = String(c ?? ""); return `"${(typeof c === "string" && /^[=+@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; }).join(",")).join("\r\n");
export const Note = ({ children, warn }) => <p className={`fx-fnote ${warn ? "warn" : ""}`}><Ic n={warn ? "alert" : "db"} s={14} /><span>{children}</span></p>;
