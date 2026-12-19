import type * as Ort from "onnxruntime-web";
import { canvas, release, type Canvas, type Context } from "./canvas";
import { ProcessingError, type InferenceEngine, type Progress } from "./contracts";

const modelUrl = "/models/u2netp.onnx";
const modelBytes = 4_575_051;
type Runtime = typeof Ort;
type Session = Awaited<ReturnType<Runtime["InferenceSession"]["create"]>>;

function openCache() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("duximage-assets", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("models");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function cachedModel(value?: ArrayBuffer): Promise<ArrayBuffer | undefined> {
  let db: IDBDatabase | undefined;
  try {
    db = await openCache();
    const store = db.transaction("models", value ? "readwrite" : "readonly").objectStore("models");
    const key = "u2netp-f682da7d";
    if (value) {
      store.put(value, key);
      await new Promise<void>((resolve, reject) => {
        store.transaction.oncomplete = () => resolve();
        store.transaction.onerror = () => reject(store.transaction.error);
        store.transaction.onabort = () => reject(store.transaction.error);
      });
      return;
    }
    return await new Promise((resolve, reject) => {
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result instanceof ArrayBuffer && request.result.byteLength === modelBytes ? request.result : undefined);
      request.onerror = () => reject(request.error);
    });
  } catch { return undefined; }
  finally { db?.close(); }
}

async function loadModel(report: (progress: Progress) => void, signal?: AbortSignal) {
  report({ stage: "download", value: 0 });
  const hit = await cachedModel();
  if (hit) { report({ stage: "download", value: 1 }); return hit; }
  const response = await fetch(modelUrl, { signal });
  if (!response.ok || !response.body) throw new ProcessingError("ai");
  const reader = response.body.getReader();
  const bytes = new Uint8Array(modelBytes);
  let offset = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      bytes.set(part.value, offset);
      offset += part.value.length;
      report({ stage: "download", value: offset / modelBytes });
    }
  } finally { reader.releaseLock(); }
  if (offset !== modelBytes) throw new ProcessingError("ai");
  await cachedModel(bytes.buffer);
  return bytes.buffer;
}

async function createSession(model: ArrayBuffer, backend: InferenceEngine, signal?: AbortSignal) {
  const prefix = new URL("/runtime/", location.origin).href;
  // The default bundle pairs with JSEP. The WebGPU-only bundle uses a different WASM build.
  const bundle = prefix + (backend === "webgpu" ? "ort.min.mjs" : "ort.wasm.min.mjs");
  const ort: Runtime = await import(/* webpackIgnore: true */ bundle);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  const wasm = "ort-wasm-simd-threaded" + (backend === "webgpu" ? ".jsep" : "");
  const mjs = prefix + wasm + ".mjs";
  if (backend === "webgpu") {
    const compressed = await fetch(prefix + wasm + ".wasm.gz.bin", { signal });
    if (!compressed.ok || !compressed.body) throw new ProcessingError("ai");
    const binary = await new Response(compressed.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    ort.env.wasm.wasmBinary = binary;
    ort.env.wasm.wasmPaths = { mjs };
  } else {
    ort.env.wasm.wasmPaths = { mjs, wasm: prefix + wasm + ".wasm" };
  }
  const session = await ort.InferenceSession.create(model, { executionProviders: [backend], graphOptimizationLevel: "all" });
  return { ort, session, backend };
}

export async function segmenter(report: (progress: Progress) => void, signal?: AbortSignal, forceWasm = false) {
  const model = await loadModel(report, signal);
  let current: { ort: Runtime; session: Session; backend: InferenceEngine } | undefined;
  async function start(backend: InferenceEngine) {
    report({ stage: "model", engine: backend });
    current = await createSession(model, backend, signal);
    return current;
  }
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ info?: { isFallbackAdapter?: boolean } } | null> } }).gpu;
  if (!forceWasm && gpu && typeof DecompressionStream !== "undefined") {
    report({ stage: "model", engine: "webgpu" });
    try {
      const adapter = await gpu.requestAdapter();
      if (adapter && !adapter.info?.isFallbackAdapter) await start("webgpu");
    }
    catch { signal?.throwIfAborted(); }
  }
  if (!current) await start("wasm");

  async function infer(surface: Canvas) {
    signal?.throwIfAborted();
    const size = 320;
    const sample = canvas(size, size);
    sample.context.drawImage(surface, 0, 0, size, size);
    const data = sample.context.getImageData(0, 0, size, size).data;
    release(sample.surface);
    const plane = size * size;
    const values = new Float32Array(plane * 3);
    let max = 1;
    for (let i = 0; i < data.length; i += 4) max = Math.max(max, data[i], data[i + 1], data[i + 2]);
    const means = [0.485, 0.456, 0.406], scales = [0.229, 0.224, 0.225];
    for (let channel = 0; channel < 3; channel++) {
      for (let i = 0; i < plane; i++) values[channel * plane + i] = (data[i * 4 + channel] / max - means[channel]) / scales[channel];
    }

    async function run(runtime: NonNullable<typeof current>) {
      const { ort, session } = runtime;
      const tensor = new ort.Tensor("float32", values, [1, 3, size, size]);
      const outputName = session.outputNames[0];
      try {
        const outputs = await session.run({ [session.inputNames[0]]: tensor }, [outputName]);
        try {
          const prediction = await outputs[outputName].getData();
          if (!(prediction instanceof Float32Array) || prediction.length !== plane) throw new ProcessingError("ai");
          let low = Infinity, high = -Infinity;
          for (const value of prediction) { low = Math.min(low, value); high = Math.max(high, value); }
          return prediction.map(value => (value - low) / Math.max(high - low, 1e-6));
        } finally { Object.values(outputs).forEach(output => output.dispose()); }
      } finally { tensor.dispose(); }
    }

    let mask: Float32Array;
    try { mask = await run(current!); }
    catch {
      signal?.throwIfAborted();
      if (current?.backend !== "webgpu") throw new ProcessingError("ai");
      await current.session.release().catch(() => {});
      current = undefined;
      mask = await run(await start("wasm"));
    }
    signal?.throwIfAborted();
    const stencil = canvas(size, size);
    const alpha = stencil.context.createImageData(size, size);
    for (let i = 0; i < mask.length; i++) alpha.data[i * 4 + 3] = Math.round(mask[i] * 255);
    stencil.context.putImageData(alpha, 0, 0);
    return { stencil: stencil.surface, engine: current!.backend };
  }
  return { infer, dispose: () => current?.session.release() };
}

export function applyAlpha(context: Context, stencil: Canvas) {
  context.globalCompositeOperation = "destination-in";
  context.drawImage(stencil, 0, 0, context.canvas.width, context.canvas.height);
  context.globalCompositeOperation = "source-over";
}
