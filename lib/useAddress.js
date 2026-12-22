"use client";
// Keeps the browser's address in step with the page on screen, and tells the screen when Back or Forward changes it.
// path: the address of what is on screen, or null while nothing is settled. The first settled address replaces the
// entry the browser opened (so a non-canonical or old address is not kept); every later move adds an entry, so Back works.
// onBack(pathname) runs on Back and Forward; it returns false when it cannot show that address, which is then put back.
import { useEffect, useRef } from "react";
import { withDemo } from "./routes.js";

export function useAddress(path, onBack) {
  const was = useRef(null), back = useRef(onBack), now = useRef(path);
  back.current = onBack; now.current = path;
  useEffect(() => {
    if (!path) { was.current = null; return; }
    const want = withDemo(path);
    if (window.location.pathname + window.location.search !== want) window.history[was.current ? "pushState" : "replaceState"](null, "", want);
    was.current = path;
  }, [path]);
  useEffect(() => {
    const on = () => {
      if (back.current?.(window.location.pathname) === false && now.current) window.history.replaceState(null, "", withDemo(now.current));
    };
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
}

// Move to an address now (used when the screen changes before its page is settled, e.g. opening another product).
export const goTo = (path, replace = false) => window.history[replace ? "replaceState" : "pushState"](null, "", withDemo(path));
