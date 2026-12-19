import { describe, expect, it } from "vitest";
import { bmpBytes, underTarget } from "@/lib/codecs";
import { defaults, ProcessingError } from "@/lib/contracts";
import { constrainCrop, cropPixels, fit, resizeSize, rotatedSize } from "@/lib/geometry";
import { colorValue, dominantColors, paletteFile } from "@/lib/palette";
import { assertSize, filename, inspectInput, parseHeader } from "@/lib/validate";

describe("image validation", () => {
  const bmp = bmpBytes({ width: 2, height: 1, data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]) });
  it("writes valid header dimensions, row padding and BGR pixels for BMP", () => {
    expect(parseHeader(bmp)).toEqual({ format: "image/bmp", width: 2, height: 1 });
    expect([...new Uint8Array(bmp).slice(54)]).toEqual([0, 0, 255, 255, 0, 0, 0, 0]);
  });
  it("checks signatures independently of extensions and declared MIME", async () => {
    await expect(inspectInput(new File(["<svg onload='alert(1)'></svg>"], "photo.png", { type: "image/png" }))).rejects.toMatchObject({ code: "invalid" });
    await expect(inspectInput(new File([bmp], "photo.jpg", { type: "image/jpeg" }))).resolves.toMatchObject({ format: "image/bmp" });
  });
  it("rejects clipped headers and oversized pixel dimensions", () => {
    expect(() => parseHeader(bmp.slice(0, 18))).toThrow(ProcessingError);
    expect(() => assertSize({ width: 6000, height: 6000 })).toThrow("size");
  });
  it("sanitizes paths, controls and reserved names", () => {
    expect(filename("../x\\bad\u202e.png", "webp", "-safe")).toBe("_x_bad_-safe.webp");
    expect(filename("COM1.JPG", "png")).toBe("_COM1.png");
  });
});

describe("geometry", () => {
  it("fits each image while respecting its aspect ratio and no-upscaling", () => {
    expect(fit({ width: 100, height: 50 }, 10, 10, true)).toEqual({ width: 10, height: 5 });
    expect(resizeSize({ width: 100, height: 50 }, { ...defaults("resize"), width: 240, height: 90 })).toEqual({ width: 100, height: 50 });
    expect(resizeSize({ width: 100, height: 50 }, { ...defaults("resize"), resizeMode: "percent", percent: 250, preventUpscale: false })).toEqual({ width: 250, height: 125 });
  });
  it("keeps a fixed crop inside a rotated image", () => {
    const size = rotatedSize({ width: 100, height: 50 }, 90);
    const cut = constrainCrop({ x: 0.1, y: 0.3, width: 0.9, height: 0.9 }, size, "1:1");
    expect(cropPixels(cut, size)).toEqual({ x: 5, y: 30, width: 45, height: 45 });
  });
});

describe("target mode and palette", () => {
  it("finds a high-quality result under target and identifies minimum-size output", async () => {
    const encode = async (quality: number) => new Blob([new Uint8Array(100 + Math.round(1000 * quality))]);
    expect((await underTarget(encode, 500)).size).toBeGreaterThanOrEqual(495);
    expect((await underTarget(encode, 500)).size).toBeLessThanOrEqual(500);
    expect((await underTarget(encode, 20)).size).toEqual(110);
  });
  it("ranks colors by dominance, skips transparent pixels, and serializes formats", () => {
    const samples = new Uint8ClampedArray([255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 0, 255, 0, 0]);
    const colors = dominantColors(samples, 3);
    expect(colors).toEqual([[255, 0, 0], [0, 0, 255]]);
    expect(colorValue(colors[0], "HSL")).toBe("hsl(0, 100%, 50%)");
    expect(paletteFile(colors, "HEX", "css")).toContain("--color-2: #0000FF;");
  });
});
