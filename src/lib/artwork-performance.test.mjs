import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import nextConfig from "../../next.config.ts";

const rootFile = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const artwork = [
  ["blow-candles/flame-sprite.png", "blow-candles/flame-sprite-v2.webp"],
  ["rps/tada-card-back.png", "rps/tada-card-back-v2.webp"],
  ["rps/tada-card-win.png", "rps/tada-card-win-v2.webp"],
  ["rps/tada-card-draw.png", "rps/tada-card-draw-v2.webp"],
  ["rps/tada-card-lose.png", "rps/tada-card-lose-v2.webp"],
  ["gift/gift-preopen-hero-v1.png", "gift/gift-preopen-hero-v2.webp"],
  ["gift/tada-gift-receipt-hero-v1.png", "gift/tada-gift-receipt-hero-v2.webp"],
  ["gift/tada-gift-reveal-complete-v2.png", "gift/tada-gift-reveal-complete-v3.webp"],
  ["tada/tada-companion-guide.png", "tada/tada-companion-guide-v2.webp"],
];

const startupFocalArtwork = [
  ["opening/receiver-opening-bg-v3.png", "opening/receiver-opening-tada-v5-hd.webp"],
  ["sender/sender-welcome-bg-v1.png", "sender/sender-welcome-girl-v3-hd.webp"],
];

test("main-flow artwork keeps dimensions and transparency while greatly reducing transfer", async () => {
  for (const [oldName, newName] of artwork) {
    const oldPath = rootFile(`public/assets/${oldName}`);
    const newPath = rootFile(`public/assets/${newName}`);
    const [oldFile, newFile, oldMeta, newMeta] = await Promise.all([
      stat(oldPath), stat(newPath), sharp(oldPath).metadata(), sharp(newPath).metadata(),
    ]);
    assert.equal(newMeta.format, "webp", newName);
    assert.equal(newMeta.width, oldMeta.width, newName);
    assert.equal(newMeta.height, oldMeta.height, newName);
    assert.equal(Boolean(newMeta.hasAlpha), Boolean(oldMeta.hasAlpha), newName);
    assert.ok(newFile.size < oldFile.size * 0.15, newName);
  }
  for (const [oldName, newName] of startupFocalArtwork) {
    const oldPath = rootFile(`public/assets/${oldName}`);
    const newPath = rootFile(`public/assets/${newName}`);
    const [oldFile, newFile, newMeta] = await Promise.all([
      stat(oldPath), stat(newPath), sharp(newPath).metadata(),
    ]);
    assert.equal(newMeta.format, "webp", newName);
    assert.ok((newMeta.width ?? 0) >= 1000, newName);
    assert.ok(newFile.size < oldFile.size * 0.15, newName);
  }
});

test("visible main-flow components use the optimized artwork", async () => {
  const files = await Promise.all([
    "src/features/opening/opening.tsx",
    "src/features/sender/sender-builder.tsx",
    "src/features/unlock/unlock-game.tsx",
    "src/features/gift/gift-reveal.tsx",
    "src/components/tada-companion/tada-companion.tsx",
  ].map((path) => readFile(rootFile(path), "utf8")));
  const source = files.join("\n");
  for (const [, newName] of [...artwork, ...startupFocalArtwork]) {
    assert.ok(source.includes(`/assets/${newName}`), newName);
  }
});

test("game scenes show small preview artwork while full images load", async () => {
  const css = await readFile(rootFile("src/features/unlock/unlock-game.module.css"), "utf8");
  assert.match(css, /find-gift-room-thumb-v2\.avif/);
  assert.match(css, /blow-candles-preview-thumb-v2\.avif/);
});

test("versioned artwork is cached without making old unversioned images immutable", async () => {
  const config = nextConfig.default ?? nextConfig;
  const rules = await config.headers();
  for (const [, newName] of [...artwork, ...startupFocalArtwork]) {
    const rule = rules.find(({ source }) => source === `/assets/${newName}`);
    assert.ok(rule?.headers.some(({ key, value }) => key === "Cache-Control" && value.includes("immutable")), newName);
  }
  assert.ok(!rules.some(({ source, headers }) => source === "/assets/:path*" && headers.some(({ key }) => key === "Cache-Control")));
});
