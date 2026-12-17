// The products, who can open them and what each role sees.
// One page can belong to several products; it is built once and listed in each.
// Roles: o owner, a accountant (maker), r finance manager (checker), u internal auditor.
// go: [view, section] opens a page; area: id opens one business area; soon: page is planned, with what it will show.
export const ROLES = {
  owner: { code: "o", name: "Owner / CFO", can: "Sees everything in the product and approves" },
  accountant: { code: "a", name: "Accountant (maker)", can: "Prepares and checks items, cannot approve" },
  reviewer: { code: "r", name: "Finance manager (checker)", can: "Reviews and approves" },
  auditor: { code: "u", name: "Internal auditor", can: "Reads checks and evidence, cannot approve" },
};
export const canApprove = (role) => role === "owner" || role === "reviewer";

const SOON = {
  inbox: "Invoices, receipts and statements arrive here, are read, checked and turned into an entry for approval.",
  requests: "Ask the FlowIQ team for a report, mapping or connection change and follow its progress.",
  ask: "Ask about your numbers in plain words. Answers are calculated from the books.",
  close: "The month-end checklist. Each task shows whether its check ran, what is open and who signs it off.",
  forecast: "Revenue and profit to 31 March, with volume, price, cost and overhead drivers and a target.",
  costing: "Standard against actual unit cost. Needs production and bill-of-material data.",
  views: "Request a new view, such as branch profit or customer profitability.",
  budget: "Annual budget against actual spending by head, with reserve and sinking funds.",
  accounts: "Income and expenditure, and receipts and payments, for the society.",
  clients: "All client organisations with open items, high-risk issues and last sync.",
  review: "High-risk items across clients, assigned to a reviewer.",
  closeboard: "Month-end progress, task by task, for every client.",
  control: "How many controls ran clean this cycle, with a risk heat-map.",
  tests: "Each control test with its population, exceptions, sample and reviewer conclusion.",
  obs: "Observations from response to remediation and verification.",
  rcm: "Each risk linked to the control that covers it and the latest result.",
};
const p = (group, id, label, icon, roles, target) => ({ group, id, label, icon, roles, ...target });
const soon = (k) => ({ soon: SOON[k] });

const WORK = (r) => p("", "work", "My work", "inbox", r, { go: ["hub"] });
const REQ = (r) => p("", "requests", "Requests", "chat", r, soon("requests"));
const CASH = (g, r) => p(g, "cash", "Cash flow", "wallet", r, { go: ["fa", "cash"] });
const WC = (g, r) => p(g, "wc", "Working capital", "sync", r, { go: ["fa", "wc"] });
const FS = (g, r) => p(g, "statements", "Financial statements", "table", r, { go: ["reports", "statements"] });
const FINVIEW = (g, r) => p(g, "finview", "Financial overview", "grid", r, { go: ["overview"] });
const REPORTS = (r) => p("Report", "downloads", "Reports and downloads", "file", r, { go: ["reports", "mis"] });
const IMPACT = (r) => p("Report", "impact", "Impact", "trend", r, { go: ["impact"] });

