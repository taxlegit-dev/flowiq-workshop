// Addresses of the app. Each product has its own address (/cfo, /bi, /dpdp, /aoa, /cpa, /audit) and each page inside it
// is named after its menu item in lowercase with hyphens (/cfo/cash-flow). Pages reached from a link rather than the menu
// have a fixed name below. A product's landing page for the role is the product address itself.
// Used by the pages on the server (to answer "not found") and by the screens in the browser, so both agree.
import { PRODUCTS, ROLES, WORKSPACES, OWN_CLIENTS, isStandalone, landingFor, navFor } from "./workspaces.js";

// Product key (as in lib/workspaces.js and saved records) -> address.
export const SLUG = { vcfo: "cfo", bi: "bi", dpdp: "dpdp", aoa: "aoa", cpa: "cpa", audit: "audit" };
const KEY = Object.fromEntries(Object.entries(SLUG).map(([k, s]) => [s, k]));
// The product an address name or a product key stands for: "cfo" or "vcfo" -> "vcfo".
export const wsOf = (x) => (Object.hasOwn(KEY, x || "") ? KEY[x] : Object.hasOwn(SLUG, x || "") ? x : null);
export const productPath = (ws) => `/${SLUG[ws]}`;

// "Costs and expenses" -> "costs-and-expenses", "People & data" -> "people-and-data".
export const slug = (label) => String(label).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Pages reached from a link rather than the menu: [address, view, section].
const FIXED = [
  ["executive-overview", "exec", ""], ["my-work", "hub", ""],
  ["performance", "fa", "revenue"], ["profitability", "fa", "profit"], ["costs-and-expenses", "fa", "expense"], ["cash-flow", "fa", "cash"], ["working-capital", "fa", "wc"],
  ["financial-health", "health", ""], ["management-insights", "insights", ""], ["financial-overview", "overview", ""], ["checks-by-process", "overview", "checks"], ["impact", "impact", ""],
  ["financial-statements", "reports", "statements"], ["reports-and-downloads", "reports", "mis"], ["reports/actionable-reports", "reports", "actionable"], ["reports/impact-reports", "reports", "impact"],
  ["reports/report-builder", "reports", "builder"], ["reports/bank-reconciliation", "reports", "rec"], ["reports/adjusting-entries", "reports", "aje"],
  ["data-sources", "settings", "sources"], ["sync-status", "settings", "sync"], ["financial-configuration", "settings", "config"], ["user-and-access", "settings", "access"],
];
// One business area's checks: /<product>/checks/<name>. The same area id has the same name in every company.
export const AREA = {
  rec: "receivables", pay: "payables", gst: "gst", proc: "procurement", tax: "tax", inv: "inventory", close: "close-and-reporting", mkt: "marketplace", more: "more-checks",
  ctl: "fraud-and-controls", dues: "member-dues", billing: "billing", vendors: "vendors", contracts: "contracts", utilities: "utilities", funds: "funds", compliance: "compliance",
};
const AREA_ID = Object.fromEntries(Object.entries(AREA).map(([k, v]) => [v, k]));
// A section left empty means the view's first tab.
const FIRST = { fa: "revenue", reports: "statements", settings: "sources" };
const norm = (view, sec) => (sec || FIRST[view] || "");

// Every menu item of a product, for every role (and, in CPA & Advisory, the pages its own clients add).
export function menuOf(ws) {
  if (!Object.hasOwn(WORKSPACES, ws)) return [];
  const seen = new Set(), out = [];
  const all = Object.keys(ROLES).flatMap((r) => navFor(ws, r)).concat(Object.values(OWN_CLIENTS).filter((c) => c.ws === ws).flatMap((c) => c.add));
  for (const n of all) if (!seen.has(n.id)) { seen.add(n.id); out.push(n); }
  return out;
}
const same = (n, view, sec, area) =>
  view === "soon" ? !!n.soon && n.id === sec : view === "area" ? n.area === area : !!n.go && n.go[0] === view && norm(view, n.go[1]) === norm(view, sec);

// The address of a page. nav: the menu of the role on screen; land: its landing item (its address is the product's).
export function pathFor(ws, nav, land, view, sec, area) {
  const base = productPath(ws), item = nav.find((n) => same(n, view, sec, area));
  if (item && land && item.id === land.id) return base;
  if (item) return `${base}/${slug(item.label)}`;
  if (land && same(land, view, sec, area)) return base;
  if (view === "area") return Object.hasOwn(AREA, area || "") ? `${base}/checks/${AREA[area]}` : base;
  const f = FIXED.find(([, v, s]) => v === view && s === norm(view, sec));
  return f ? `${base}/${f[0]}` : base;
}

