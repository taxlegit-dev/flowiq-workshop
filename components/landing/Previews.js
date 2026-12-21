// One preview per product, each in the form that product's own screen uses. Figures come from app/agent/page.js,
// which reads the same sample books as the dashboard; nothing here is made up for the page.
import Icon from "@/components/Icon";

const pct = (v, max) => `${Math.max(0, (v / max) * 100).toFixed(2)}%`;

function Frame({ title, sub, stat, note, children }) {
  return (
    <figure className="pv">
      <figcaption className="pv-head"><div><b>{title}</b><span>{sub}</span></div>{stat && <div className="pv-stat"><b>{stat[1]}</b><span>{stat[0]}</span></div>}</figcaption>
      <div className="pv-body">{children}</div>
      {note && <p className="pv-note">{note}</p>}
    </figure>
  );
}

function Revenue({ d }) {
  const max = Math.max(...d.months.map((m) => m.v));
  return (
    <Frame title="Revenue by month" sub={d.co} stat={["Year to date", d.total]} note={`Gross margin ${d.gm}. ${d.months.at(-1).label} is part of a month.`}>
      <ol className="pv-cols">
        {d.months.map((m) => (
          <li key={m.label} tabIndex={0} aria-label={`${m.label}: ${m.amount}${m.part ? ", part month" : ""}`}>
            <span className="pv-tip" aria-hidden="true">{m.amount}</span>
            <i className={m.part ? "part" : ""} style={{ height: pct(m.v, max) }} /><em aria-hidden="true">{m.label}</em>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

function Tasks({ d }) {
  return (
    <Frame title="Do next" sub={d.co} stat={["Open items", d.count]}>
      <ol className="pv-tasks">
        {d.rows.map((r) => <li key={r.title}><i aria-hidden="true" /><div><b>{r.title}</b><span>{r.own}</span></div><em>{r.act}</em></li>)}
      </ol>
    </Frame>
  );
}

function Dues({ d }) {
  const max = Math.max(...d.rows.map((r) => r.v));
  return (
    <Frame title="Member dues by days overdue" sub={d.co} stat={["Overdue", d.total]} note={`${d.old}% of it is more than 180 days overdue.`}>
      <dl className="pv-bars">
        {d.rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd><i style={{ width: pct(r.v, max) }} /><span>{r.amount}</span></dd></div>)}
      </dl>
    </Frame>
  );
}

function CashCycle({ d }) {
  const span = d.dio + d.dso, bar = (from, len) => ({ marginLeft: pct(from, span), width: pct(len, span) });
  const rows = [["Stock held", d.dio, 0], ["Customers take to pay", d.dso, d.dio], ["You take to pay suppliers", d.dpo, 0], ["Cash tied up", d.ccc, d.dpo, "on"]];
  return (
    <Frame title="Cash conversion cycle" sub={d.co} stat={["Cash and bank", d.cash]} note={`EBITDA margin ${d.ebitda}. Working capital ${d.wc}.`}>
      <dl className="pv-cycle">
        {rows.map(([l, v, from, on]) => <div key={l} className={on || ""}><dt>{l}<b>{v.toFixed(1)} days</b></dt><dd><i style={bar(from, v)} /></dd></div>)}
      </dl>
    </Frame>
  );
}

function Checks({ d }) {
  return (
    <Frame title="Checks on the client's books" sub={d.co} stat={["Findings", d.count]}>
      <table className="pv-table">
        <thead><tr><th scope="col">Check</th><th scope="col">Tested</th><th scope="col">Found</th></tr></thead>
        <tbody>{d.rows.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.tested}</td><td>{r.found}</td></tr>)}</tbody>
      </table>
    </Frame>
  );
}

function Evidence({ d }) {
  return (
    <Frame title="Data checks at the last sync" sub={d.co} stat={["Vouchers read", d.vouchers]}>
      <ul className="pv-ev">
        {d.rows.map((r) => <li key={r.label} className={r.ok ? "ok" : "warn"}><Icon name={r.ok ? "check" : "alert"} size={15} /><span>{r.label}</span><em>{r.ok ? "Passed" : "Review"}</em></li>)}
      </ul>
    </Frame>
  );
}

const VIEW = { bi: Revenue, dpdp: Tasks, aoa: Dues, vcfo: CashCycle, cpa: Checks, audit: Evidence };
export default function Preview({ k, d }) { const V = VIEW[k]; return <V d={d} />; }

const SOURCES = [["Tally", "ledgers, vouchers, masters", "layers"], ["GSTR-2B", "from the GST portal", "file"], ["Statements", "bank, gateway, marketplace", "table"], ["QuickBooks", "for US clients", "building"]];

// The agent's day as one line: sources in, checks, a person, the action out.
export function Workflow({ total }) {
  return (
    <figure className="wf" aria-label="How work moves through the FlowIQ Agent">
      <div className="wf-col">
        <span className="wf-cap">Your sources</span>
        <ul className="wf-src">{SOURCES.map(([n, d, ic]) => <li key={n}><Icon name={ic} size={18} /><div><b>{n}</b><span>{d}</span></div></li>)}</ul>
      </div>
      <span className="wf-join" aria-hidden="true" />
      <div className="wf-col">
        <span className="wf-cap"><Icon name="sync" size={13} />Every day</span>
        <div className="wf-agent"><b>FlowIQ Agent</b><ol><li>Reads the books</li><li>Runs {total} checks</li><li>Ranks what it finds by amount</li></ol></div>
      </div>
      <span className="wf-line" aria-hidden="true" />
      <div className="wf-col">
        <span className="wf-cap">Your team</span>
        <div className="wf-gate"><Icon name="check" size={20} /><b>A person approves</b><span>Prepared by one, approved by another</span></div>
      </div>
      <span className="wf-line late" aria-hidden="true" />
      <div className="wf-col">
        <span className="wf-cap">Then it goes out</span>
        <ul className="wf-out"><li>Customer reminder</li><li>Supplier query</li><li>Correction</li></ul>
      </div>
    </figure>
  );
}