export const WORKSPACES = {
  vcfo: {
    name: "Virtual CFO", line: "Daily finance work, cash, statements and approvals", cos: ["vardhan", "kaveri", "aanya"], roles: ["owner", "accountant", "reviewer"], land: "today",
    nav: [
      p("", "today", "Today", "grid", "oar", { go: ["exec"] }), p("", "inbox", "Inbox and posting", "file", "oar", soon("inbox")), WORK("oar"), REQ("oar"),
      CASH("Plan", "or"), WC("Plan", "or"),
      FINVIEW("Report", "or"), FS("Report", "or"), p("Report", "health", "Financial health", "shield", "or", { go: ["health"] }), p("Report", "close", "Month-end close", "check", "oar", soon("close")),
      REPORTS("oar"), IMPACT("or"), p("Report", "ask", "Ask FlowIQ", "spark", "or", soon("ask")),
    ],
  },
  bi: {
    name: "Business Intelligence", line: "Performance, profitability, costs and opportunities", cos: ["kaveri", "vardhan", "aanya"], roles: ["owner", "reviewer", "accountant"], land: "performance",
    nav: [
      FINVIEW("", "or"), p("", "performance", "Performance", "pulse", "or", { go: ["fa", "revenue"] }), p("", "forecast", "Forecast and plan", "trend", "or", soon("forecast")),
      p("", "opps", "Opportunities", "spark", "ora", { go: ["overview", "checks"] }), WORK("ora"), REQ("ora"),
      p("Analyse", "profit", "Profitability", "scale", "or", { go: ["fa", "profit"] }), p("Analyse", "expense", "Costs and expenses", "layers", "or", { go: ["fa", "expense"] }),
      p("Analyse", "costing", "Unit costing", "box", "or", soon("costing")), p("Analyse", "insights", "Management insights", "bolt", "or", { go: ["insights"] }),
      CASH("Analyse", "or"), WC("Analyse", "or"), FS("Analyse", "or"),
      REPORTS("ora"), IMPACT("or"), p("Build", "views", "New views", "sliders", "o", soon("views")),
    ],
  },
  aoa: {
    name: "AOA & RWA", line: "Dues, funds, vendors and utilities for housing societies", cos: ["aravali"], roles: ["owner", "accountant", "reviewer"], land: "society",
    nav: [
      p("", "society", "Society today", "building", "oar", { go: ["overview"] }), p("", "dues", "Dues and collections", "receipt", "oar", { area: "dues" }),
      p("", "inbox", "Bills inbox", "file", "oar", soon("inbox")), WORK("oar"), REQ("oar"),
      p("Manage", "budget", "Budget and reserves", "scale", "or", soon("budget")), p("Manage", "vendors", "Vendors", "wallet", "oar", { area: "vendors" }),
      p("Manage", "contracts", "Contracts and manpower", "users", "oar", { area: "contracts" }), p("Manage", "utilities", "Utilities", "bolt", "oar", { area: "utilities" }),
      p("Manage", "funds", "Funds and investments", "coin", "or", { area: "funds" }), p("Manage", "accounts", "Accounts", "table", "or", soon("accounts")),
      REPORTS("oar"), IMPACT("or"),
    ],
  },
  cpa: {
    name: "CPA & Advisory", line: "One practice, many client organisations", cos: ["vardhan", "kaveri", "aanya", "aravali", "alderbrook"], roles: ["owner", "reviewer", "accountant"], land: "work", coLabel: "Client",
    nav: [
      p("", "clients", "Clients", "users", "ora", soon("clients")), WORK("ora"), p("", "review", "Review queue", "checkc", "or", soon("review")),
      p("", "closeboard", "Close board", "list", "ora", soon("closeboard")), REQ("ora"),
      p("Client workspace", "inbox", "Inbox and posting", "file", "ora", soon("inbox")), p("Client workspace", "overview", "Client overview", "grid", "ora", { go: ["exec"] }),
      FS("Client workspace", "or"), CASH("Client workspace", "or"), WC("Client workspace", "or"), REPORTS("ora"),
    ],
  },
  audit: {
    name: "Internal Audit & Controls", line: "Checks, evidence and control testing", cos: ["vardhan", "kaveri", "aanya", "aravali"], roles: ["auditor", "owner"], land: "checks", coLabel: "Entity",
    nav: [
      p("", "control", "Control health", "shield", "uo", soon("control")), p("", "checks", "Checks by process", "layers", "uo", { go: ["overview", "checks"] }),
      p("", "tests", "Control testing", "checkc", "uo", soon("tests")), p("", "obs", "Observations", "alert", "uo", soon("obs")),
      p("", "rcm", "Risk and control matrix", "table", "uo", soon("rcm")), REQ("uo"),
      p("Evidence", "sources", "Data sources", "db", "uo", { go: ["settings", "sources"] }), p("Evidence", "sync", "Sync status", "sync", "uo", { go: ["settings", "sync"] }),
      REPORTS("uo"),
    ],
  },
};
const ADMIN = [
  p("Settings", "s-sources", "Data sources", "db", "o", { go: ["settings", "sources"] }), p("Settings", "s-sync", "Sync status", "sync", "o", { go: ["settings", "sync"] }),
  p("Settings", "s-config", "Financial configuration", "cog", "o", { go: ["settings", "config"] }), p("Settings", "s-access", "User and access", "users", "o", { go: ["settings", "access"] }),
];

