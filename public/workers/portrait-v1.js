// Same-origin only. The worker keeps the model session warm between photos;
// cancelling a job terminates the worker from the page and drops the session.
import * as ort from "/vendor/onnxruntime-1.30.0/ort.wasm.min.mjs";

let sessionPromise;

function getSession() {
  if (!sessionPromise) {
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = false;
    ort.env.wasm.wasmPaths = new URL("/vendor/onnxruntime-1.30.0/", globalThis.location.origin).href;
    sessionPromise = ort.InferenceSession.create("/models/portrait/u2netp-v1/model.onnx", {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    }).catch((error) => {
      sessionPromise = undefined;
      throw error;
    });
  }
  return sessionPromise;
}

globalThis.onmessage = async ({ data }) => {
  const jobId = data?.jobId;
  try {
    if (data?.type === "warmup") {
      await getSession();
      globalThis.postMessage({ type: "ready" });
      return;
    }
    if (!(data?.pixels instanceof Float32Array) || data.pixels.length !== 3 * 320 * 320) throw new Error("invalid-input");
    globalThis.postMessage({ jobId, phase: "loading" });
    const session = await getSession();
    globalThis.postMessage({ jobId, phase: "processing" });
    const input = new ort.Tensor("float32", data.pixels, [1, 3, 320, 320]);
    const output = await session.run({ [session.inputNames[0]]: input });
    const result = output[session.outputNames[0]];
    if (!(result.data instanceof Float32Array) || result.data.length !== 320 * 320) throw new Error("invalid-output");
    const mask = new Float32Array(result.data);
    input.dispose();
    for (const tensor of Object.values(output)) tensor.dispose();
    globalThis.postMessage({ jobId, mask }, [mask.buffer]);
  } catch {
    // Do not echo input, file metadata, internal URLs or raw runtime errors.
    globalThis.postMessage({ jobId, error: "暂时无法完成抠图，请重试或换一张照片。" });
  }
};
