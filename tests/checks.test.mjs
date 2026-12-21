// The number of checks shown on the sign-in page must match the lists shown on the Agent page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const count = (p) => { const d = JSON.parse(read(p)), areas = new Set(d.areas.map(([id]) => id)); return d.ucs.filter((u) => areas.has(u.area)).length; };

test("READY_CHECKS equals the business and housing society checks", () => {
  const shown = Number(read("lib/companies.js").match(/READY_CHECKS = (\d+)/)[1]);
  assert.equal(shown, count("lib/companies/catalogue.json") + count("lib/companies/aravali.json"));
});
