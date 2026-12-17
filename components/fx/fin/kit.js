"use client";
// Shared building blocks for the financial pages: section card, filter bar, KPI card and light SVG charts.
// Every chart reads figures handed to it from lib/fin.js; nothing is computed or smoothed here.
import { Ic, tip } from "../ui";
import { METHOD, fmtDate, periodOptions, short, tone } from "@/lib/fin";

const rupees = short;

export const C = { rev: "#2563EB", cost: "#A9C0F5", opex: "#E0A21A", fin: "#7C6FB0", dep: "#A8B1C2", cash: "#0E8F8E", od: "#D6402B", good: "#11804F", bad: "#D6402B", neu: "#5B6478", stock: "#A57A00" };
export const pctf = (v, d = 1) => (v == null || !Number.isFinite(v) ? "—" : `${v.toFixed(d)}%`);
export const daysf = (v) => (v == null || !Number.isFinite(v) ? "—" : `${Math.round(v)} days`);

export function Card({ icon = "grid", title, sub, right, children, className = "", id }) {
  return (
    <section className={`fx-card p2 ${className}`} id={id}>
      <div className="fx-cxh sm">
        <span className="fx-cxi lt"><Ic n={icon} s={16} /></span>
        <div><h2>{title}</h2>{sub && <div className="sub">{sub}</div>}</div>
        {right && <div className="r">{right}</div>}
      </div>
      <div className="body">{children}</div>
    </section>
  );
}

export function Empty({ title = "Not available", text, icon = "db" }) {
  return <div className="fx-fempty"><Ic n={icon} s={18} /><div><b>{title}</b>{text && <span>{text}</span>}</div></div>;
}

// The filter bar shared by every financial page. Balance-sheet figures are as at the reporting date,
// P&L figures for the period; filters the books cannot support are shown but disabled, with the reason.
export function FinBar({ M, period, setPeriod, onExport, sync }) {
  const stale = M.asOf ? Math.round((Date.now() - new Date(M.asOf + "T23:59:59")) / 864e5) : null;
  return (
    <div className="fx-fbar" role="group" aria-label="Filters">
      <label><span>Financial year</span><select disabled value={M.fy}><option>{M.fy}</option></select></label>
      <label><span>Period</span>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} disabled={!M.available}>
          {(M.available ? periodOptions(M) : [{ k: "ytd", label: "Year to date" }]).map((o) => <option key={o.k} value={o.k}>{o.label}</option>)}
        </select>
      </label>
      <label data-tip={tip("Comparison", [["Balances", "against 1 Apr"], ["P&L", period === "ytd" ? "previous year is not in the data" : "against the previous month"]])}><span>Compared with</span><select disabled value="x"><option value="x">{period === "ytd" ? "1 Apr" : "Previous month"}</option></select></label>
      <label data-tip={tip("Branch, department, cost centre", [["Status", "Cost centres are not fetched from Tally yet"]])}><span>Cost centre</span><select disabled><option>All</option></select></label>
      <div className="fx-fsync" data-tip={tip("Data freshness", [["Books up to", fmtDate(M.asOf)], ["Last sync", fmtDate(sync?.date)], ["Health", sync?.health != null ? `${sync.health}/100` : "—"]])}>
        <i className={stale != null && stale > 7 ? "st" : ""} /><span>Books to <b>{fmtDate(M.asOf)}</b>{stale > 7 ? ` · ${stale} days old` : ""}</span>
      </div>
      {onExport && <button className="fx-btn sm" onClick={onExport}><Ic n="download" s={14} />Export CSV</button>}
    </div>
  );
}

export function Spark({ data, color = C.rev }) {
  if (!data || data.length < 2) return null;
  const W = 120, H = 30, vs = data.map((d) => d.v), mn = Math.min(...vs, 0), mx = Math.max(...vs), r = mx - mn || 1;
  const x = (i) => (i / (data.length - 1)) * W, y = (v) => H - 2 - ((v - mn) / r) * (H - 4);
  return (
    <svg className="fx-spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="1.8" points={data.map((d, i) => `${x(i)},${y(d.v)}`).join(" ")} />
      {data.map((d, i) => (i === data.length - 1 ? <circle key={i} cx={x(i)} cy={y(d.v)} r="2.6" fill={d.full === false ? "#fff" : color} stroke={color} /> : null))}
    </svg>
  );
}

