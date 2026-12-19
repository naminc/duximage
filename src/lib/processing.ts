import { canvas, decode, nativeBlob, previewBlob, release, render, type Canvas } from "./canvas";
import { compress, encode, extensions } from "./codecs";
import { ProcessingError, type ImageInput, type Options, type Progress, type Request, type Result } from "./contracts";
import { applyFilters, replaceBackground, transform, watermark } from "./effects";
import { constrainCrop, cropPixels, fit, resizeSize, rotatedSize } from "./geometry";
import { dominantColors } from "./palette";
import { createInput, filename, limits } from "./validate";

type Reporter = (progress: Progress) => void;
type Segmenter = Awaited<ReturnType<typeof import("./segmentation")["segmenter"]>>;
type Overlay = Awaited<ReturnType<typeof decode>>;
const suffixes = { compress: "-compressed", convert: "", resize: "-resized", crop: "-cropped", watermark: "-watermarked", filters: "-filtered", "remove-background": "-cutout", "remove-metadata": "-clean", "color-palette": "", "image-to-pdf": "" };

async function metadata(file: File) {
  try {
    const { default: exifr } = await import("exifr");
    const values: Record<string, unknown> | undefined = await exifr.parse(file, {
      tiff: true, exif: true, gps: true, iptc: true, xmp: true, icc: true, ifd1: true, mergeOutput: true
    });
    return Object.entries(values ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([name, value]) => {
      const display = value instanceof Date ? value.toISOString() :
        ArrayBuffer.isView(value) ? value.byteLength + " B" :
        value && typeof value === "object" ? JSON.stringify(value) : String(value);
      return { name, value: display?.slice(0, 180) ?? "" };
    });
  } catch { return []; }
}

function cropped(surface: Canvas, options: Options, original: { width: number; height: number }) {
  const oriented = transform(surface, options.rotation, options.flipX, options.flipY);
  const crop = constrainCrop(options.crop, rotatedSize(original, options.rotation), options.ratio);
  const area = cropPixels(crop, oriented);
  const out = canvas(area.width, area.height);
  out.context.drawImage(oriented, area.x, area.y, area.width, area.height, 0, 0, area.width, area.height);
  release(oriented);
  return out.surface;
}

async function pdf(files: ImageInput[], options: Options, report: Reporter, signal?: AbortSignal): Promise<Result[]> {
  const { PDFDocument } = await import("pdf-lib");
  const document = await PDFDocument.create();
  document.setTitle("DuxImage");
  document.setCreator("DuxImage");
  const pageSizes = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28] };
  const [short, long] = pageSizes[options.paper];
  const width = options.orientation === "landscape" ? long : short;
  const height = options.orientation === "landscape" ? short : long;
  const margin = Math.min(options.margin * 72 / 25.4, Math.min(width, height) / 2 - 6);
  let bytes = 0;
  for (const [index, input] of files.entries()) {
    signal?.throwIfAborted();
    report({ stage: "processing", current: index + 1, total: files.length, value: index / files.length });
    const decoded = await decode(input);
    try {
      const { surface, context } = render(decoded.image, decoded, 2800);
      try {
        const jpg = await encode(surface, context, "image/jpeg", options.quality);
        bytes += jpg.size;
        if (bytes > limits.batchBytes) throw new ProcessingError("memory");
        const picture = await document.embedJpg(await jpg.arrayBuffer());
        const page = document.addPage([width, height]);
        const scale = Math.min((width - margin * 2) / picture.width, (height - margin * 2) / picture.height);
        const w = picture.width * scale, h = picture.height * scale;
        page.drawImage(picture, { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h });
      } finally { release(surface); }
    } finally { decoded.close(); }
  }
  report({ stage: "export", value: 0.95 });
  const bytesOut = new Uint8Array(await document.save());
  return [{ id: "pdf", filename: "duximage.pdf", sourceBytes: files.reduce((total, file) => total + file.file.size, 0), blob: new Blob([bytesOut], { type: "application/pdf" }) }];
}

