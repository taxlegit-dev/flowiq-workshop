// The companies a user can pick. Each one's data is loaded only when it is selected,
// and kept apart: its own findings, use cases, actions and report downloads.
// `books` holds the ledger-level figures (statements, balances, check status) for the same books date.
import list from "./companies/index.json";
import vardhan from "./seed.json";
import { OWN_CLIENTS } from "./workspaces.js";

export const COMPANIES = list;
export const DEFAULT_COMPANY = "vardhan";
// Ready-made checks: 41 for businesses + 25 for housing societies. Kept as a number so the sign-in page does not load
// the full lists; tests/checks.test.mjs fails if the lists change and this does not.
export const READY_CHECKS = 66;

const loaders = {
  vardhan: async () => vardhan,
  kaveri: () => import("./companies/kaveri.json").then((m) => m.default),
  aanya: () => import("./companies/aanya.json").then((m) => m.default),
  aravali: () => import("./companies/aravali.json").then((m) => m.default),
};
const books = {
  vardhan: () => import("./companies/books/vardhan.json").then((m) => m.default),
  kaveri: () => import("./companies/books/kaveri.json").then((m) => m.default),
  aanya: () => import("./companies/books/aanya.json").then((m) => m.default),
  aravali: () => import("./companies/books/aravali.json").then((m) => m.default),
};

export const companyMeta = (key) => list.find((c) => c.key === key) || (Object.hasOwn(OWN_CLIENTS, key || "") ? { key, name: OWN_CLIENTS[key].name, downloads: [] } : list[0]);

export async function loadCompany(key) {
  const k = loaders[key] ? key : DEFAULT_COMPANY;
  const [data, b] = await Promise.all([loaders[k](), books[k]()]);
  return { key: k, data, books: b };
}

// Report files built by the FlowIQ Automation pipeline (report_center.py): served from /public/reports/<company>/.
export const reportUrl = (key, filename) => `/reports/${key}/${encodeURIComponent(filename)}`;
