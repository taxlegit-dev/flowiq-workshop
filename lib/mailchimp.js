// Adds each sign-up to the Mailchimp audience, or updates the contact if the email is already there (server only).
// A Mailchimp problem never stops a person from opening the dashboard: it is written to the server log, without personal data.
import { createHash } from "crypto";

const env = (k) => String(process.env[k] || "").trim().replace(/^["']|["']$/g, "");

export function config() {
  const key = env("MAILCHIMP_API_KEY"), list = env("MAILCHIMP_LIST_ID");
  // "us21". A full address is accepted too, and the end of the API key is used if the setting is missing.
  const server = ((env("MAILCHIMP_SERVER") || key.split("-").pop()).match(/\b[a-z]{2,4}\d{1,3}\b/i) || [""])[0].toLowerCase();
  const missing = [!key && "MAILCHIMP_API_KEY", !list && "MAILCHIMP_LIST_ID", !server && "MAILCHIMP_SERVER"].filter(Boolean);
  return { key, list, server, missing, tag: env("MAILCHIMP_SIGNUP_TAG") };
}

// Indian numbers typed in any usual way become +91XXXXXXXXXX. Others are sent as typed.
export function phone(v) {
  const s = String(v || "").replace(/[^\d+]/g, ""), m = s.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : s;
}

// The complete name goes in First Name and Last Name is sent blank, so an older last name is not left behind.
export function member({ name, email, mobile, consent }) {
  const status = consent === true ? "subscribed" : undefined;
  return {
    email_address: email,
    status_if_new: status || "transactional", // on file, but not subscribed to marketing
    ...(status ? { status } : {}), // without consent, an existing contact keeps the status it has
    merge_fields: { FNAME: name, LNAME: "", PHONE: phone(mobile) },
  };
}

async function call(c, method, path, body) {
  const r = await fetch(`https://${c.server}.api.mailchimp.com/3.0${path}`, {
    method, signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Basic ${Buffer.from(`any:${c.key}`).toString("base64")}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, title: String(j.title || ""), fields: (j.errors || []).map((e) => `${e.field}: ${e.message}`) };
}

export async function saveContact(user) {
  const c = config();
  if (c.missing.length) { console.warn(`Mailchimp skipped, not set: ${c.missing.join(", ")}`); return { ok: false, skipped: true }; }
  const log = (what, r) => console.error(`Mailchimp ${what}`, r.status, r.title, r.title === "Invalid Resource" ? r.fields.map((f) => f.split(":")[0]).join(", ") : "");
  try {
    const path = `/lists/${encodeURIComponent(c.list)}/members/${createHash("md5").update(user.email.toLowerCase()).digest("hex")}`;
    const put = (b) => call(c, "PUT", `${path}?skip_merge_validation=true`, b), body = member(user);
    let r = await put(body);
    // The person unsubscribed earlier, so Mailchimp refuses to subscribe them again. Their choice stays; only the details are updated.
    if (!r.ok && /compliance/i.test(r.title) && body.status) { log("kept the unsubscribed status", r); delete body.status; body.status_if_new = "transactional"; r = await put(body); }
    // The audience does not accept this phone format: save the contact without the phone.
    if (r.status === 400 && r.fields.some((f) => /phone/i.test(f))) { log("did not accept the phone number", r); delete body.merge_fields.PHONE; r = await put(body); }
    if (!r.ok) { log("did not save the contact", r); return { ok: false, status: r.status }; }
    if (c.tag) { const t = await call(c, "POST", `${path}/tags`, { tags: [{ name: c.tag, status: "active" }] }); if (!t.ok) { log("did not add the tag", t); return { ok: true, tagged: false }; } }
    return { ok: true, tagged: !!c.tag };
  } catch (e) {
    console.error("Mailchimp could not be reached", e.name);
    return { ok: false };
  }
}
