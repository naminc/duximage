import type { ToolId } from "@/features/tools";

export const formats = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/bmp", "image/gif"] as const;
export type Format = typeof formats[number];
export type InputFormat = Format | "image/heic";
export type Size = { width: number; height: number };
export type SourceInfo = Size & { format: InputFormat };
export type Crop = { x: number; y: number; width: number; height: number };
export type FilterName = "brightness" | "contrast" | "saturation" | "exposure" | "temperature" | "grayscale" | "sepia" | "blur";
export type Options = {
  format: Format;
  quality: number;
  target: number;
  compression: "quality" | "target";
  resizeMode: "pixels" | "percent";
  width: number;
  height: number;
  percent: number;
  lock: boolean;
  preventUpscale: boolean;
  crop: Crop;
  ratio: string;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  filters: Record<FilterName, number>;
  watermarkType: "text" | "image";
  text: string;
  color: string;
  opacity: number;
  markAngle: number;
  fontSize: number;
  scale: number;
  position: string;
  repeat: boolean;
  overlay?: File;
  background: "transparent" | "solid" | "gradient" | "image";
  backgroundColor: string;
  gradientColor: string;
  paper: "a4" | "letter" | "a5";
  orientation: "portrait" | "landscape";
  margin: number;
  colors: number;
  colorSpace: "HEX" | "RGB" | "HSL";
};

export const defaultCrop: Crop = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
export function defaults(tool: ToolId): Options {
  return {
    format: tool === "compress" ? "image/jpeg" : tool === "convert" ? "image/webp" : "image/png",
    quality: 0.82, target: 250, compression: "quality",
    resizeMode: "pixels", width: 1200, height: 1200, percent: 50, lock: true, preventUpscale: true,
    crop: defaultCrop, ratio: "free", rotation: 0, flipX: false, flipY: false,
    filters: { brightness: 0, contrast: 0, saturation: 0, exposure: 0, temperature: 0, grayscale: 0, sepia: 0, blur: 0 },
    watermarkType: "text", text: "© DuxImage", color: "#ffffff", opacity: 0.55, markAngle: 0, fontSize: 54, scale: 25, position: "bottom-right", repeat: false,
    background: "transparent", backgroundColor: "#e9e1fa", gradientColor: "#8362e4",
    paper: "a4", orientation: "portrait", margin: 12, colors: 6, colorSpace: "HEX"
  };
}

export type ErrorCode = "invalid" | "size" | "decode" | "encoder" | "missing-overlay" | "missing-text" | "canvas" | "memory" | "ai" | "cancelled" | "clipboard";
export class ProcessingError extends Error {
  constructor(public readonly code: ErrorCode) { super(code); this.name = "ProcessingError"; }
}

export type InferenceEngine = "webgpu" | "wasm";
export type Progress = { stage: "download" | "model" | "processing" | "export"; value?: number; current?: number; total?: number; engine?: InferenceEngine };
export type Color = [number, number, number];
export type MetadataField = { name: string; value: string };
export type Result = {
  id: string; filename: string; sourceBytes: number; blob?: Blob; preview?: Blob;
  width?: number; height?: number; colors?: Color[]; metadata?: MetadataField[];
  targetMissed?: boolean; engine?: InferenceEngine;
};
export type ImageInput = { id: string; file: File; info: SourceInfo };
export type Request = { tool: ToolId; files: ImageInput[]; options: Options; kind: "process" | "preview" | "source" | "inspect"; previewEdge?: number; forceWasm?: boolean };
export type WorkerEvent =
  | { kind: "progress"; progress: Progress }
  | { kind: "result"; results: Result[] }
  | { kind: "error"; code: ErrorCode; filename?: string };
export type ExportConfig = Pick<Options, "format" | "quality">;
export type BrowserCapabilities = { workers: boolean; offscreen: boolean; webgpu: boolean; wasm: boolean; offline: boolean; clipboard: boolean };
export function capabilities(): BrowserCapabilities {
  return {
    workers: typeof Worker !== "undefined",
    offscreen: typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined",
    webgpu: typeof navigator !== "undefined" && "gpu" in navigator,
    wasm: typeof WebAssembly !== "undefined",
    offline: typeof navigator !== "undefined" && "serviceWorker" in navigator,
    clipboard: typeof navigator !== "undefined" && Boolean(navigator.clipboard)
  };
}
