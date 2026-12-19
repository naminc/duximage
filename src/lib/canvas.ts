import { ProcessingError, type Size, type ImageInput } from "./contracts";
import { fit } from "./geometry";
import { assertSize } from "./validate";

export type Canvas = OffscreenCanvas | HTMLCanvasElement;
export type Context = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
type Decoded = Size & { image: CanvasImageSource; close: () => void };

export function canvas(width: number, height: number) {
  assertSize({ width, height });
  const surface = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(width, height) : document.createElement("canvas");
  if (surface.width !== width) surface.width = width;
  if (surface.height !== height) surface.height = height;
  const context = surface.getContext("2d") as Context | null;
  if (!context) throw new ProcessingError("canvas");
  context.imageSmoothingQuality = "high";
  return { surface, context };
}

function bitmapSource(bitmap: ImageBitmap): Decoded {
  try { assertSize(bitmap); }
  catch (error) { bitmap.close(); throw error; }
  return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
}

export async function decode(input: ImageInput): Promise<Decoded> {
  const blob = input.file.slice(0, input.file.size, input.info.format);
  if (typeof createImageBitmap !== "undefined") {
    try {
      return bitmapSource(await createImageBitmap(blob, { imageOrientation: "from-image" }));
    } catch (error) {
      if (error instanceof ProcessingError) throw error;
      if (input.info.format === "image/avif") {
        try {
          const { default: decodeAvif } = await import("@jsquash/avif/decode.js");
          const data = await decodeAvif(await blob.arrayBuffer()); if (!data) throw new ProcessingError('decode');
          const { context, surface } = canvas(data.width, data.height);
          context.putImageData(data, 0, 0);
          return { image: surface, width: data.width, height: data.height, close: () => release(surface) };
        } catch (error) { if (error instanceof ProcessingError) throw error; }
      }
    }
  }
  if (typeof Image === "undefined") throw new ProcessingError("decode");
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    assertSize({ width: image.naturalWidth, height: image.naturalHeight });
    return { image, width: image.naturalWidth, height: image.naturalHeight, close: () => { image.src = ""; } };
  } catch (error) {
    throw error instanceof ProcessingError ? error : new ProcessingError("decode");
  } finally { URL.revokeObjectURL(url); }
}

export function render(image: CanvasImageSource, size: Size, edge?: number) {
  const { width, height } = edge ? fit(size, edge, edge, false) : size;
  const { context, surface } = canvas(width, height);
  context.drawImage(image, 0, 0, width, height);
  return { context, surface };
}

export function release(surface: Canvas) {
  surface.width = 1;
  surface.height = 1;
}

export async function nativeBlob(surface: Canvas, type: string, quality?: number) {
  const blob = "convertToBlob" in surface
    ? await surface.convertToBlob({ type, quality })
    : await new Promise<Blob | null>(resolve => surface.toBlob(resolve, type, quality));
  if (!blob || blob.type !== type) throw new ProcessingError("encoder");
  return blob;
}

export async function previewBlob(surface: Canvas) {
  if (surface.width <= 900 && surface.height <= 900) return nativeBlob(surface, "image/png");
  const preview = render(surface, surface, 900).surface;
  try { return await nativeBlob(preview, "image/png"); }
  finally { release(preview); }
}
