import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const projectFile = (path) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

const optimizedScenes = [
  ["public/assets/find-gift/find-gift-room.png", "public/assets/find-gift/find-gift-room-v2.avif"],
  ["public/assets/blow-candles/blow-candles-preview.png", "public/assets/blow-candles/blow-candles-preview-v2.avif"],
];

for (const [originalPath, optimizedPath] of optimizedScenes) {
  test(`${optimizedPath} is decodable and materially smaller`, async () => {
    const original = projectFile(originalPath);
    const optimized = projectFile(optimizedPath);
    const [originalStat, optimizedStat, originalMeta, optimizedMeta] = await Promise.all([
      stat(original),
      stat(optimized),
      sharp(original).metadata(),
      sharp(optimized).metadata(),
    ]);

    assert.equal(optimizedMeta.format, "heif");
    assert.ok(Math.abs((optimizedMeta.width ?? 0) - (originalMeta.width ?? 0)) <= 2);
    assert.ok(Math.abs((optimizedMeta.height ?? 0) - (originalMeta.height ?? 0)) <= 2);
    assert.ok(optimizedStat.size < originalStat.size * 0.15);
  });
}

test("sender and receiver keep PNG fallbacks while preferring AVIF", async () => {
  const [sender, unlock] = await Promise.all([
    readFile(projectFile("src/features/sender/sender-builder.tsx"), "utf8"),
    readFile(projectFile("src/features/unlock/unlock-game.tsx"), "utf8"),
  ]);
  assert.match(sender, /find-gift-room-v2\.avif/);
  assert.match(sender, /find-gift-room\.png/);
  assert.match(sender, /blow-candles-preview\.png/);
  assert.match(sender, /find-gift-room-thumb-v2\.avif/);
  assert.match(sender, /blow-candles-preview-thumb-v2\.avif/);
  assert.match(unlock, /find-gift-room-v2\.avif/);
  assert.match(unlock, /find-gift-room\.png/);
  assert.match(unlock, /blow-candles-preview-v2\.avif/);
  assert.match(unlock, /blow-candles-preview\.png/);
});

test("common handwriting subsets stay lightweight and precede the complete fallback", async () => {
  const fontRoot = "src/features/memory/card/fonts/naikai";
  const subsetPaths = ["a", "b", "c", "d"].map((name) => `${fontRoot}/naikai-card-common-${name}.woff2`);
  const sizes = await Promise.all(subsetPaths.map((path) => stat(projectFile(path)).then((entry) => entry.size)));
  const css = await readFile(projectFile("src/features/memory/card/birthday-card.module.css"), "utf8");
  assert.ok(sizes.reduce((total, size) => total + size, 0) < 250 * 1024);
  assert.match(css, /"NaikaiCardCommon", "NaikaiCard"/);
});
