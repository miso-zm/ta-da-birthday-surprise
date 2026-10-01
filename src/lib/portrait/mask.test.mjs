import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMask, fitPortrait, foregroundBounds, normalizeMask, normalizePortrait } from "./mask.ts";

test("fit preserves ratio, caps resolution and rejects invalid dimensions", () => {
  assert.deepEqual(fitPortrait(3000, 4000), { width: 1200, height: 1600 });
  assert.deepEqual(fitPortrait(100, 200), { width: 100, height: 200 });
  for (const pair of [[0, 100], [100, NaN], [9999, 9999], [100.5, 300]]) assert.throws(() => fitPortrait(...pair));
});
test("NCHW preprocessing has finite output, original pixels unchanged", () => {
  const source = new Uint8ClampedArray([0, 0, 0, 255]);
  const snapshot = source.slice();
  const result = normalizePortrait(source, 1);
  assert.equal(result.length, 3);
  assert.ok(result.every(Number.isFinite));
  assert.ok(Math.abs(result[0] - (-0.485 / 0.229)) < 0.00001);
  assert.deepEqual(source, snapshot);
  assert.ok(normalizePortrait(new Uint8ClampedArray([0, 0, 0, 0]), 1)[0] > 2);
});
test("mask rejects invalid, constant and non-finite output", () => {
  assert.deepEqual([...normalizeMask(new Float32Array([0, 1, 0.5, 0.25]), 2)], [0, 255, 128, 31]);
  for (const values of [[0], [1, 1, 1, 1], [0, 1, NaN, 0], [0, 1, Infinity, 0]]) assert.throws(() => normalizeMask(new Float32Array(values), 2));
});
test("uncertain model fringe is suppressed without turning the subject edge into a hard cut", () => {
  const alpha = normalizeMask(new Float32Array([
    0, 0.04, 0.12, 0.25,
    0.5, 0.75, 0.9, 1,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ]), 4);
  assert.equal(alpha[1], 0, "low-confidence background should not remain as a tinted halo");
  assert.ok(alpha[2] < 12, "outer fringe should be nearly transparent");
  assert.ok(alpha[3] > 0 && alpha[3] < alpha[4], "real soft detail must not be hard-clipped");
  assert.ok(alpha[6] >= 245, "the body should stay opaque up to its edge");
  assert.equal(alpha[7], 255);
});
test("blurred blue background does not remain visibly tinted after masking", () => {
  const confidence = new Float32Array([
    0, 0.12,
    0.75, 1,
  ]);
  const alpha = normalizeMask(confidence, 2);
  const pixels = new Uint8ClampedArray([
    50, 110, 180, 255, 50, 110, 180, 255,
    130, 160, 185, 255, 205, 150, 120, 255,
  ]);
  const mask = new Uint8ClampedArray(16);
  for (let i = 0; i < 4; i++) mask[i * 4] = alpha[i];
  applyMask(pixels, mask);
  const fringeOpacity = pixels[7] / 255;
  const blueOnWarmPaper = Math.round(pixels[6] * fringeOpacity + 249 * (1 - fringeOpacity));
  assert.ok(blueOnWarmPaper >= 246, "weak blue background should blend into the paper");
  assert.ok(pixels[11] > 160, "the real subject's soft boundary should remain");
  assert.equal(pixels[15], 255);
});
test("alpha multiplies existing transparency without altering skin colours", () => {
  const rgba = new Uint8ClampedArray([210, 150, 120, 128, 1, 2, 3, 0]);
  applyMask(rgba, new Uint8ClampedArray([128, 128, 128, 255, 255, 255, 255, 255]));
  assert.deepEqual([...rgba], [210, 150, 120, 64, 1, 2, 3, 0]);
  assert.throws(() => applyMask(rgba, new Uint8ClampedArray(4)));
});
test("foreground crop includes soft edge padding; blank mask fails clearly", () => {
  const data = new Uint8ClampedArray(100 * 100 * 4);
  assert.throws(() => foregroundBounds(data, 100, 100));
  for (let y = 20; y < 70; y++) for (let x = 30; x < 60; x++) data[(y * 100 + x) * 4 + 3] = 255;
  assert.deepEqual(foregroundBounds(data, 100, 100), { x: 28, y: 18, width: 34, height: 54 });
  assert.throws(() => foregroundBounds(data, 10, 10));
});
