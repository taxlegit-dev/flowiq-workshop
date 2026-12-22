// Reads a public website (server only): up to MAX_PAGES pages, privacy and data-collection pages first.
// Addresses come from users, so every connection is checked: only public IP addresses, only ports 80 and 443, limited size and time.
import http from "node:http";
import https from "node:https";
import zlib from "node:zlib";
import { lookup as dnsLookup } from "node:dns";
import { BlockList, isIP } from "node:net";
import { parse } from "node-html-parser";

export const MAX_PAGES = 25;
const MAX_BYTES = 2e6, PAGE_MS = 12000, TOTAL_MS = 70000, AT_ONCE = 4, AGENT = "WebsiteReadinessCheck";
const UA = `Mozilla/5.0 (compatible; ${AGENT}/1.0)`;
export class SiteError extends Error {}

// ---- only public addresses
const no4 = new BlockList();
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]]) no4.addSubnet(a, n, "ipv4");
const yes6 = new BlockList(), no6 = new BlockList(); yes6.addSubnet("2000::", 3, "ipv6");
for (const [a, n] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]]) no6.addSubnet(a, n, "ipv6");
export function isPublic(ip) {
  const f = isIP(ip);
  if (f === 4) return !no4.check(ip, "ipv4");
  return f === 6 && yes6.check(ip, "ipv6") && !no6.check(ip, "ipv6");
}
// Used for the connection itself, so the address that was checked is the address that is called.
function safeLookup(host, opt, cb) {
  dnsLookup(host, { ...opt, all: true }, (err, list) => {
    if (err) return cb(err);
    if (!list.length || list.some((x) => !isPublic(x.address))) return cb(new SiteError("This address is not a public website."));
    return opt.all ? cb(null, list) : cb(null, list[0].address, list[0].family);
  });
}
function allowed(u) { return /^https?:$/.test(u.protocol) && !u.port && !u.username && !u.password && !isIP(u.hostname.replace(/^\[|\]$/g, "")) && u.hostname.includes("."); }

