// Every product address: /cfo, /bi, /dpdp, /aoa, /cpa, /audit and their pages (/cfo/cash-flow, /dpdp/readiness, /dpdp/do-next ...).
// Checked here on the server so an address that names no page answers "page not found"; the screen itself is
// components/ws/Workspace.js, which reads the same address in the browser (lib/routes.js keeps both in step).
import { notFound, permanentRedirect } from "next/navigation";
import Workspace from "@/components/ws/Workspace";
import { PRODUCTS } from "@/lib/workspaces";
import { NAV } from "@/lib/dpdp/model";
import { SLUG, dpdpMode, parsePage, wsOf } from "@/lib/routes";

async function productOf(params) {
  const { product, page = [] } = await params;
  const path = `/${[product, ...page].join("/")}`;
  if (path !== path.toLowerCase()) permanentRedirect(path.toLowerCase());   // /CFO -> /cfo, /BI/Profitability -> /bi/profitability
  const ws = wsOf(product);
  if (!ws) notFound();
  if (SLUG[ws] !== product) permanentRedirect(`/${[SLUG[ws], ...page].join("/")}`);   // /vcfo -> /cfo
  if (!(ws === "dpdp" ? dpdpMode(NAV, page) : parsePage(ws, page))) notFound();
  return ws;
}

export async function generateMetadata({ params }) {
  const ws = await productOf(params);
  return { title: `${PRODUCTS[ws].name} · FlowIQ` };
}

export default async function ProductPage({ params }) {
  await productOf(params);
  return <Workspace />;
}
