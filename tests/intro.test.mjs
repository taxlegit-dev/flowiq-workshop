// The product introductions beside the sign-in form (and the Agent page cards): one for every product, short, in plain client wording.
import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS } from "../lib/workspaces.js";
import { INTRO } from "../lib/intro.js";

test("every product has a short introduction beside the sign-in form", () => {
  assert.deepEqual(Object.keys(INTRO).sort(), Object.keys(PRODUCTS).sort());
  for (const [k, x] of Object.entries(INTRO)) {
    assert.ok(x.h && x.em && x.p, k); assert.equal(x.inside.length, 4, k);
    assert.ok(x.inside.every(([h, d]) => h && d && d.length <= 60), `${k}: four dashboard pages, each with a short line`);
    assert.ok(x.shot.w && x.shot.h && x.shot.alt && fs.existsSync(new URL(`../public/agent/${k}.webp`, import.meta.url)), `${k}: its dashboard picture`);
    assert.ok(x.em.length <= 26, `${k}: the second line fits on one line`); assert.ok(x.p.length <= 170, `${k}: the description stays short`);
    assert.doesNotMatch(JSON.stringify(x), /claude|test|dummy|synthetic|simulat|demo/i, k);
  }
});