function once(u, ms) {
  return new Promise((ok, no) => {
    const req = (u.protocol === "https:" ? https : http).request(u, { lookup: safeLookup, headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8", "accept-language": "en-IN,en;q=0.9", "accept-encoding": "gzip, deflate, br" } });
    const t = setTimeout(() => req.destroy(new SiteError("The website took too long to reply.")), ms), end = (f, v) => { clearTimeout(t); f(v); };
    req.on("error", (e) => end(no, e));
    req.on("response", (res) => {
      const type = String(res.headers["content-type"] || ""), head = { status: res.statusCode, headers: res.headers, type };
      const skip = (res.statusCode >= 300 && res.statusCode < 400) || !/html|xml|text\/plain|^$/i.test(type);
      if (skip) { req.on("error", () => {}); res.destroy(); return end(ok, { ...head, body: "" }); }
      const enc = String(res.headers["content-encoding"] || "").toLowerCase(), z = enc === "br" ? zlib.createBrotliDecompress() : /gzip|deflate/.test(enc) ? zlib.createUnzip() : null;
      const out = z ? res.pipe(z) : res, parts = []; let n = 0, over = false;
      const done = () => { const b = Buffer.concat(parts), cs = (type.match(/charset=["']?([\w-]+)/i) || b.subarray(0, 2048).toString("latin1").match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1]; let s; try { s = new TextDecoder(cs || "utf-8").decode(b); } catch { s = new TextDecoder().decode(b); } end(ok, { ...head, body: s, over }); };
      out.on("data", (c) => { if (over) return; parts.push(c); n += c.length; if (n > MAX_BYTES) { over = true; done(); res.destroy(); } });   // counted after unzipping
      out.on("end", () => { if (!over) done(); }); res.on("error", (e) => { if (!over) end(no, e); }); if (z) z.on("error", (e) => { if (!over) end(no, e); });
      res.on("aborted", () => { if (!over) end(no, new SiteError("The website closed the connection.")); });
    });
    req.end();
  });
}
export async function get(url, ms = PAGE_MS) {
  let u = new URL(url);
  for (let i = 0; i < 6; i++) {
    if (!allowed(u)) throw new SiteError("This address is not a public website.");
    const r = await once(u, ms), to = r.status >= 300 && r.status < 400 && r.headers.location;
    if (!to) return { ...r, url: u.href };
    u = new URL(to, u);
  }
  throw new SiteError("The website redirects too many times.");
}

// ---- which pages matter
const bare = (h) => h.toLowerCase().replace(/^www\./, "");
export const sameSite = (host, base) => { const a = bare(host), b = bare(base); return a === b || a.endsWith(`.${b}`); };
const PRIV = /privacy|data[-_ ]?protection|dpdp|gdpr|grievance|cookie[-_ ]?(policy|notice)|गोपनीयता/i;
const RANK = [[PRIV, 100], [/consent|unsubscribe|delete[-_ ]?(my[-_ ]?)?(account|data)|data[-_ ]?request/i, 90], [/terms|conditions|legal|disclaimer/i, 70], [/contact|enquir|inquir|support|get[-_ ]?in[-_ ]?touch/i, 65], [/\b(sign[-_ ]?up|register|create[-_ ]?account|log[-_ ]?in|sign[-_ ]?in|admissions?|apply|book(ing)?|appointment|demo|quote)\b|\/registration\/?$/i, 60], [/checkout|cart|payment|donat|subscribe|newsletter/i, 55], [/career|jobs?\b/i, 50], [/refund|shipping|return|security/i, 40], [/about|faq|help/i, 35], [/kids|child|student|parent|school/i, 35], [/product|service|pricing|shop/i, 20]];
const kindOf = (s) => RANK.findIndex(([re]) => re.test(s));
export const rank = (url, text = "") => { let p; try { p = decodeURIComponent(new URL(url).pathname); } catch { p = url; } const depth = p.split("/").filter(Boolean).length; return Math.max(0, ...RANK.map(([re, v]) => (re.test(p) || re.test(text) ? v : 0))) - depth * 3 - (/blog|news|article|tag|category|\d{4}\/\d{2}/i.test(p) ? 25 : 0); };
const SKIP = /\.(jpe?g|png|gif|svg|webp|avif|ico|css|js|mjs|json|xml|zip|rar|mp[34]|mov|docx?|xlsx?|pptx?|woff2?|apk|dmg|exe)$/i;
export function tidy(href, base) {
  let u; try { u = new URL(href, base); } catch { return null; }
  if (!allowed(u) || SKIP.test(u.pathname)) return null;
  u.hash = ""; for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ref$|add-to-cart|sort|orderby|replytocom)/i.test(k)) u.searchParams.delete(k);
  if (u.href.length > 300) return null;
  return u.href;
}
const keyOf = (url) => { const u = new URL(url); return bare(u.host) + u.pathname.replace(/\/+$/, "").toLowerCase() + u.search; };

// robots.txt: the group for our own name, or the one for everyone. The longest matching rule decides.
export function robots(text) {
  const groups = []; let g = null, open = false; const maps = [];
  for (const line of String(text || "").split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2];
    if (k === "sitemap") maps.push(v);
    else if (k === "user-agent") { if (!open) { g = { who: [], rules: [] }; groups.push(g); open = true; } g.who.push(v.toLowerCase()); }
    else if ((k === "allow" || k === "disallow") && g) { open = false; if (v) g.rules.push([k === "allow", v]); }
    else open = false;
  }
  const mine = groups.filter((x) => x.who.includes(AGENT.toLowerCase())), rules = (mine.length ? mine : groups.filter((x) => x.who.includes("*"))).flatMap((x) => x.rules).slice(0, 500)
    .map(([ok, p]) => ({ ok, n: p.length, parts: p.replace(/\$$/, "").split("*"), end: p.endsWith("$") }));
  // Plain string steps, not a regular expression, so a hostile file cannot make matching slow.
  const hit = (r, path) => { let at = 0; for (let i = 0; i < r.parts.length; i++) { const s = r.parts[i], j = i ? path.indexOf(s, at) : path.startsWith(s) ? 0 : -1; if (j < 0) return false; at = j + s.length; } return !r.end || at === path.length || (r.parts.length > 1 && path.endsWith(r.parts.at(-1))); };
  return { maps, ok: (url) => { const u = new URL(url), path = u.pathname + u.search, h = rules.filter((r) => hit(r, path)).sort((a, b) => b.n - a.n || b.ok - a.ok)[0]; return !h || h.ok; } };
}

// ---- what a page shows
const TRACK = [[/googletagmanager\.com|\bgtm\.start/i, "Google Tag Manager"], [/google-analytics\.com|gtag\(|googletagmanager\.com\/gtag/i, "Google Analytics"], [/connect\.facebook\.net|fbq\(/i, "Meta Pixel"], [/doubleclick\.net|googleadservices|googlesyndication|adsbygoogle/i, "Google Ads"], [/clarity\.ms/i, "Microsoft Clarity"], [/hotjar/i, "Hotjar"], [/snap\.licdn\.com|linkedin_partner_id/i, "LinkedIn Insight"], [/analytics\.tiktok|ttq\.load/i, "TikTok Pixel"], [/static\.ads-twitter|twq\(/i, "X Pixel"], [/mixpanel/i, "Mixpanel"], [/segment\.(com|io)/i, "Segment"], [/moengage/i, "MoEngage"], [/clevertap|wzrkt/i, "CleverTap"], [/webengage/i, "WebEngage"], [/hs-scripts|hubspot/i, "HubSpot"], [/zoho\.(com|in)|salesiq|pagesense/i, "Zoho"], [/intercom/i, "Intercom"], [/tawk\.to/i, "Tawk.to chat"], [/crisp\.chat/i, "Crisp chat"], [/freshchat|freshworks/i, "Freshworks"], [/razorpay/i, "Razorpay"], [/cashfree/i, "Cashfree"], [/paytm/i, "Paytm"], [/payu(money|\.in)/i, "PayU"], [/js\.stripe\.com/i, "Stripe"], [/youtube(-nocookie)?\.com\/embed/i, "YouTube video"], [/google\.com\/maps/i, "Google Maps"], [/recaptcha/i, "Google reCAPTCHA"]];
const BANNER = /onetrust|cookiebot|cookieyes|cookie-law-info|termly|iubenda|usercentrics|osano|complianz|cookieconsent|cookie-?consent|cookie-?banner|cookie-?notice/i;
const squash = (s) => String(s || "").replace(/[ \t\f\v\u00a0]+/g, " ").replace(/ *\n\s*/g, "\n").trim();

export function readPage(html, url) {
  const root = parse(html, { comment: false, blockTextElements: { script: true, style: false, noscript: false, pre: true } });
  const at = (e, k) => String(e.getAttribute(k) || "").trim();
  const scripts = root.querySelectorAll("script"), code = scripts.map((s) => `${at(s, "src")} ${s.innerHTML.slice(0, 20000)}`).join("\n") + root.querySelectorAll("iframe,img").map((e) => at(e, "src")).filter((s) => /^(https?:)?\/\//.test(s)).join("\n");
  const trackers = TRACK.filter(([re]) => re.test(code)).map(([, n]) => n), banner = BANNER.test(code) || root.querySelectorAll("[id],[class]").some((e) => BANNER.test(`${at(e, "id")} ${at(e, "class")}`));
  const links = root.querySelectorAll("a[href]").map((a) => ({ href: at(a, "href"), text: squash(a.textContent).slice(0, 120) || at(a, "aria-label") }));
  const labels = Object.fromEntries(root.querySelectorAll("label[for]").map((l) => [at(l, "for"), squash(l.textContent)]));
  const insecure = [];
  const forms = root.querySelectorAll("form").slice(0, 8).map((f) => {
    const act = at(f, "action"); if (/^http:\/\//i.test(act)) insecure.push(act.slice(0, 200));
    const fields = f.querySelectorAll("input,select,textarea").filter((e) => !/^(hidden|submit|button|image|reset)$/i.test(at(e, "type"))).slice(0, 40).map((e) => {
      const type = at(e, "type").toLowerCase() || (/^input$/i.test(e.rawTagName) ? "text" : (e.rawTagName || "").toLowerCase()), near = e.closest("label"), name = labels[at(e, "id")] || (near && squash(near.textContent)) || at(e, "placeholder") || at(e, "aria-label") || at(e, "name");
      const tick = /checkbox|radio/.test(type) ? (e.hasAttribute("checked") ? ", already ticked" : ", not ticked") : "";
      return name ? `${name.replace(/\n/g, " ").slice(0, 240)} (${type}${e.hasAttribute("required") ? ", required" : ""}${tick})` : "";
    }).filter(Boolean);
    return { fields, notice: f.querySelectorAll("a[href]").some((a) => PRIV.test(`${at(a, "href")} ${a.textContent}`)), button: squash(f.querySelectorAll("button,input[type=submit]").map((b) => b.textContent || at(b, "value")).join(" / ")).replace(/\n/g, " ").slice(0, 80) };
  }).filter((f) => f.fields.length);
  const title = squash(root.querySelector("title")?.textContent).slice(0, 160), lang = at(root.querySelector("html") || root, "lang");
  root.querySelectorAll("script,style,noscript,svg,template,head").forEach((e) => e.remove());
  return { url, title, lang, text: squash(root.structuredText), forms, trackers, banner, links, insecure, scripts: scripts.length };
}

// ---- the crawl
async function sitemapUrls(list, base, fetcher, left) {
  const out = []; let queue = list.slice(0, 3), n = 0;
  while (queue.length && n++ < 5 && left() > 20000 && out.length < 3000) {
    const r = await fetcher(queue.shift(), 8000).catch(() => null); if (!r || r.status !== 200) continue;
    const locs = [...r.body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].slice(0, 3000).map((m) => m[1].replace(/&amp;/g, "&"));
    if (/<sitemapindex/i.test(r.body)) queue = queue.concat(locs.filter((l) => /^https?:/.test(l)).sort((a, b) => /page/i.test(b) - /page/i.test(a)).slice(0, 3)); else out.push(...locs);
  }
  return out.map((l) => tidy(l, base)).filter((l) => l && sameSite(new URL(l).hostname, new URL(base).hostname));
}

export async function crawl(start, { fetcher = get, onPage = () => {} } = {}) {
  const t0 = Date.now(), left = () => TOTAL_MS - (Date.now() - t0);
  let first;
  try { first = await fetcher(start); } catch (e) {
    if (e instanceof SiteError) throw e;
    if (!/^https:/.test(start)) throw new SiteError(e.code === "ENOTFOUND" ? "We could not find this website. Check the address." : "We could not open this website.");
    try { first = await fetcher(start.replace(/^https:/, "http:")); } catch (x) { throw x instanceof SiteError ? x : new SiteError(x.code === "ENOTFOUND" ? "We could not find this website. Check the address." : "We could not open this website. Check the address and that the site is online."); }
  }
  if ([401, 403, 429, 503].includes(first.status)) throw new SiteError("This website blocks automated checks, so we could not read it.");
  if (first.status !== 200 || !/html|^$/i.test(first.type)) throw new SiteError("We could not read this page. Enter the address of your homepage.");
  const base = first.url, host = new URL(base).hostname, rb = robots(await fetcher(new URL("/robots.txt", base).href, 8000).then((r) => (r.status === 200 && !/html/i.test(r.type) ? r.body : ""), () => ""));
  if (!rb.ok(base)) throw new SiteError("This website's robots.txt asks automated tools not to read it, so we stopped.");

  const pages = [], failed = [], blocked = [], seen = new Set(), queue = []; let external = 0, found = 0;
  const add = (href, text, from) => {
    const u = tidy(href, from); if (!u) return;
    const k = keyOf(u); if (seen.has(k)) return;
    const home = sameSite(new URL(u).hostname, host);
    if (!home && !(/privacy|data protection|गोपनीयता/i.test(text || "") && external < 2)) return;   // a policy hosted elsewhere still counts
    seen.add(k); found++;
    if (/\.pdf$/i.test(new URL(u).pathname)) { if (PRIV.test(`${u} ${text}`)) failed.push(`${u} (PDF, not read)`); return; }
    if (home && !rb.ok(u)) { if (PRIV.test(u)) blocked.push(u); return; }
    if (!home) external++;
    queue.push({ u, home, s: rank(u, text), k: kindOf(`${new URL(u).pathname} ${text || ""}`) });
  };
  const take = (r, home = true) => {
    const p = readPage(r.body, r.url); p.home = home; p.over = !!r.over; p.cookies = [].concat(r.headers["set-cookie"] || []).map((c) => c.split("=")[0].trim().slice(0, 60));
    seen.add(keyOf(r.url)); if (pages.some((x) => x.text === p.text)) return;   // the same page under another address
    pages.push(p); if (home) p.links.forEach((l) => add(l.href, l.text, r.url)); onPage(pages.length);
  };
  seen.add(keyOf(base)); take(first);
  (await sitemapUrls(rb.maps.length ? rb.maps : [new URL("/sitemap.xml", base).href], base, fetcher, left)).forEach((u) => add(u, "", base));
  if (!queue.some((q) => PRIV.test(q.u))) ["/privacy-policy", "/privacy"].forEach((p) => add(p, "", base));

  const dirs = {}, kinds = {}; let slow = 0;
  const next = () => {
    queue.sort((a, b) => b.s - a.s);
    while (queue.length) {   // a few pages of each kind are enough; privacy pages get more room
      const q = queue.shift(), d = new URL(q.u).pathname.split("/").slice(0, -1).join("/") || "/"; if (q.again) return q;
      if (slow >= 6 && q.s < 50) continue;   // a struggling website is asked only for the pages that matter
      if ((kinds[q.k] || 0) >= (q.k === 0 ? 8 : q.k < 0 ? MAX_PAGES : 4) || (q.s < 35 && d !== "/" && (dirs[d] || 0) >= 3)) continue;
      kinds[q.k] = (kinds[q.k] || 0) + 1; dirs[d] = (dirs[d] || 0) + 1; return q;
    }
    return null;
  };
  let busy = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async (_, lane) => {
    while (pages.length + busy < MAX_PAGES && left() > 1000) {
      if (lane > 0 && slow >= 2) return;   // the website is slow or limits us: carry on one page at a time
      const q = next();
      if (!q) { if (!busy) return; await new Promise((r) => setTimeout(r, 50)); continue; }
      busy++;
      try {
        const r = await fetcher(q.u, Math.min(PAGE_MS, left()));
        const home = sameSite(new URL(r.url).hostname, host);
        if (r.status === 200 && /html|^$/i.test(r.type) && (home || !q.home) && !(r.url !== q.u && pages.some((p) => keyOf(p.url) === keyOf(r.url)))) take(r, q.home);
        else if (r.status !== 404 && r.status !== 410 && r.status !== 200 && q.s >= 35) failed.push(q.u);
      } catch {
        slow++;
        if (q.s >= 50 && !q.again) queue.push({ ...q, again: true, s: q.s - 10 }); else if (q.s >= 35) failed.push(q.u);
      }
      busy--;
    }
  }));
  const own = pages.filter((p) => p.home), words = own.reduce((t, p) => t + p.text.length, 0);
  if (words < 400) throw new SiteError("This website has too little text we can read. It may show its content only through JavaScript.");
  return {
    url: base, host: bare(host), pages, failed: failed.slice(0, 10), blocked: blocked.slice(0, 10), found: found + 1, thin: own.filter((p) => p.text.length < 200 && p.scripts > 2).map((p) => p.url),
    facts: { trackers: [...new Set(pages.filter((p) => p.home).flatMap((p) => p.trackers))], banner: own.some((p) => p.banner), cookies: [...new Set(own.flatMap((p) => p.cookies))].slice(0, 20), insecure: [...new Set(own.flatMap((p) => [...(p.url.startsWith("http:") ? [p.url] : []), ...p.insecure]))].slice(0, 20), forms: own.reduce((t, p) => t + p.forms.length, 0) },
  };
}

// ---- pages -> the text the AI reads. Menus and footers repeated on every page are sent once; the size is limited so the price stays low.
const tokens = (s) => { let n = 0; for (let i = 0; i < s.length; i++) n += s.charCodeAt(i) < 128 ? 0.29 : 0.9; return n; };
export function blocks(site, budget = 60000) {
  const seen = new Set(), cut = []; let left = budget;
  const list = [...site.pages].sort((a, b) => (PRIV.test(b.url + b.title) ? 1 : 0) - (PRIV.test(a.url + a.title) ? 1 : 0) || (b.url === site.url) - (a.url === site.url) || rank(b.url, b.title) - rank(a.url, a.title));
  const out = list.map((p) => {
    const priv = PRIV.test(p.url + p.title) || /terms|legal/i.test(p.url), lines = p.text.split("\n").filter((l) => { const k = l.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    const forms = p.forms.map((f, i) => `Form ${i + 1}${f.button ? ` [${f.button}]` : ""}: ${f.fields.join("; ")}. Link to a privacy page inside the form: ${f.notice ? "yes" : "no"}.`).join("\n");
    let room = Math.max(0, Math.min(left - tokens(forms) - 80, priv ? 16000 : 2500)), body = "", short = p.over;
    for (const l of lines) { const t = tokens(l) + 1; if (t > room) { short = true; break; } body += `${l}\n`; room -= t; }
    if (short) cut.push(p.url);
    const block = `${p.title}\n${forms}\n${body}`.replace(/<\/?\s*(page|facts)\b/gi, "("); left -= tokens(block) + 60;
    return { url: p.url, title: p.title, block };
  });
  return { pages: out.filter((p) => p.block.trim()), cut };
}
