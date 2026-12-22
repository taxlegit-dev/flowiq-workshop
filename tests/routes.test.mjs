// Addresses (lib/routes.js): every menu page has one address, the address opens that page again, old links land
// on the same page, and the sign-in page only follows addresses inside the app.
import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS, ROLES, WORKSPACES, landingFor, navFor } from "../lib/workspaces.js";
import { NAV } from "../lib/dpdp/model.js";
import { AREA, DPDP_SITE, SLUG, dpdpMode, dpdpPage, dpdpPath, legacyPath, loginFor, menuOf, parsePage, parsePath, pathFor, productPath, roleFor, safeNext, slug, wsOf } from "../lib/routes.js";

const segs = (p) => p.split("/").filter(Boolean);
const stateOf = (n) => (n.soon ? { view: "soon", sec: n.id, area: null } : n.area ? { view: "area", sec: "", area: n.area } : { view: n.go[0], sec: n.go[1] || "", area: null });
const FIRST = { fa: "revenue", reports: "statements", settings: "sources" };
const key = (s) => `${s.view}/${s.view === "area" ? s.area : s.sec || FIRST[s.view] || ""}`;

test("one address per product, and one name per product", () => {
  assert.deepEqual(Object.keys(SLUG).sort(), Object.keys(PRODUCTS).sort());
  assert.equal(new Set(Object.values(SLUG)).size, Object.keys(SLUG).length);
  assert.equal(PRODUCTS.vcfo.name, "CFO Dashboard");
  assert.equal(PRODUCTS.dpdp.name, "DPDP Execution");
  assert.equal(wsOf("cfo"), "vcfo"); assert.equal(wsOf("vcfo"), "vcfo"); assert.equal(wsOf("dashboard"), null); assert.equal(wsOf("__proto__"), null);
});

test("menu pages have distinct addresses in each product", () => {
  for (const ws of Object.keys(WORKSPACES)) {
    const names = menuOf(ws).map((n) => slug(n.label));
    assert.equal(new Set(names).size, names.length, `${ws}: ${names}`);
    assert.ok(names.every((x) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(x)), ws);
  }
});

test("every menu page opens from its address, for every role", () => {
  for (const ws of Object.keys(WORKSPACES)) for (const role of WORKSPACES[ws].roles) {
    const nav = navFor(ws, role), land = landingFor(ws, role);
    for (const n of nav) {
      const p = pathFor(ws, nav, land, ...Object.values(stateOf(n)));
      assert.ok(p.startsWith(productPath(ws)), p);
      const at = parsePath(p), st = parsePage(ws, at.segs);
      assert.equal(at.ws, ws);
      if (n.id === land.id) assert.deepEqual(st, { land: true }, `${ws} ${role} ${n.id}`);
      else assert.equal(key(st), key(stateOf(n)), `${ws} ${role} ${n.id} -> ${p}`);
    }
    assert.equal(pathFor(ws, nav, land, ...Object.values(stateOf(land))), productPath(ws));
  }
});

test("pages reached from links have addresses that open them again", () => {
  const views = [["exec", ""], ["hub", ""], ["fa", "revenue"], ["fa", "profit"], ["fa", "expense"], ["fa", "cash"], ["fa", "wc"], ["health", ""], ["insights", ""], ["overview", ""], ["overview", "checks"], ["impact", ""],
    ["reports", "statements"], ["reports", "mis"], ["reports", "actionable"], ["reports", "impact"], ["reports", "builder"], ["settings", "sources"], ["settings", "sync"], ["settings", "config"], ["settings", "access"]];
  for (const ws of ["vcfo", "bi", "aoa", "audit"]) for (const role of WORKSPACES[ws].roles) {
    const nav = navFor(ws, role), land = landingFor(ws, role);
    for (const [v, s] of views) {
      const p = pathFor(ws, nav, land, v, s, null), st = parsePage(ws, parsePath(p).segs);
      assert.ok(st, `${ws} ${v}/${s} -> ${p}`);
      assert.equal(st.land ? key(stateOf(land)) : key(st), key({ view: v, sec: s }), `${ws} ${role} ${v}/${s} -> ${p}`);
    }
    for (const a of Object.keys(AREA)) {
      const p = pathFor(ws, nav, land, "area", "", a), st = parsePage(ws, parsePath(p).segs);
      assert.equal(st.land ? land.area : st.area, a, `${ws} area ${a} -> ${p}`);
    }
  }
  assert.equal(pathFor("vcfo", navFor("vcfo", "owner"), landingFor("vcfo", "owner"), "fa", "", null), "/cfo/performance");
  assert.equal(pathFor("vcfo", navFor("vcfo", "owner"), landingFor("vcfo", "owner"), "fa", "cash", null), "/cfo/cash-flow");
  assert.equal(pathFor("aoa", navFor("aoa", "owner"), landingFor("aoa", "owner"), "area", "", "vendors"), "/aoa/vendors");
  assert.equal(pathFor("vcfo", navFor("vcfo", "owner"), landingFor("vcfo", "owner"), "area", "", "rec"), "/cfo/checks/receivables");
});