export function navFor(ws, role) {
  const W = WORKSPACES[ws], c = ROLES[role]?.code;
  if (!W || !c) return [];
  const have = new Set(W.nav.map((n) => (n.go || []).join("/")));
  return W.nav.concat(ADMIN.filter((n) => !have.has(n.go.join("/")))).filter((n) => n.roles.includes(c));
}
// Clients that exist only inside one product and bring their own books, currency and checks (lib/us, components/cpa).
// They use the product's menu and roles; `add` puts their extra pages in it and `hide` leaves out pages written for Tally.
export const OWN_CLIENTS = {
  alderbrook: {
    ws: "cpa", name: "Alderbrook Workplace Interiors (US)", hide: ["s-sync", "s-config", "s-access"],
    add: [
      IMPACT("or"),
      p("Checks", "c-rec", "Receivables", "receipt", "or", { area: "rec" }), p("Checks", "c-pay", "Payables", "wallet", "or", { area: "pay" }),
      p("Checks", "c-gst", "Sales tax", "scale", "or", { area: "gst" }), p("Checks", "c-proc", "Purchasing", "cart", "or", { area: "proc" }),
      p("Checks", "c-tax", "1099s and contractors", "users", "or", { area: "tax" }), p("Checks", "c-inv", "Inventory", "box", "or", { area: "inv" }),
      p("Checks", "c-close", "Close and reporting", "report", "or", { area: "close" }), p("Checks", "c-ctl", "Fraud and controls", "shield", "or", { area: "ctl" }),
    ],
  },
};
export const ownClient = (co) => (Object.hasOwn(OWN_CLIENTS, co || "") ? OWN_CLIENTS[co] : null);
export function navForClient(co, role) {
  const C = ownClient(co), c = ROLES[role]?.code;
  const nav = navFor(C.ws, role).filter((n) => !C.hide.includes(n.id)), at = nav.findIndex((n) => n.group === "Settings"), add = C.add.filter((n) => n.roles.includes(c));
  return at < 0 ? nav.concat(add) : [...nav.slice(0, at), ...add, ...nav.slice(at)];
}
// Owners and finance managers follow links to any of the client's pages; a maker opens only what is in the menu.
export const ownAllowed = (nav, role, view, sec) => canApprove(role) || nav.some((n) => (n.area ? view === "area" && n.area === sec : n.go?.[0] === view && (n.go[1] || "") === (sec || "")));
// The page a role lands on: the product's own landing page, or the first page that is ready.
export function landingFor(ws, role) {
  const nav = navFor(ws, role);
  return nav.find((n) => n.id === WORKSPACES[ws].land) || nav.find((n) => !n.soon);
}
// Products that bring their own pages and, for now, have no roles: everyone who opens one sees all of it.
// To add roles later, give the product `roles` and a menu in WORKSPACES, or check the role inside its own screen.
export const STANDALONE = {
  dpdp: { name: "FlowIQ Privacy – DPDP Execution", line: "Notices, consent, rights requests, breach drill and evidence for the DPDP Act", cos: ["vardhan", "aanya", "kaveri", "aravali"] },
};
export const PRODUCTS = { ...WORKSPACES, ...STANDALONE };
export const isStandalone = (ws) => Object.hasOwn(STANDALONE, ws);
export const validPick = (x) => !!(x && (isStandalone(x.ws) || (Object.hasOwn(WORKSPACES, x.ws) && WORKSPACES[x.ws].roles.includes(x.role))));

// The menu item a view belongs to; undefined when the view is not in this role's menu.
export function itemFor(nav, view, sec, area) {
  if (view === "soon") return nav.find((n) => n.soon && n.id === sec);
  if (view === "area") return nav.find((n) => n.area === area) || nav.find((n) => n.go?.[0] === "overview") || nav.find((n) => n.go?.[0] === "hub");
  const same = nav.filter((n) => n.go?.[0] === view);
  const exact = same.find((n) => (n.go[1] || "") === (sec || ""));
  if (exact) return exact;
  if (view === "reports") return sec === "statements" ? undefined : same.find((n) => n.id === "downloads");
  return view === "fa" || view === "settings" ? undefined : same[0];
}

// Owners and finance managers may follow a link to a page outside the menu (a KPI opening its analysis); other roles stay in their menu.
export const allowed = (nav, role, view, sec, area) => !!itemFor(nav, view, sec, area) || (canApprove(role) && view !== "soon");
