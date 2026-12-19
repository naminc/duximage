import { canvas, nativeBlob, release, type Canvas, type Context } from "./canvas";
import { ProcessingError, type Format, type Options } from "./contracts";
import { clamp } from "./geometry";

let avifEncoder: ReturnType<typeof import("@jsquash/avif/codec/enc/avif_enc.js")["default"]> | undefined;
let pngOptimizer: Promise<typeof import("@jsquash/oxipng/codec/pkg/squoosh_oxipng.js")> | undefined;

export const extensions: Record<Format, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/bmp": "bmp", "image/gif": "gif"
};

export function bmpBytes(image: Pick<ImageData, "width" | "height" | "data">) {
  const { data, width, height } = image;
  const stride = Math.ceil(width * 3 / 4) * 4;
  const bytes = new ArrayBuffer(54 + stride * height);
  const view = new DataView(bytes);
  view.setUint16(0, 0x424d);
  view.setUint32(2, bytes.byteLength, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, stride * height, true);
  const output = new Uint8Array(bytes);
  for (let y = 0; y < height; y++) {
    const row = 54 + stride * (height - 1 - y);
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const out = row + x * 3;
      output[out] = data[index + 2];
      output[out + 1] = data[index + 1];
      output[out + 2] = data[index];
    }
  }
  return bytes;
}

async function flat<T>(surface: Canvas, action: (surface: Canvas, context: Context) => T | Promise<T>) {
  const white = canvas(surface.width, surface.height);
  white.context.fillStyle = "#ffffff";
  white.context.fillRect(0, 0, surface.width, surface.height);
  white.context.drawImage(surface, 0, 0);
  try { return await action(white.surface, white.context); }
  finally { release(white.surface); }
}

export async function encode(surface: Canvas, context: Context, format: Format, quality: number) {
  try {
    if (format === "image/jpeg") return await flat(surface, white => nativeBlob(white, format, quality));
    if (format === "image/bmp") return await flat(surface, (_, ctx) => new Blob([bmpBytes(ctx.getImageData(0, 0, surface.width, surface.height))], { type: format }));
    if (format === "image/avif") {
      const [{ default: init }, { defaultOptions }] = await Promise.all([
        import("@jsquash/avif/codec/enc/avif_enc.js"),
        import("@jsquash/avif/meta.js")
      ]);
      avifEncoder ??= init();
      const avif = await avifEncoder;
      const pixels = context.getImageData(0, 0, surface.width, surface.height);
      const bytes = avif.encode(new Uint8Array(pixels.data.buffer), surface.width, surface.height, { ...defaultOptions, quality: Math.round(quality * 100), speed: 8 });
      if (!bytes) throw new ProcessingError("encoder");
      return new Blob([new Uint8Array(bytes)], { type: format });
    }
    if (format === "image/gif") {
      const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
      const { data, width, height } = context.getImageData(0, 0, surface.width, surface.height);
      const palette = quantize(data, 256, { format: "rgba4444", oneBitAlpha: true, clearAlphaThreshold: 127 });
      const transparentIndex = palette.findIndex(color => color[3] === 0);
      const indexed = applyPalette(data, palette, "rgba4444");
      const gif = GIFEncoder();
      gif.writeFrame(indexed, width, height, { palette, transparent: transparentIndex !== -1, transparentIndex: Math.max(0, transparentIndex) });
      gif.finish();
      return new Blob([gif.bytes()], { type: format });
    }
    return await nativeBlob(surface, format, quality);
  } catch (error) {
    if (error instanceof ProcessingError) throw error;
    throw new ProcessingError(error instanceof RangeError ? "memory" : "encoder");
  }
}

export async function underTarget(encodeAt: (quality: number) => Promise<Blob>, bytes: number) {
  const bestQuality = await encodeAt(1);
  if (bestQuality.size <= bytes) return bestQuality;
  let best = await encodeAt(0.01);
  let low = 0.01;
  let high = 1;
  for (let index = 0; index < 8; index++) {
    const middle = (low + high) / 2;
    const trial = await encodeAt(middle);
    if (trial.size <= bytes) { low = middle; best = trial; }
    else { high = middle; if (best.size > bytes && trial.size < best.size) best = trial; }
  }
  return best;
}

export async function compress(surface: Canvas, context: Context, options: Options) {
  const { quality, format } = options;
  if (format === "image/png") {
    const original = await nativeBlob(surface, format);
    try {
      pngOptimizer ??= import("@jsquash/oxipng/codec/pkg/squoosh_oxipng.js").then(async module => {
        await module.default();
        return module;
      });
      const { optimise } = await pngOptimizer;
      const level = options.compression === "target" ? 4 : 2;
      const bytes = optimise(new Uint8Array(await original.arrayBuffer()), level, false, false);
      const optimized = new Blob([new Uint8Array(bytes)], { type: format });
      return optimized.size < original.size ? optimized : original;
    } catch { return original; }
  }
  if (options.compression !== "target") return encode(surface, context, format, quality);
  return underTarget(value => encode(surface, context, format, value), clamp(options.target, 1, 32_768) * 1024);
}
