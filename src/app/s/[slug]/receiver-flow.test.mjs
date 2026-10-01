import assert from "node:assert/strict";
import test from "node:test";

import { getReceiverSteps } from "./receiver-flow.ts";

test("gift reveal is the final step, with or without an unlock game", () => {
  assert.deepEqual(getReceiverSteps(false, true), [
    "opening", "memory", "gift",
  ]);
  assert.deepEqual(getReceiverSteps(true, true), [
    "opening", "unlock", "memory", "gift",
  ]);
});

test("surprises without a gift retain the original birthday ending", () => {
  assert.deepEqual(getReceiverSteps(false, false), [
    "opening", "memory", "share",
  ]);
  assert.deepEqual(getReceiverSteps(true, false), [
    "opening", "unlock", "memory", "share",
  ]);
});
