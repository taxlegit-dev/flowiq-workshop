// The product introductions beside the sign-in form: one for every product, short, and in the plain client wording.
import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS } from "../lib/workspaces.js";
import { INTRO } from "../lib/intro.js";

test("every product has a short introduction beside the sign-in form", () => {
  assert.deepEqual(Object.keys(INTRO).sort(), Object.keys(PRODUCTS).sort());
  for (const [k, x] of Object.entries(INTRO)) {
    assert.ok(x.h && x.em && x.p, k); assert.equal(x.points.length, 3, k);
    assert.ok(x.em.length <= 26, `${k}: the second line fits on one line`); assert.ok(x.p.length <= 170, `${k}: the description stays short`);
    assert.doesNotMatch(JSON.stringify(x), /claude|test|dummy|synthetic|simulat|demo/i, k);
  }
});
