import { assertSize } from "./validate";
import type { Crop, Options, Size } from "./contracts";

export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
export const displayBytes = (bytes: number, locale = "en") => {
  const unit = bytes >= 1024 * 1024 ? "MB" : bytes >= 1024 ? "KB" : "B";
  const divisor = unit === "MB" ? 1024 * 1024 : unit === "KB" ? 1024 : 1;
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(bytes / divisor) + " " + unit;
};
export function fit(size: Size, width: number, height: number, upscale: boolean): Size {
  const ratio = Math.min(width / size.width, height / size.height, upscale ? Infinity : 1);
  return { width: Math.max(1, Math.round(size.width * ratio)), height: Math.max(1, Math.round(size.height * ratio)) };
}
export function resizeSize(original: Size, options: Options): Size {
  const w = Math.max(1, Math.round(options.width));
  const h = Math.max(1, Math.round(options.height));
  const limit = options.preventUpscale;
  const size = options.resizeMode === "percent" ? fit(original, original.width * options.percent / 100, original.height * options.percent / 100, !limit) :
    options.lock ? fit(original, w, h, !limit) :
    { width: limit ? Math.min(w, original.width) : w, height: limit ? Math.min(h, original.height) : h };
  assertSize(size);
  return size;
}

export function rotatedSize(size: Size, rotation: number): Size {
  return rotation % 180 ? { width: size.height, height: size.width } : size;
}
export function constrainCrop(candidate: Crop, size: Size, ratio: string): Crop {
  const x = clamp(candidate.x, 0, 0.99);
  const y = clamp(candidate.y, 0, 0.99);
  let width = clamp(candidate.width, 0.01, 1 - x);
  let height = clamp(candidate.height, 0.01, 1 - y);
  if (ratio !== "free") {
    const [w, h] = ratio.split(":").map(Number);
    const relative = (w / h) * (size.height / size.width);
    width = Math.min(width, (1 - y) * relative);
    height = width / relative;
  }
  return { x, y, width, height };
}
export function cropPixels(crop: Crop, size: Size) {
  const x = Math.min(size.width - 1, Math.round(crop.x * size.width));
  const y = Math.min(size.height - 1, Math.round(crop.y * size.height));
  return {
    x, y,
    width: clamp(Math.round(crop.width * size.width), 1, size.width - x),
    height: clamp(Math.round(crop.height * size.height), 1, size.height - y)
  };
}
