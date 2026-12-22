"use client";
// The old dashboard address. Links to it keep working: /dashboard opens the product used last (or the product switch),
// /dashboard#fa/cash its Cash flow page, /dashboard#dpdp/requests DPDP Execution's Requests, ?demo=1 stays on.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { validPick } from "@/lib/workspaces";
import { NAV } from "@/lib/dpdp/model";
import { legacyPath, withDemo } from "@/lib/routes";

export default function OldDashboard() {
  const router = useRouter();
  useEffect(() => {
    const demo = new URLSearchParams(window.location.search).get("demo") === "1";
    let pick = null;
    try {
      const user = demo ? { id: "demo" } : JSON.parse(localStorage.getItem("flowiq:user") || "null");
      const x = user?.id && JSON.parse(localStorage.getItem(`flowiq:workspace:${user.id}`) || "null");
      if (validPick(x)) pick = x;
    } catch {}
    router.replace(withDemo(legacyPath(pick?.ws, pick?.role, window.location.hash, NAV)));
  }, [router]);
  return null;
}
