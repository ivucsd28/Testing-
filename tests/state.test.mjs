import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyState, mergeState, stateSchema } from "../lib/state.ts";

const item = (stage, updatedAt, note = "") => ({
  stage, note, title: "Engineer", company: "Acme", companyId: "acme", location: null, url: "https://a.test/1", postedAt: null,
  history: [{ stage: "cart", at: updatedAt }], nextStep: "", nextDate: "", updatedAt,
});

test("the latest change to each job wins, and other jobs are kept", () => {
  const phone = { items: { a: item("applied", "2026-12-22T10:00:00.000Z"), b: item("cart", "2026-12-20T10:00:00.000Z") }, follows: {} };
  const laptop = { items: { a: item("cart", "2026-12-21T10:00:00.000Z"), c: item("offer", "2026-12-21T10:00:00.000Z") }, follows: {} };
  for (const merged of [mergeState(phone, laptop), mergeState(laptop, phone)]) {
    assert.equal(merged.items.a.stage, "applied");
    assert.deepEqual(Object.keys(merged.items).sort(), ["a", "b", "c"]);
  }
});

test("a removal on one device is not undone by an older copy", () => {
  const removed = { items: { a: item(null, "2026-12-22T10:00:00.000Z") }, follows: {} };
  const old = { items: { a: item("cart", "2026-12-21T10:00:00.000Z") }, follows: {} };
  assert.equal(mergeState(removed, old).items.a.stage, null);
});

test("saved data is checked before it is stored", () => {
  const good = { items: { a: item("work_trial", "2026-12-22T10:00:00.000Z") }, follows: {} };
  assert.ok(stateSchema.safeParse(good).success);
  assert.ok(stateSchema.safeParse(emptyState()).success);
  const bad = (patch) => stateSchema.safeParse({ items: { a: { ...good.items.a, ...patch } }, follows: {} }).success;
  assert.equal(bad({ url: "javascript:alert(1)" }), false);
  assert.equal(bad({ stage: "hired" }), false);
  assert.equal(bad({ note: "x".repeat(2001) }), false);
  assert.equal(stateSchema.safeParse({ items: { __proto__x: good.items.a }, follows: {} }).success, false);
});