test("addresses that name no page are refused", () => {
  assert.equal(parsePage("vcfo", ["nothing"]), null);
  assert.equal(parsePage("vcfo", ["checks", "nothing"]), null);
  assert.equal(parsePage("vcfo", ["cash-flow", "extra"]), null);
  assert.deepEqual(parsePage("vcfo", []), { land: true });
  assert.equal(parsePath("/products").products, true);
  assert.equal(parsePath("/login"), null);
  assert.equal(parsePath("/dashboard"), null);
});

test("DPDP Execution: each menu page has its own address", () => {
  const seen = new Set();
  for (const n of NAV) {
    const p = dpdpPath(NAV, n.id);
    assert.ok(!seen.has(p), p); seen.add(p);
    assert.equal(dpdpPage(NAV, parsePath(p).segs), n.id, p);
  }
  assert.equal(dpdpPath(NAV, "all"), "/dpdp/dashboard");
  assert.equal(dpdpPath(NAV, "people"), "/dpdp/people-and-data");
  assert.equal(dpdpPage(NAV, ["nothing"]), null);
  assert.equal(dpdpPage(NAV, []), null);
});

test("DPDP opens on two options, with the readiness check at its own address", () => {
  assert.deepEqual(dpdpMode(NAV, []), { mode: "choose" });
  assert.deepEqual(dpdpMode(NAV, ["readiness"]), { mode: "site" });
  assert.equal(DPDP_SITE, "/dpdp/readiness");
  assert.deepEqual(dpdpMode(NAV, ["dashboard"]), { mode: "board", page: "all" });
  assert.deepEqual(dpdpMode(NAV, ["website-check"]), { mode: "board", page: "site" });
  assert.equal(dpdpMode(NAV, ["nothing"]), null);
  for (const n of NAV) assert.notEqual(dpdpPath(NAV, n.id), DPDP_SITE);
});

test("old dashboard links open the same page at its new address", () => {
  assert.equal(legacyPath("vcfo", "owner", "#fa/cash", NAV), "/cfo/cash-flow");
  assert.equal(legacyPath("vcfo", "owner", "", NAV), "/cfo");
  assert.equal(legacyPath("vcfo", "owner", "#exec", NAV), "/cfo");
  assert.equal(legacyPath("bi", "owner", "#fa/profit", NAV), "/bi/profitability");
  assert.equal(legacyPath("aoa", "owner", "#area/dues", NAV), "/aoa/dues-and-collections");
  assert.equal(legacyPath("vcfo", "owner", "#insights/gm-thin", NAV), "/cfo/management-insights");
  assert.equal(legacyPath("vcfo", "owner", "#dpdp/requests", NAV), "/dpdp/requests");
  assert.equal(legacyPath(null, null, "", NAV), "/products");
  assert.equal(legacyPath("dpdp", null, "", NAV), "/dpdp");
});

test("roles when a product is opened by its address", () => {
  assert.equal(roleFor("dpdp", { ws: "vcfo", role: "owner" }), null);
  assert.equal(roleFor("audit", { ws: "vcfo", role: "accountant" }), "auditor");
  assert.equal(roleFor("bi", { ws: "vcfo", role: "accountant" }), "accountant");
  assert.equal(roleFor("bi", { ws: "vcfo", role: "accountant", roles: { bi: "reviewer" } }), "reviewer");
  assert.equal(roleFor("vcfo", null), "owner");
  for (const ws of Object.keys(WORKSPACES)) for (const r of Object.keys(ROLES)) assert.ok(WORKSPACES[ws].roles.includes(roleFor(ws, { ws: "x", role: r })));
});

test("sign-in comes back only to a page of the product being opened", () => {
  assert.equal(loginFor("/dpdp"), "/login?product=dpdp");
  assert.equal(loginFor("/cfo/cash-flow"), "/login?product=cfo&next=%2Fcfo%2Fcash-flow");
  assert.equal(loginFor("/products"), "/login");
  assert.equal(safeNext("/cfo/cash-flow", "vcfo"), "/cfo/cash-flow");
  assert.equal(safeNext("/bi", "vcfo"), null);
  assert.equal(safeNext("//evil.example/cfo", "vcfo"), null);
  assert.equal(safeNext("https://evil.example/cfo", "vcfo"), null);
  assert.equal(safeNext(null, "vcfo"), null);
});
