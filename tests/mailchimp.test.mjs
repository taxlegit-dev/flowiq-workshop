// Mailchimp sign-up: field mapping, consent, add-or-update, tag and every failure. Uses a stand-in for Mailchimp; nothing leaves this machine.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { config, member, phone, saveContact } from "../lib/mailchimp.js";

const U = { name: "Asha Rani Verma", email: "Asha@Example.com", mobile: "98765 43210", consent: true };
let calls, replies, logs;
beforeEach(() => {
  Object.assign(process.env, { MAILCHIMP_API_KEY: "test-key-us21", MAILCHIMP_LIST_ID: "list1", MAILCHIMP_SERVER: "us21", MAILCHIMP_SIGNUP_TAG: "" });
  calls = []; replies = []; logs = [];
  console.error = console.warn = (...a) => logs.push(a.join(" "));
  globalThis.fetch = async (url, o) => { calls.push({ url, method: o.method, auth: o.headers.Authorization, body: JSON.parse(o.body) }); const r = replies.shift() || [200, {}]; if (r instanceof Error) throw r; return new Response(r[0] === 204 ? null : JSON.stringify(r[1]), { status: r[0] }); };
});

test("fields: full name in First Name, Last Name blank, phone and email", () => {
  assert.deepEqual(member(U), { email_address: "Asha@Example.com", status_if_new: "subscribed", status: "subscribed", merge_fields: { FNAME: "Asha Rani Verma", LNAME: "", PHONE: "+919876543210" } });
  for (const v of ["9876543210", "09876543210", "919876543210", "+91 98765-43210"]) assert.equal(phone(v), "+919876543210");
  assert.equal(phone("+1 (415) 555-0100"), "+14155550100"); assert.equal(phone(""), "");
});
test("adds or updates with one PUT on the lower-case email's hash", async () => {
  assert.deepEqual(await saveContact(U), { ok: true, tagged: false }); assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "PUT"); assert.equal(calls[0].url, `https://us21.api.mailchimp.com/3.0/lists/list1/members/${createHash("md5").update("asha@example.com").digest("hex")}?skip_merge_validation=true`);
  assert.equal(calls[0].auth, `Basic ${Buffer.from("any:test-key-us21").toString("base64")}`);
});
test("only a ticked box subscribes; without it an existing contact's status is not touched", () => {
  for (const consent of [false, undefined, "true", 1]) { const m = member({ ...U, consent }); assert.equal(m.status_if_new, "transactional"); assert.ok(!("status" in m)); }
});
test("the tag is added only when it is set", async () => {
  process.env.MAILCHIMP_SIGNUP_TAG = "FlowIQ Signup"; replies = [[200, {}], [204]]; assert.deepEqual(await saveContact(U), { ok: true, tagged: true });
  assert.equal(calls[1].method, "POST"); assert.match(calls[1].url, /\/members\/[0-9a-f]{32}\/tags$/); assert.deepEqual(calls[1].body, { tags: [{ name: "FlowIQ Signup", status: "active" }] });
});
test("someone who unsubscribed earlier stays unsubscribed but their details are updated", async () => {
  replies = [[400, { title: "Member In Compliance State", detail: "asha@example.com is in a compliance state" }], [200, {}]]; assert.equal((await saveContact(U)).ok, true);
  assert.ok(!("status" in calls[1].body)); assert.equal(calls[1].body.merge_fields.FNAME, "Asha Rani Verma");
});
test("a phone format the audience refuses does not lose the contact", async () => {
  replies = [[400, { title: "Invalid Resource", errors: [{ field: "PHONE", message: "Please enter a valid phone number" }] }], [200, {}]]; assert.equal((await saveContact(U)).ok, true); assert.deepEqual(Object.keys(calls[1].body.merge_fields), ["FNAME", "LNAME"]); assert.equal(calls[1].body.status, "subscribed");
});
test("wrong key, no network or missing settings never throw and never log personal data or the key", async () => {
  replies = [[401, { title: "API Key Invalid", detail: "asha@example.com test-key-us21" }]]; assert.deepEqual(await saveContact(U), { ok: false, status: 401 }); replies = [new TypeError("fetch failed asha@example.com")]; assert.equal((await saveContact(U)).ok, false);
  delete process.env.MAILCHIMP_LIST_ID; const n = calls.length; assert.equal((await saveContact(U)).skipped, true); assert.equal(calls.length, n); assert.match(logs.at(-1), /MAILCHIMP_LIST_ID/);
  assert.doesNotMatch(logs.join(" "), /asha|9876543210|test-key/i);
});
test("server setting: short name, full address, or the end of the key", () => {
  for (const [s, want] of [["us21", "us21"], ['"US6"', "us6"], ["https://us21.api.mailchimp.com/3.0", "us21"], ["", "us21"]]) { process.env.MAILCHIMP_SERVER = s; assert.equal(config().server, want); }
  process.env.MAILCHIMP_SERVER = "evil.example/x"; assert.deepEqual(config().missing, ["MAILCHIMP_SERVER"]);
});
