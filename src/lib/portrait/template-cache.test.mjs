import assert from "node:assert/strict";
import test from "node:test";
import { composePortraitTemplate } from "./template.ts";

test("repeated portrait adjustments reuse decoded template artwork", async () => {
  const originals = {
    fetch: globalThis.fetch,
    createImageBitmap: globalThis.createImageBitmap,
    document: globalThis.document,
  };
  const fetched = [];
  const closed = [];
  try {
    globalThis.fetch = async (src) => {
      fetched.push(src);
      return { ok: true, blob: async () => new Blob([src], { type: "image/png" }) };
    };
    globalThis.createImageBitmap = async () => ({
      width: 100,
      height: 100,
      close() { closed.push(true); },
    });
    globalThis.document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          save() {}, translate() {}, rotate() {}, drawImage() {}, restore() {},
        }),
        toBlob: (callback) => callback(new Blob(["poster"], { type: "image/png" })),
      }),
    };
    const sticker = new Blob(["fictional portrait"], { type: "image/png" });
    const first = await composePortraitTemplate({ sticker, template: "balloon" });
    const second = await composePortraitTemplate({ sticker, template: "balloon", portrait: { centerX: 0.6 } });
    assert.equal(first.blob.type, "image/png");
    assert.equal(second.portrait.centerX, 0.6);
    assert.equal(fetched.length, 3, "the three template layers must load only once");
    assert.equal(closed.length, 2, "each private sticker bitmap must be released after composition");
  } finally {
    globalThis.fetch = originals.fetch;
    globalThis.createImageBitmap = originals.createImageBitmap;
    globalThis.document = originals.document;
  }
});