// The page an address names in a product (Tally products and CPA & Advisory), for any role:
// { land: true } for the product address, { view, sec, area } for a page, null when there is no such page.
export function parsePage(ws, segs) {
  const p = (segs || []).join("/");
  if (!p) return { land: true };
  if (!Object.hasOwn(WORKSPACES, ws)) return null;
  const item = menuOf(ws).find((n) => slug(n.label) === p);
  if (item) return item.soon ? { view: "soon", sec: item.id, area: null } : item.area ? { view: "area", sec: "", area: item.area } : { view: item.go[0], sec: item.go[1] || "", area: null };
  if (segs.length === 2 && segs[0] === "checks" && Object.hasOwn(AREA_ID, segs[1])) return { view: "area", sec: "", area: AREA_ID[segs[1]] };
  const f = FIXED.find(([a]) => a === p);
  return f ? { view: f[1], sec: f[2], area: null } : null;
}

// DPDP Execution opens on two options at /dpdp: its dashboard (/dpdp/dashboard and the dashboard's menu pages,
// from lib/dpdp/model.js NAV) or the Website DPDP Readiness Assessment (/dpdp/readiness).
export const DPDP_SITE = "/dpdp/readiness";
export const dpdpPath = (nav, id) => { const n = nav.find((x) => x.id === id); return !n || id === "all" ? "/dpdp/dashboard" : `/dpdp/${slug(n.label)}`; };
export const dpdpPage = (nav, segs) => { const p = (segs || []).join("/"); return p === "dashboard" ? "all" : (p && nav.find((x) => x.id !== "all" && slug(x.label) === p)?.id) || null; };
// What a DPDP address shows: "choose" (the two options), "site" (the readiness assessment) or "board" with its page; null for no page.
export const dpdpMode = (nav, segs) => { const p = (segs || []).join("/"); if (!p) return { mode: "choose" }; if (`/dpdp/${p}` === DPDP_SITE) return { mode: "site" }; const page = dpdpPage(nav, segs); return page ? { mode: "board", page } : null; };

// Where an address points: { ws, segs } for a product, { products: true } for the product switch, null for anything else.
export function parsePath(pathname) {
  const segs = String(pathname || "").split("/").filter(Boolean);
  if (segs.length === 1 && segs[0] === "products") return { products: true };
  const ws = Object.hasOwn(KEY, segs[0] || "") ? KEY[segs[0]] : null;
  return ws ? { ws, segs: segs.slice(1) } : null;
}

// The role a product opens with: the one last used in it, else the one in use now if the product has it, else its first.
export function roleFor(ws, was) {
  if (isStandalone(ws) || !Object.hasOwn(WORKSPACES, ws)) return null;
  const rs = WORKSPACES[ws].roles, mine = was?.roles?.[ws];
  return rs.includes(mine) ? mine : was?.ws === ws && rs.includes(was.role) ? was.role : rs.includes(was?.role) ? was.role : rs[0];
}

// Sign-in page for someone who is signed out at an address: back to the same page afterwards.
export function loginFor(pathname) {
  const r = parsePath(pathname);
  if (!r?.ws) return "/login";
  const home = productPath(r.ws);
  return `/login?product=${SLUG[r.ws]}${pathname !== home ? `&next=${encodeURIComponent(pathname)}` : ""}`;
}
// A "next" address from the sign-in page is used only if it is a page of the product being opened.
export const safeNext = (next, ws) => (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && parsePath(next)?.ws === ws ? next : null);

// Old dashboard links (/dashboard#fa/cash, #area/rec, #dpdp/requests) for a product and role.
export function legacyPath(ws, role, hash, dpdpNav) {
  const [view = "", sec = ""] = String(hash || "").replace(/^#/, "").split("/");
  if (view === "dpdp") { const n = dpdpNav?.find((x) => x.id === sec); return n ? dpdpPath(dpdpNav, n.id) : "/dpdp"; }
  if (!ws || !Object.hasOwn(PRODUCTS, ws)) return "/products";
  if (isStandalone(ws) || !view) return productPath(ws);
  const nav = navFor(ws, role), land = landingFor(ws, role);
  if (view === "soon") return productPath(ws);
  if (view === "area") return pathFor(ws, nav, land, "area", "", sec);
  if (view === "insights") return pathFor(ws, nav, land, "insights", "", null);
  return pathFor(ws, nav, land, view, sec, null);
}

// Keep rehearsal mode (?demo=1) on every address the app moves to.
export const withDemo = (path) => (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("demo") === "1" ? `${path}?demo=1` : path);
