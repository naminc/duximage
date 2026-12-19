import { ProcessingError, type ImageInput, type InputFormat, type Size, type SourceInfo } from "./contracts";

export const limits = { fileBytes: 32 * 1024 * 1024, batchBytes: 160 * 1024 * 1024, count: 24, pixels: 24_000_000, edge: 8192 };

export function assertSize({ width, height }: Size) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new ProcessingError("invalid");
  if (width > limits.edge || height > limits.edge || width * height > limits.pixels) throw new ProcessingError("size");
}

export function parseHeader(bytes: ArrayBuffer): SourceInfo {
  const view = new DataView(bytes);
  if (view.byteLength < 12) throw new ProcessingError("invalid");
  const chars = (start: number, length: number) => new TextDecoder("ascii").decode(new Uint8Array(bytes, start, length));
  const make = (format: InputFormat, width: number, height: number): SourceInfo => {
    assertSize({ width, height });
    return { format, width, height };
  };

  if (view.byteLength >= 24 && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a && chars(12, 4) === "IHDR") {
    return make("image/png", view.getUint32(16), view.getUint32(20));
  }

  if (view.getUint16(0) === 0xffd8 && view.getUint8(2) === 0xff) {
    for (let index = 2; index + 4 < view.byteLength;) {
      if (view.getUint8(index++) !== 255) break;
      while (index < view.byteLength && view.getUint8(index) === 255) index++;
      if (index + 3 >= view.byteLength) break;
      const marker = view.getUint8(index++);
      if (marker === 0xd9 || marker === 0xda) break;
      const size = view.getUint16(index);
      if (size < 2 || index + size > view.byteLength) break;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && size >= 8) {
        return make("image/jpeg", view.getUint16(index + 5), view.getUint16(index + 3));
      }
      index += size;
    }
  }

  if (["GIF87a", "GIF89a"].includes(chars(0, 6))) {
    return make("image/gif", view.getUint16(6, true), view.getUint16(8, true));
  }

  if (view.byteLength >= 26 && chars(0, 2) === "BM") {
    const header = view.getUint32(14, true);
    if (header === 12) return make("image/bmp", view.getUint16(18, true), view.getUint16(20, true));
    if (header >= 40) return make("image/bmp", view.getInt32(18, true), Math.abs(view.getInt32(22, true)));
  }

  if (view.byteLength >= 30 && chars(0, 4) === "RIFF" && chars(8, 4) === "WEBP") {
    const chunk = chars(12, 4);
    if (chunk === "VP8X") {
      const uint24 = (offset: number) => view.getUint16(offset, true) + (view.getUint8(offset + 2) << 16);
      return make("image/webp", 1 + uint24(24), 1 + uint24(27));
    }
    if (chunk === "VP8 " && view.getUint8(23) === 0x9d && view.getUint16(24) === 0x012a) {
      return make("image/webp", view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    }
    if (chunk === "VP8L" && view.getUint8(20) === 0x2f) {
      const bits = view.getUint32(21, true);
      return make("image/webp", 1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff));
    }
  }

  if (chars(4, 4) === "ftyp") {
    const boxSize = view.getUint32(0);
    if (boxSize < 16 || boxSize > view.byteLength || boxSize > 4096) throw new ProcessingError("invalid");
    const brands = [chars(8, 4)];
    for (let i = 16; i + 4 <= boxSize; i += 4) brands.push(chars(i, 4));
    const format = brands.some(brand => brand === "avif" || brand === "avis") ? "image/avif" :
      brands.some(brand => ["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) ? "image/heic" : undefined;
    if (format) {
      let largest: SourceInfo | undefined;
      function visit(start: number, end: number, depth: number) {
        if (depth > 5) return;
        for (let offset = start; offset + 8 <= end;) {
          const size = view.getUint32(offset);
          if (size < 8 || offset + size > end) return;
          const type = chars(offset + 4, 4);
          if (type === "ispe" && size >= 20) {
            const info = make(format!, view.getUint32(offset + 12), view.getUint32(offset + 16));
            if (!largest || info.width * info.height > largest.width * largest.height) largest = info;
          }
          if (["meta", "iprp", "ipco"].includes(type)) visit(offset + (type === "meta" ? 12 : 8), offset + size, depth + 1);
          offset += size;
        }
      }
      visit(boxSize, view.byteLength, 0);
      if (largest) return largest;
    }
  }
  throw new ProcessingError("invalid");
}

export async function inspectInput(file: File): Promise<SourceInfo> {
  if (file.size > limits.fileBytes) throw new ProcessingError("size");
  return parseHeader(await file.arrayBuffer());
}

export async function createInput(file: File): Promise<ImageInput> {
  return { id: crypto.randomUUID(), file, info: await inspectInput(file) };
}

export function filename(name: string, extension: string, suffix = "") {
  const base = name.replace(/\.[^.]+$/u, "").normalize("NFKC").replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "_").trim().replace(/^[. ]+|[. ]+$/g, "").slice(0, 110) || "image";
  const safe = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:$|\.)/i.test(base) ? "_" + base : base;
  return safe + suffix + "." + extension;
}