// fmt: money format. The default is rupees; a client with books in another currency passes its own.
export function KpiCard({ c, onClick, fmt: short = rupees }) {
  const t = tone(c);
  const val = c.value == null ? null : c.unit === "%" ? pctf(c.value) : short(c.value);
  const chg = c.change == null ? null : c.unit === "%" ? `${c.change > 0 ? "+" : "−"}${Math.abs(c.change).toFixed(1)} pts` : `${c.change > 0 ? "+" : "−"}${short(Math.abs(c.change)).replace("−", "")}`;
  return (
    <button className={`fx-kc ${t}`} onClick={onClick} data-tip={tip(c.label, [["How it is worked out", c.how || METHOD[c.id] || ""], ...(c.asAt ? [["As at", fmtDate(c.asAt)]] : [])])}>
      <span className="l">{c.label}<Ic n="right" s={12} /></span>
      <span className="v num">{val ?? <i className="na">{c.na ? "Not in the books monthly" : "Not available"}</i>}</span>
      <span className="d num">
        {chg ? <><b className={t}>{chg}{c.changePct != null && Math.abs(c.changePct) < 1000 ? ` (${c.changePct > 0 ? "+" : ""}${c.changePct.toFixed(1)}%)` : ""}</b> vs {c.prevLabel} {c.unit === "%" ? pctf(c.prev) : short(c.prev)}</>
          : c.mom ? <>{c.mom.label}: <b className={c.mom.b >= c.mom.a ? "up" : "down"}>{c.mom.b >= c.mom.a ? "+" : "−"}{(Math.abs(c.mom.b - c.mom.a) / (c.mom.a || 1) * 100).toFixed(1)}%</b></>
            : c.na ? <span className="mut">{c.na}</span> : c.value != null && !c.asAt ? <span className="mut">No comparative period in the data</span> : null}
      </span>
      {c.spark ? <Spark data={c.spark} color={c.id === "cash" ? C.cash : C.rev} /> : <span className="fx-spark" />}
      <span className="x">{c.note || c.ctx}</span>
    </button>
  );
}

// Grouped bars per period with an optional line. data: [{k, full, ...values}]
export function Bars({ data, series, line, fmt = short, onPick, h = 230, stacked = false, w = 720 }) {
  if (!data?.length) return <Empty text="No monthly data in the books for this period." />;
  const W = w, H = h, pl = 54, pr = 12, pt = 12, pb = 26;
  const vals = data.flatMap((d) => (stacked ? [series.reduce((s, x) => s + Math.max(0, d[x.key] || 0), 0)] : series.map((x) => d[x.key] || 0)).concat(line ? [d[line.key] || 0] : []));
  const mx = Math.max(1, ...vals), mn = Math.min(0, ...vals), r = mx - mn;
  const y = (v) => pt + (1 - (v - mn) / r) * (H - pt - pb);
  const bw = (W - pl - pr) / data.length, gw = bw * 0.7, sw = stacked ? gw : gw / series.length;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => mn + t * r);
  return (
    <svg className="fx-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => s.label).join(", ")}>
      {ticks.map((t, i) => <g key={i}><line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} className="gl" /><text x={pl - 8} y={y(t) + 4} className="ax" textAnchor="end">{fmt(t).replace("₹", "")}</text></g>)}
      {mn < 0 && <line x1={pl} x2={W - pr} y1={y(0)} y2={y(0)} className="zl" />}
      {data.map((d, i) => {
        const x0 = pl + i * bw + (bw - gw) / 2;
        let acc = 0;
        const rows = series.map((s) => [s.label, fmt(d[s.key] || 0), s.color]).concat(line ? [[line.label, fmt(d[line.key] || 0), line.color]] : []);
        return (
          <g key={d.k} className={`grp ${onPick ? "pick" : ""} ${d.full === false ? "part" : ""}`} onClick={onPick ? () => onPick(d) : undefined}
            data-tip={tip(`${d.title || d.k}${d.full === false ? " (part month)" : ""}`, rows)}>
            <rect x={pl + i * bw} y={pt} width={bw} height={H - pt - pb} className="hit" />
            {series.map((s, j) => {
              const v = d[s.key] || 0;
              if (stacked) { const top = acc + Math.max(0, v); const r0 = <rect key={s.key} x={x0} width={sw} y={y(top)} height={Math.max(0, y(acc) - y(top))} fill={s.color} rx="2" />; acc = top; return r0; }
              return <rect key={s.key} x={x0 + j * sw} width={sw - 2} y={Math.min(y(v), y(0))} height={Math.abs(y(v) - y(0))} fill={s.color} rx="2" />;
            })}
            <text x={pl + i * bw + bw / 2} y={H - 8} className="ax" textAnchor="middle">{d.k}{d.full === false ? "*" : ""}</text>
          </g>
        );
      })}
      {line && <polyline fill="none" stroke={line.color} strokeWidth="2.2" points={data.map((d, i) => `${pl + i * bw + bw / 2},${y(d[line.key] || 0)}`).join(" ")} />}
      {line && data.map((d, i) => <circle key={i} cx={pl + i * bw + bw / 2} cy={y(d[line.key] || 0)} r="3.2" fill="#fff" stroke={line.color} strokeWidth="2" pointerEvents="none" />)}
    </svg>
  );
}

