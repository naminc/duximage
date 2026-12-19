import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const model = await readFile("public/models/u2netp.onnx");
if (createHash("sha256").update(model).digest("hex") !== "f682da7d57ea59c2208e0b2d4c4b60f393e38a4a8badf83288d54f94e4e9bbea") {
  throw new Error("The local U²-Netp artifact failed its integrity check.");
}

const dist = "node_modules/onnxruntime-web/dist/";
const runtime = "public/runtime/";
await mkdir(runtime, { recursive: true });
await Promise.all([
  "ort.wasm.min.mjs", "ort.min.mjs", "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.jsep.mjs"
].map(name => copyFile(dist + name, runtime + name)));
const gpu = "ort-wasm-simd-threaded.jsep.wasm";
const name = runtime + gpu + ".gz.bin";
const [current, source] = await Promise.all([stat(name).catch(() => undefined), stat(dist + gpu)]);
if (!current || current.mtimeMs < source.mtimeMs) {
  await writeFile(name, gzipSync(await readFile(dist + gpu), { level: 5 }));
}
