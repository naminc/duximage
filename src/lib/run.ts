import { capabilities, ProcessingError, type Progress, type Request, type Result, type WorkerEvent } from "./contracts";

export function run(request: Request, signal: AbortSignal, report: (progress: Progress) => void = () => {}): Promise<Result[]> {
  signal.throwIfAborted();
  const support = capabilities();
  if (!support.workers || !support.offscreen) return runOnPage(request, signal, report);
  let worker: Worker;
  try { worker = new Worker(new URL("../workers/image.worker.ts", import.meta.url)); }
  catch { return runOnPage(request, signal, report); }
  return new Promise((resolve, reject) => {
    let gpuTimer: ReturnType<typeof setTimeout> | undefined;
    let waitingForGpu = false;
    const close = () => {
      clearTimeout(gpuTimer);
      worker.terminate();
      signal.removeEventListener("abort", abort);
    };
    const abort = () => { close(); reject(new ProcessingError("cancelled")); };
    const retryOnWasm = () => {
      close();
      void Promise.resolve().then(() => run({ ...request, forceWasm: true }, signal, report)).then(resolve, reject);
    };
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = (event: MessageEvent<WorkerEvent>) => {
      const result = event.data;
      if (result.kind === "progress") {
        if (result.progress.engine) waitingForGpu = result.progress.engine === "webgpu";
        clearTimeout(gpuTimer);
        // A stalled GPU driver can leave a browser inference promise pending indefinitely.
        if (waitingForGpu) gpuTimer = setTimeout(retryOnWasm, 45_000);
        report(result.progress);
        return;
      }
      close();
      if (result.kind === "result") resolve(result.results);
      else if (result.code === "decode" && request.files.some(file => file.info.format === "image/heic")) void runOnPage(request, signal, report).then(resolve, reject);
      else reject(Object.assign(new ProcessingError(result.code), { filename: result.filename }));
    };
    worker.onerror = () => { close(); void runOnPage(request, signal, report).then(resolve, reject); };
    worker.postMessage(request);
  });
}

async function runOnPage(request: Request, signal: AbortSignal, report: (progress: Progress) => void) {
  const { execute } = await import("./processing");
  await new Promise<void>(resolve => setTimeout(resolve, 16));
  signal.throwIfAborted();
  return execute(request, report, signal);
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob.slice(0, blob.size, "application/octet-stream"));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  window.setTimeout(() => { link.remove(); URL.revokeObjectURL(url); }, 15_000);
}

export async function zipResults(results: Result[], signal: AbortSignal, report: (progress: Progress) => void) {
  const { default: Zip } = await import("jszip");
  const archive = new Zip();
  const used = new Set<string>();
  for (const result of results) {
    if (!result.blob) continue;
    const extension = result.filename.slice(result.filename.lastIndexOf("."));
    const basename = result.filename.slice(0, -extension.length);
    let name = result.filename;
    let index = 2;
    while (used.has(name.toLowerCase())) name = basename + "-" + index++ + extension;
    used.add(name.toLowerCase());
    archive.file(name, result.blob);
  }
  return archive.generateAsync({ type: "blob", compression: "STORE" }, progress => {
    if (signal.aborted) throw new ProcessingError("cancelled");
    report({ stage: "export", value: progress.percent / 100 });
  });
}