export function Legend({ items, note }) {
  return <div className="fx-lg">{items.map((s) => <span key={s.label}><i className={s.line ? "ln" : ""} style={{ background: s.color }} />{s.label}</span>)}{note && <span className="mut">{note}</span>}</div>;
}

// Waterfall from revenue to net profit. steps: [{k, v, total?}]
export function Waterfall({ steps, onPick, fmt: short = rupees }) {
  const W = 720, H = 250, pl = 12, pr = 12, pt = 20, pb = 40;
  let run = 0; const bars = steps.map((s) => { const a = s.total ? 0 : run, b = s.total ? s.v : run + s.v; run = s.total ? s.v : run + s.v; return { ...s, a, b }; });
  const mx = Math.max(1, ...bars.flatMap((b) => [b.a, b.b])), mn = Math.min(0, ...bars.flatMap((b) => [b.a, b.b]));
  const y = (v) => pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb), bw = (W - pl - pr) / bars.length;
  return (
    <svg className="fx-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Revenue to net profit">
      <line x1={pl} x2={W - pr} y1={y(0)} y2={y(0)} className="zl" />
      {bars.map((b, i) => {
        const col = b.total ? (b.v >= 0 ? C.rev : C.bad) : b.v >= 0 ? C.good : "#C77A6B";
        return (
          <g key={b.k} className={`grp ${onPick && b.tab ? "pick" : ""}`} onClick={onPick && b.tab ? () => onPick(b) : undefined} data-tip={tip(b.k, [["Amount", short(b.v), col]])}>
            <rect x={pl + i * bw} y={pt} width={bw} height={H - pt - pb} className="hit" />
            <rect x={pl + i * bw + bw * 0.16} width={bw * 0.68} y={y(Math.max(b.a, b.b))} height={Math.max(1.5, Math.abs(y(b.a) - y(b.b)))} fill={col} rx="2" />
            <text x={pl + i * bw + bw / 2} y={y(Math.max(b.a, b.b)) - 5} className="vl" textAnchor="middle">{short(b.v).replace("₹", "")}</text>
            <text x={pl + i * bw + bw / 2} y={H - 22} className="ax" textAnchor="middle">{b.k.split(" ")[0]}</text>
            <text x={pl + i * bw + bw / 2} y={H - 9} className="ax" textAnchor="middle">{b.k.split(" ").slice(1).join(" ")}</text>
          </g>
        );
      })}
    </svg>
  );
}

// Horizontal bars: rows [{k, v, sub?, color?}]
export function HRows({ rows, color = C.rev, total, fmt = short, onPick }) {
  if (!rows?.length) return <Empty text="Nothing recorded in the books for this." />;
  const mx = Math.max(1, ...rows.map((r) => Math.abs(r.v)));
  return (
    <div className="fx-hb">{rows.map((r) => (
      <div key={r.k} className={`r ${onPick ? "pick" : ""}`} onClick={onPick ? () => onPick(r) : undefined}
        data-tip={tip(r.k, [["Amount", fmt(r.v), r.color || color], ...(total ? [["Share", `${((r.v / total) * 100).toFixed(1)}%`]] : []), ...(r.tt || [])])}>
        <span className="nm">{r.k}</span>
        <span className="tr"><span className="fl" style={{ width: `${((Math.abs(r.v) / mx) * 100).toFixed(1)}%`, background: r.color || color }} /></span>
        <span className="v num">{fmt(r.v)}{total ? <i> {((r.v / total) * 100).toFixed(1)}%</i> : null}</span>
      </div>
    ))}</div>
  );
}

// A statement table: rows [{l, v, cls?, pct?, sub?}]
export function Stmt({ rows, cols = ["", "Amount"], pctOf }) {
  return (
    <table className="fx-tbl">
      <thead><tr>{cols.map((c, i) => <th key={i} className={i ? "n" : ""}>{c}</th>)}{pctOf ? <th className="n">% of revenue</th> : null}</tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={i} className={r.cls || ""}>
          <td>{r.l}{r.sub && <small>{r.sub}</small>}</td>
          {(Array.isArray(r.v) ? r.v : [r.v]).map((v, j) => <td key={j} className="n num">{v == null ? "—" : typeof v === "string" ? v : short(v)}</td>)}
          {pctOf ? <td className="n num mut">{r.v != null && typeof r.v === "number" ? pctf((r.v / pctOf) * 100) : ""}</td> : null}
        </tr>
      ))}</tbody>
    </table>
  );
}

export function Stat({ l, v, sub, cls = "", t }) {
  return <div className={`fx-st ${cls}`} data-tip={t}><span className="l">{l}</span><b className="num">{v}</b>{sub && <span className="s">{sub}</span>}</div>;
}

export function downloadCSV(name, csv) {
  const b = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