async function processOne(input: ImageInput, request: Request, overlay?: Overlay, model?: Segmenter): Promise<Result> {
  const { options, tool, kind } = request;
  const result: Result = { id: input.id, filename: filename(input.file.name, extensions[options.format], suffixes[tool]), sourceBytes: input.file.size };
  if (kind === "inspect") return { ...result, metadata: await metadata(input.file) };
  const decoded = await decode(input);
  let surface: Canvas | undefined;
  try {
    const isPreview = kind === "preview" || kind === "source";
    const original = { width: decoded.width, height: decoded.height };
    if (kind === "source") {
      surface = render(decoded.image, original, request.previewEdge ?? 960).surface;
      return { ...result, ...original, preview: await nativeBlob(surface, "image/png") };
    }
    if (tool === "color-palette") {
      const { surface: sample, context } = render(decoded.image, original, 160);
      try { return { ...result, colors: dominantColors(context.getImageData(0, 0, sample.width, sample.height).data, options.colors), ...original }; }
      finally { release(sample); }
    }

    const destination = tool === "resize" ? resizeSize(original, options) : original;
    const previewEdge = isPreview ? request.previewEdge ?? 800 : undefined;
    const renderSize = previewEdge ? fit(destination, previewEdge, previewEdge, false) : destination;
    const initial = render(decoded.image, renderSize);
    surface = initial.surface;
    const renderScale = surface.width / destination.width;
    if (tool === "crop") {
      surface = cropped(surface, options, original);
    } else if (tool === "filters") {
      applyFilters(initial.context, options.filters, renderScale);
    } else if (tool === "watermark") {
      watermark(initial.context, options, renderScale, overlay);
    } else if (tool === "remove-background" && model) {
      const { stencil, engine } = await model.infer(surface);
      try {
        const { applyAlpha } = await import("./segmentation");
        applyAlpha(initial.context, stencil);
      } finally { release(stencil); }
      replaceBackground(surface, initial.context, options, overlay);
      result.engine = engine;
    }
    if (isPreview) return { ...result, width: surface.width, height: surface.height, preview: await nativeBlob(surface, "image/png") };
    const context = surface === initial.surface ? initial.context : surface.getContext("2d") as typeof initial.context;
    const blob = tool === "compress" ? await compress(surface, context, options) : await encode(surface, context, options.format, options.quality);
    const tags = tool === "remove-metadata" ? await metadata(input.file) : undefined;
    const targetMissed = tool === "compress" && options.compression === "target" && blob.size > options.target * 1024;
    const preview = options.format === "image/avif" || options.format === "image/bmp" || options.format === "image/gif" ? await previewBlob(surface) : undefined;
    return { ...result, width: surface.width, height: surface.height, blob, preview, metadata: tags, targetMissed };
  } finally { if (surface) release(surface); decoded.close(); }
}

export async function execute(request: Request, report: Reporter, signal?: AbortSignal) {
  let overlay: Overlay | undefined;
  let model: Segmenter | undefined;
  const { options, files, tool, kind } = request;
  try {
    if (tool === "image-to-pdf" && kind === "process") return await pdf(files, options, report, signal);
    const hasOverlay = (tool === "watermark" && options.watermarkType === "image") || (tool === "remove-background" && options.background === "image");
    if (hasOverlay && (kind === "preview" || kind === "process")) {
      if (!options.overlay) throw new ProcessingError("missing-overlay");
      overlay = await decode(await createInput(options.overlay));
    }
    if (tool === "remove-background" && kind === "process") {
      try {
        const { segmenter } = await import("./segmentation");
        model = await segmenter(report, signal, request.forceWasm);
      } catch { signal?.throwIfAborted(); throw new ProcessingError("ai"); }
    }
    const results: Result[] = [];
    let bytes = 0;
    for (const [index, input] of files.entries()) {
      signal?.throwIfAborted();
      report({ stage: "processing", current: index + 1, total: files.length, value: index / files.length });
      try {
        const result = await processOne(input, request, overlay, model);
        bytes += (result.blob?.size ?? 0) + (result.preview?.size ?? 0);
        if (bytes > limits.batchBytes) throw new ProcessingError("memory");
        results.push(result);
      } catch (error) {
        if (error instanceof Error) Object.assign(error, { filename: input.file.name });
        throw error;
      }
    }
    return results;
  } finally { overlay?.close(); await model?.dispose()?.catch(() => {}); }
}

export function errorDetails(error: unknown) {
  const code = error instanceof ProcessingError ? error.code : error instanceof RangeError ? "memory" : error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "decode";
  const filename = typeof error === "object" && error && "filename" in error && typeof error.filename === "string" ? error.filename : undefined;
  return { code, filename } as const;
}
