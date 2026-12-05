import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { demoSurprise, getDemoSurprise } from "./demo-surprise.ts";

test("the permanent showcase preserves the owner's selected recipient experience", () => {
  assert.equal(demoSurprise.recipient.displayName, "章鱼小姐");
  assert.equal(demoSurprise.sender.displayName, "曾小米");
  assert.equal(demoSurprise.opening.title, "章鱼小姐，生日快乐！");
  assert.equal(demoSurprise.unlock.kind, "blow-candles");
  assert.equal(demoSurprise.memory.kind, "scrapbook");
  const scrapbook = demoSurprise.memory.scrapbook;
  assert.equal(scrapbook.templateId, "one-photo");
  assert.equal(scrapbook.description, "“希望你一切都好，希望所有俗套的祝福语，都在你身上灵验。”");
  assert.deepEqual(scrapbook.slots[0].transform, { x: 0, y: 0, scale: 1 });
  assert.equal(demoSurprise.portrait.templateId, "balloon");
});

test("the showcase keeps the gift reveal without publishing a real redemption URL", () => {
  assert.equal(demoSurprise.gift.kind, "link");
  assert.equal(demoSurprise.gift.externalUrl, "");
  assert.equal(getDemoSurprise("mia-birthday"), demoSurprise);
  assert.equal(getDemoSurprise("ordinary-user-publication"), null);
  assert.doesNotMatch(JSON.stringify(demoSurprise), /api\/media|signature=|expires=|https?:\/\//);
});

test("the showcase serves lighter images and retains the originals", async () => {
  const expected = [
    ["/assets/demo/portfolio-scrapbook-v1.jpg", "d0693823f6417f4c2f3ac7ed938768df16691151c7783edcff3cfa94966f8855"],
    ["/assets/demo/portfolio-portrait-v1.png", "9fe20653d09d375e881a888bd01b72e3ba94f3f75d0d7993018a80c520dbbe0b"],
  ];
  for (const [url, hash] of expected) {
    assert.match(url, /^\/assets\/demo\/[\w-]+\.(?:png|jpg|webp)$/);
    const bytes = await readFile(new URL(`../../public${url}`, import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hash);
  }
  for (const [url, maxBytes] of [
    [demoSurprise.memory.scrapbook.slots[0].imageUrl, 180_000],
    [demoSurprise.portrait.imageUrl, 120_000],
  ]) {
    assert.match(url, /^\/assets\/demo\/[\w-]+\.webp$/);
    const image = await readFile(new URL(`../../public${url}`, import.meta.url));
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
    assert.ok(image.length < maxBytes, url);
  }
});
