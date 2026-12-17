// FlowIQ Privacy: the website check. Reads a page and its privacy policy and tests them against the DPDP duties that can be seen from outside.
const SIG = [
 ["Google Analytics","analytics",/googletagmanager\.com\/gtag|google-analytics\.com|gtag\(\s*['"]config/i],
 ["Google Tag Manager","analytics",/googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}/],
 ["Meta Pixel","marketing",/connect\.facebook\.net|fbq\(/],
 ["LinkedIn Insight","marketing",/snap\.licdn\.com|_linkedin_partner_id/],
 ["Google Ads","marketing",/googleadservices|googlesyndication|['"]AW-\d+/],
 ["TikTok Pixel","marketing",/analytics\.tiktok\.com/],
 ["X (Twitter) pixel","marketing",/static\.ads-twitter\.com/],
 ["Hotjar","session",/hotjar\.com/],
 ["Microsoft Clarity","session",/clarity\.ms/],
 ["FullStory","session",/fullstory\.com/],
 ["Razorpay","payment",/razorpay\.com/],["PayU","payment",/payu\.in/],["Cashfree","payment",/cashfree\.com/],["CCAvenue","payment",/ccavenue\.com/],["Paytm","payment",/paytm\.(in|com)/],["PhonePe","payment",/phonepe\.com/],["Stripe","payment",/js\.stripe\.com/],
 ["Tawk.to","chat",/tawk\.to/],["Zoho SalesIQ","chat",/salesiq\.zoho/],["Intercom","chat",/widget\.intercom\.io|intercomcdn/],["Freshchat","chat",/freshchat|wchat\.freshworks/],["Crisp","chat",/client\.crisp\.chat/],["WhatsApp","chat",/wa\.me\/|api\.whatsapp\.com|chat\.whatsapp\.com/],
 ["CookieYes","cmp",/cookieyes/i],["OneTrust","cmp",/onetrust|cookielaw\.org/i],["Cookiebot","cmp",/cookiebot/i],["Osano","cmp",/osano\.com/i],["Termly","cmp",/termly\.io/i],["iubenda","cmp",/iubenda/i],["Complianz","cmp",/complianz/i],["Klaro","cmp",/klaro/i],
 ["Google Forms","forms",/docs\.google\.com\/forms/],["Typeform","forms",/typeform\.com/],["Mailchimp","email",/list-manage\.com|chimpstatic|mailchimp\.com/],["HubSpot","forms",/hs-scripts|hsforms|js\.hs-analytics/],["Zoho Forms","forms",/forms\.zohopublic/],
 ["YouTube","video",/youtube\.com\/embed|youtube-nocookie/],["Google Maps","maps",/maps\.google|google\.com\/maps/],["reCAPTCHA","security",/recaptcha/]];
const INDIA = /Razorpay|PayU|Cashfree|CCAvenue|Paytm|PhonePe|Zoho/;
const TRACK_COOKIE = /^(_ga|_gid|_gat|_fbp|_fbc|_gcl|_hj|_clck|_clsk|li_|_li|_tt|__hs|hubspotutk|_uet|IDE|test_cookie)/;
const FIELD = [["name",/(^|_|\b)(full_?name|name|fname|first_?name|last_?name|proprietor)\b/i],["email",/e-?mail/i],["phone",/mobile|phone|\btel\b|whatsapp/i],["address",/address|pincode|pin_?code|\bcity\b/i],["date of birth",/\bdob\b|birth/i],["PAN",/\bpan\b/i],["Aadhaar",/aadha?ar|\buid\b/i],["GSTIN",/gst/i],["family details",/father|mother|spouse|husband/i],["child's details",/child|kid|\bson\b|daughter|school/i],["password",/password/i],["bank details",/ifsc|account_?no|bank/i],["health",/blood|medical|health/i],["photo / document upload",/photo|selfie|upload|verification|document/i],["vehicle number",/vehicle/i]];

// inp: { url, html, policy, runtime, src }. vendors: names already in the vendor list. Everything is read as data in this browser; no script in the page runs.
export function scanSite(inp, vendors = []) {
  const doc = new DOMParser().parseFromString(inp.html || "", "text/html"), H = inp.html || "", url = inp.url || "";
  const pol = inp.policy ? (new DOMParser().parseFromString(inp.policy, "text/html").body.textContent || "").replace(/\s+/g, " ") : (/privacy/i.test(doc.title) ? doc.body.textContent : "");
  const rt = inp.runtime || null, out = [], add = (g, id, t, st, ev, fix, ref, d) => out.push({g, id, t, st, ev:ev || "", fix:fix || "", ref:ref || "", doc:d || ""});
  const srcs = [...doc.querySelectorAll("script[src],iframe[src],link[href],img[src],a[href]")].map(e => e.getAttribute("src") || e.getAttribute("href")).join(" \n ") + " \n " + [...doc.querySelectorAll("script:not([src])")].map(s => s.textContent).join("\n") + " \n " + (rt ? rt.hosts.join(" ") : "");
  const svc = SIG.filter(s => s[2].test(srcs) || s[2].test(H)).map(([n, c]) => ({n, c, abroad:!INDIA.test(n)}));
  const has = c => svc.filter(s => s.c === c), cmp = has("cmp").length || !!doc.querySelector("[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i]");
  const links = [...doc.querySelectorAll("a")], txt = (doc.body ? doc.body.textContent : "").replace(/\s+/g, " ");
  const short = e => (e.outerHTML || "").replace(/\s+/g, " ").slice(0, 160);
  /* forms */
  const forms = [...doc.querySelectorAll("form")].map(f => { const ins = [...f.querySelectorAll("input,textarea,select")].filter(i => !/hidden|submit|button/i.test(i.type || ""));
    const cats = new Set(); ins.forEach(i => { const k = [i.name, i.id, i.placeholder, i.type, (i.closest("label") || {}).textContent].join(" "); if (i.type === "email") cats.add("email"); if (i.type === "tel") cats.add("phone"); if (i.type === "file") cats.add("photo / document upload"); if (i.type === "password") cats.add("password"); FIELD.forEach(([c, rx]) => { if (rx.test(k) && i.type !== "checkbox") cats.add(c); }); });
    const action = f.getAttribute("action") || ""; let host = ""; try { host = new URL(action, url || "https://x.example").host; } catch {}
    const boxes = [...f.querySelectorAll("input[type=checkbox]")].map(b => ({checked:b.hasAttribute("checked"), label:((b.closest("label") || {}).textContent || b.name || "").trim(), el:short(b.closest("label") || b)}));
    return {action, host, ext:host && url && (() => { try { return host !== new URL(url).host; } catch { return false; } })(), http:/^http:\/\//i.test(action), cats:[...cats], boxes, notice:/privacy|notice/i.test(f.textContent) || !!f.querySelector("a[href*=privacy i]"), el:short(f)}; }).filter(f => f.cats.length);
  const allCats = [...new Set(forms.flatMap(f => f.cats))];

  /* 1. notice & policy */
  const pl = links.find(a => /privacy/i.test(a.textContent + " " + a.getAttribute("href")));
  add("Notice & policy", "N1", "Privacy notice linked on the page", pl ? "pass" : "fail", pl ? short(pl) : "No link with ‘privacy’ found", "Link the privacy policy in the footer of every page", "s.5 · Rule 3", "W1");
  if (pol) {
    const dp = /digital personal data protection|DPDP/i.test(pol), old = /information technology \(reasonable security|SPDI|sensitive personal data or information/i.test(pol);
    add("Notice & policy", "N2", "Policy written for the DPDP Act, 2023", dp ? "pass" : "fail", old && !dp ? "Refers to the IT Act / SPDI Rules 2011 only — those rules are repealed when DPDP applies" : dp ? "Mentions the DPDP Act" : "No mention of the DPDP Act", "Replace with a DPDP privacy policy", "s.5 · Rule 3", "W1");
    const R = [["access",/access/i],["correction",/correct|updat/i],["erasure",/eras|delet/i],["withdraw consent",/withdraw/i],["grievance",/grievance|complain/i],["nomination",/nominat/i]], got = R.filter(r => r[1].test(pol)).map(r => r[0]), miss = R.filter(r => !r[1].test(pol)).map(r => r[0]);
    add("Notice & policy", "N3", "All data-principal rights explained", miss.length === 0 ? "pass" : miss.length <= 2 ? "warn" : "fail", got.length ? "Covers: " + got.join(", ") + (miss.length ? " · missing: " + miss.join(", ") : "") : "No rights described", "Explain access, correction, erasure, withdrawal, grievance and nomination", "s.11–14", "W1");
    add("Notice & policy", "N4", "Tells people they can complain to the Data Protection Board", /data protection board/i.test(pol) ? "pass" : "fail", /data protection board/i.test(pol) ? "Mentions the Board" : "Not mentioned", "Add the right to approach the Data Protection Board of India", "s.5(1)(iii) · s.13(3)", "W1");
    const deemed = (pol.match(/by (using|accessing|continuing)[^.]{0,60}(you )?(consent|agree)[^.]*\./i) || [])[0];
    add("Notice & policy", "N5", "No ‘consent by using the site’", deemed ? "fail" : "pass", deemed || "No deemed-consent wording", "Consent must be a clear affirmative action, specific to each purpose — remove deemed consent", "s.6(1)", "W3");
    const mk = (pol.match(/[^.]*(partners|third part(y|ies))[^.]*marketing[^.]*\./i) || [])[0];
    add("Notice & policy", "N6", "No open-ended sharing for marketing", mk ? "fail" : "pass", mk || "None found", "Share only with named processors for stated purposes; marketing only with separate consent", "s.4 · s.6", "W1");
    add("Notice & policy", "N7", "Retention periods stated", /retain|retention|kept for|keep .{0,40}(years|months|days)|delete.{0,30}after/i.test(pol) ? "pass" : "warn", /retain|retention|kept for/i.test(pol) ? "Retention mentioned" : "No retention period found", "State how long each kind of data is kept", "s.8(7)", "G2");
  } else add("Notice & policy", "N2", "Privacy policy content checked", "warn", "Policy page not supplied", "Run the check on the privacy policy page too, or paste its text, to test its content", "s.5 · Rule 3", "W1");
  const langs = doc.querySelectorAll("link[hreflang]").length || /हिन्दी|हिंदी|தமிழ்|বাংলা|मराठी|ગુજરાતી|తెలుగు|ಕನ್ನಡ|മലയാളം/.test(txt);
  add("Notice & policy", "N8", "Notice offered in Indian languages", langs ? "pass" : "warn", langs ? "Language option found" : "English only", "Offer the notice in English and at least the main local language", "s.5(3)", "W1");

  /* 2. consent & cookies */
  const trk = svc.filter(s => /analytics|marketing|session/.test(s.c)), early = rt ? rt.cookies.filter(c => TRACK_COOKIE.test(c)) : [];
  add("Consent & cookies", "K1", "Cookie consent banner", cmp ? "pass" : trk.length ? "fail" : "pass", cmp ? (has("cmp").map(s => s.n).join(", ") || "Consent banner element found") : trk.length ? "No consent banner, but trackers load: " + trk.map(s => s.n).join(", ") : "No trackers, banner not needed", "Add a consent banner that blocks non-essential tags until people accept", "s.6", "W2");
  if (trk.length) add("Consent & cookies", "K2", "Trackers wait for consent", rt ? (early.length ? "fail" : "pass") : cmp ? "warn" : "fail", rt ? (early.length ? "Set before any choice: " + early.join(", ") : "No tracking cookies before consent") : cmp ? "Can't tell from page source — run the live check before clicking the banner" : trk.map(s => s.n).join(", ") + " load with the page", "Load analytics and pixels only after Accept (consent mode or the banner's script blocking)", "s.6(1)", "W2");
  const ban = doc.querySelector("[class*=cky],[id*=cookie i],[class*=cookie i],[id*=onetrust i],[class*=consent i]");
  if (ban) { const rej = /reject|decline|necessary only|deny/i.test(ban.textContent); add("Consent & cookies", "K3", "Reject is as easy as Accept", rej ? "pass" : "fail", short(ban), "Give a Reject button next to Accept, same size and prominence", "s.6(1) · s.6(4)", "W2"); }
  const pre = forms.flatMap(f => f.boxes).filter(b => b.checked);
  add("Consent & cookies", "K4", "No pre-ticked consent boxes", pre.length ? "fail" : "pass", pre.length ? pre.map(b => b.el).join(" · ") : "None", "Leave every optional consent unticked", "s.6(1)", "W3");
  const bund = forms.flatMap(f => f.boxes).filter(b => /terms/i.test(b.label) && /privacy|marketing|offer/i.test(b.label));
  if (bund.length) add("Consent & cookies", "K5", "Consent not bundled with terms", "warn", bund.map(b => b.el).join(" · "), "Accepting terms is not consent; link the notice separately and ask optional consents one by one", "s.6(1) · s.6(2)", "W3");
  const wd = /withdraw consent|unsubscribe|cookie settings|manage (cookies|preferences)|privacy choices/i.test(txt) || links.some(a => /unsubscribe|cookie|preference/i.test(a.textContent));
  add("Consent & cookies", "K6", "Easy way to withdraw consent", wd ? "pass" : (trk.length || pre.length || forms.length) ? "warn" : "pass", wd ? "Found" : "No cookie settings, unsubscribe or withdrawal link", "Add ‘Cookie settings’ and ‘Withdraw consent’ links in the footer", "s.6(4)", "C3");

  /* 3. forms */
  if (forms.length) {
    add("Forms", "F1", "Personal data collected in forms", "info", forms.map((f, i) => "Form " + (i + 1) + ": " + f.cats.join(", ")).join(" · "), "", "s.4", "G7");
    const nn = forms.filter(f => !f.notice);
    add("Forms", "F2", "Notice at the point of collection", nn.length ? "fail" : "pass", nn.length ? `${nn.length} ${nn.length === 1 ? "form" : "forms"}` + " without a privacy notice link: " + nn.map(f => f.cats.slice(0, 3).join(", ")).join(" · ") : "Every form links the notice", "Put one line and a notice link under each form", "s.5(1) · Rule 3", "W3");
    const aad = forms.filter(f => f.cats.includes("Aadhaar"));
    if (aad.length) add("Forms", "F3", "Full Aadhaar number collected", "fail", aad.map(f => f.el).join(" · "), "Don't collect full Aadhaar numbers on a website; take the last 4 digits or a masked copy only if truly needed", "s.4 · s.8(5) · Aadhaar Act s.29", "W3");
    const extra = forms.filter(f => f.cats.some(c => /date of birth|family|photo/.test(c)) && !f.cats.includes("password"));
    if (extra.length) add("Forms", "F4", "Only necessary fields", "warn", extra.map(f => f.cats.filter(c => /date of birth|family|photo/.test(c)).join(", ")).join(" · "), "Drop fields the purpose doesn't need (date of birth, father's name, photo)", "s.6(1) · s.4", "W3");
    const ch = forms.filter(f => f.cats.includes("child's details"));
    if (ch.length) add("Forms", "F5", "Children's data needs a parent's verifiable consent", "fail", ch.map(f => f.el).join(" · "), "Collect a parent's verifiable consent (or remove the child fields); no tracking on these pages", "s.9 · Rule 10", "C5");
    const ex = forms.filter(f => f.ext || f.http);
    if (ex.length) add("Forms", "F6", "Where form data goes", ex.some(f => f.http) ? "fail" : "warn", ex.map(f => (f.http ? "Sent over plain http to " : "Sent to a third party: ") + f.host).join(" · "), "Send forms over https to your own server, or sign a data-processing agreement with the form provider", "s.8(2) · s.8(5)", "V1");
  } else add("Forms", "F1", "Personal data collected in forms", "info", "No forms on this page", "", "s.4", "");

  /* 4. third parties */
  const ext = svc.filter(s => !/cmp/.test(s.c));
  add("Third parties", "T1", "Third-party services found", ext.length ? "info" : "pass", ext.length ? ext.map(s => s.n).join(", ") : "None", "", "s.8(2)", "V1");
  const sess = has("session");
  if (sess.length) add("Third parties", "T2", "Session recording", cmp && rt && !early.length ? "warn" : "fail", sess.map(s => s.n).join(", ") + (allCats.length ? " on a page that collects " + allCats.slice(0, 3).join(", ") : ""), "Turn off session recording on pages with forms, or load it only after consent and mask all inputs", "s.6 · s.8(5)", "W2");
  const proc = vendors.map((n) => n.toLowerCase()), notInTally = ext.filter(s => !/video|maps|security/.test(s.c) && !proc.some(p => p.includes(s.n.toLowerCase().split(/[ .]/)[0])));
  if (ext.length) add("Third parties", "T3", "Every service has a data-processing agreement", notInTally.length ? "warn" : "pass", notInTally.length ? "Not in your vendor list: " + notInTally.map(s => s.n).join(", ") : "All are in your vendor list", "Add each service to the processor list and sign a DPA (or accept its standard DPA)", "s.8(2)", "V1");
  const ab = ext.filter(s => s.abroad);
  if (ab.length) add("Third parties", "T4", "Data processed outside India", "warn", ab.map(s => s.n).join(", ") + " may process data abroad", "Say so in the privacy policy; check no restricted country (s.16)", "s.16", "W1");

  /* 5. security */
  const https = /^https:/i.test(url);
  add("Security", "S1", "Site served over https", https ? "pass" : url ? "fail" : "warn", url || "No URL given", "Serve every page over https with a valid certificate", "s.8(5) · Rule 6", "G1");
  const mixed = [...doc.querySelectorAll("script[src^='http:'],img[src^='http:'],iframe[src^='http:'],link[href^='http:']")];
  if (mixed.length || !https) add("Security", "S2", "No insecure (http) resources", mixed.length ? "fail" : "pass", mixed.length ? mixed.slice(0, 3).map(short).join(" · ") : "None", "Load all scripts and images over https", "Rule 6(1)(a)", "G1");
  if (allCats.includes("password")) add("Security", "S3", "Login protected", https ? "pass" : "fail", https ? "Password field on an https page" : "Password field on an http page", "Use https and multi-factor login for accounts", "Rule 6", "G1");

  /* 6. rights & contact */
  const rr = links.find(a => /privacy[- ]?request|data request|delete (my )?(account|data)|grievance|your rights|data rights/i.test(a.textContent + " " + a.getAttribute("href")));
  add("Rights & contact", "R1", "A way to make rights requests", rr ? "pass" : "fail", rr ? short(rr) : "No rights-request link or form", "Add a ‘Privacy requests’ link to the rights form", "s.11–14 · Rule 14", "C4");
  const go = /grievance officer|data protection officer|\bDPO\b|privacy officer/i.test(txt + " " + pol);
  add("Rights & contact", "R2", "Grievance officer's contact published", go ? "pass" : /@/.test(txt) ? "warn" : "fail", go ? "Named on the site" : /@/.test(txt) ? "Only a general email: " + ((txt.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [""])[0]) : "No contact", "Publish the grievance officer's designation and contact on every page footer", "Rule 9 · s.8(10)", "W4");

  const scored = out.filter(c => c.st !== "info"), score = Math.round(scored.reduce((a, c) => a + (c.st === "pass" ? 1 : c.st === "warn" ? .5 : 0), 0) / Math.max(1, scored.length) * 100);
  const cut = (x) => (x.length > 300 ? `${x.slice(0, 300)}…` : x);
  return { url, src: inp.src, score, checks: out.map((c) => ({ ...c, ev: cut(c.ev) })), svc, forms: forms.map((f) => ({ cats: f.cats, host: f.host, notice: f.notice })), rt: !!rt, policy: !!pol };
}

// The bookmark that reads a live page: its source, the cookies already set and the hosts it called. It copies the result and sends nothing.
export const BOOKMARK = "javascript:(function(){try{var h=document.documentElement.outerHTML;if(h.length>800000)h=h.slice(0,800000);var r={flowiq:1,url:location.href,title:document.title,html:h,runtime:{cookies:document.cookie.split(';').map(function(c){return c.split('=')[0].trim()}).filter(Boolean),hosts:Array.from(new Set(performance.getEntriesByType('resource').map(function(e){try{return new URL(e.name).host}catch(x){return''}}).filter(Boolean))),ls:(function(){try{return Object.keys(localStorage)}catch(x){return[]}})()}};var s=JSON.stringify(r),d=document.createElement('div');d.style.cssText='position:fixed;inset:20px;z-index:2147483647;background:#fff;color:#111;border:2px solid #2563eb;border-radius:12px;padding:16px;font:14px sans-serif;display:flex;flex-direction:column;gap:8px';d.innerHTML='<b>FlowIQ DPDP check: result copied</b><span>Paste it into Website check in FlowIQ Privacy.</span>';var t=document.createElement('textarea');t.value=s;t.style.cssText='flex:1;font:11px monospace';var b=document.createElement('button');b.textContent='Close';b.onclick=function(){d.remove()};d.appendChild(t);d.appendChild(b);document.body.appendChild(d);t.select();try{navigator.clipboard.writeText(s)}catch(e){document.execCommand('copy')}}catch(e){alert('FlowIQ check failed: '+e)}})();";
export function parseLive(t) { const x = (t || "").trim(); if (!x) return null; if (x[0] === "{") { try { const j = JSON.parse(x); if (typeof j.html === "string") return { html: j.html, url: String(j.url || ""), runtime: j.runtime && Array.isArray(j.runtime.cookies) && Array.isArray(j.runtime.hosts) ? { cookies: j.runtime.cookies.map(String), hosts: j.runtime.hosts.map(String) } : null }; } catch { /* not a result: treat it as page text */ } } return { html: x, url: "", runtime: null }; }
export const hostOf = (u) => { try { return new URL(u).host; } catch { return u || "website"; } };
