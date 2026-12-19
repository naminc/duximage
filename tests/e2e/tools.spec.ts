import { expect, test, type Page, type Download } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { parseHeader } from "../../src/lib/validate";

const sample = "public/images/iris-original.webp";
async function upload(page: Page, file: Parameters<ReturnType<Page["getByLabel"]>["setInputFiles"]>[0] = sample) {
  await page.getByLabel("Choose image files").setInputFiles(file);
  await expect(page.getByRole("list", { name: "Selected files" })).toBeVisible();
}
async function openSettings(page: Page) {
  const toggle = page.getByRole("button", { name: "Settings", exact: true });
  if (await toggle.isVisible()) await toggle.click();
}
async function exported(page: Page, name = "Download image") {
  const role = name === "Download image" || name === "Download PDF" ? "link" : "button";
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole(role, { name, exact: true }).click()]);
  return download;
}
async function contents(download: Download) {
  return new Uint8Array(await readFile((await download.path())!));
}

test("compresses a real image locally, previews it, and reports its size", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const unexpected: string[] = [];
  page.on("request", request => {
    const url = request.url();
    if (url.startsWith("http") && (new URL(url).origin !== origin || !["GET", "HEAD"].includes(request.method()) || request.postDataBuffer() || url.includes("iris-original.webp"))) unexpected.push(request.method() + " " + url);
  });
  await page.goto("/compress/");
  await upload(page);
  await openSettings(page);
  const quality = page.getByRole("slider", { name: "Quality" });
  await quality.press("Home");
  for (let index = 0; index < 29; index++) await quality.press("ArrowRight");
  await page.getByRole("button", { name: "Compress images", exact: true }).click();
  const download = await exported(page);
  const bytes = await contents(download);
  expect(download.suggestedFilename()).toBe("iris-original-compressed.jpg");
  expect(parseHeader(bytes.buffer)).toMatchObject({ width: 1000, height: 667, format: "image/jpeg" });
  expect(bytes.length).toBeLessThan((await readFile(sample)).length);
  await expect(page.getByLabel("Compare original and output")).toBeVisible();
  await expect(page.getByText("Size reduction")).toBeVisible();
  expect(unexpected).toEqual([]);
});

test("validates corrupted and unsafe files, then recovers without reloading", async ({ page }) => {
  await page.goto("/convert/");
  await page.getByLabel("Choose image files").setInputFiles({ name: "unsafe.png", mimeType: "image/png", buffer: Buffer.from("<svg><script>bad()</script></svg>") });
  const alert = page.getByRole("region", { name: "Output" }).getByRole("alert");
  await expect(alert).toContainText("invalid image header");
  await upload(page);
  await expect(alert).toHaveCount(0);
  await openSettings(page);
  await page.getByLabel("Output format").selectOption("image/bmp");
  await page.getByRole("button", { name: "Convert images", exact: true }).click();
  expect(parseHeader((await contents(await exported(page))).buffer).format).toBe("image/bmp");
});

test("re-encodes only the first frame of an animated GIF and meets a target size", async ({ page }) => {
  await page.goto("/convert/");
  await upload(page, "tests/fixtures/animated.gif");
  await openSettings(page);
  await page.getByLabel("Output format").selectOption("image/png");
  await page.getByRole("button", { name: "Convert images", exact: true }).click();
  const bytes = await contents(await exported(page));
  expect(parseHeader(bytes.buffer)).toMatchObject({ format: "image/png", width: 48, height: 32 });
  const pixel = await page.evaluate(async data => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return Array.from(context.getImageData(10, 10, 1, 1).data);
  }, Array.from(bytes));
  expect(pixel).toEqual([255, 0, 0, 255]);

  await page.goto("/compress/");
  await upload(page);
  await openSettings(page);
  await page.getByLabel("Compression mode").selectOption("target");
  await page.getByLabel("Target size (KB)").fill("40");
  await page.getByRole("button", { name: "Compress images", exact: true }).click();
  expect((await contents(await exported(page))).byteLength).toBeLessThanOrEqual(40 * 1024);
});

test("adjusts aspect-locked dimensions and exports a batch ZIP", async ({ page }) => {
  const bytes = await readFile(sample);
  await page.goto("/resize/");
  await upload(page, [{ name: "first.webp", mimeType: "image/webp", buffer: bytes }, { name: "second.webp", mimeType: "image/webp", buffer: bytes }]);
  await openSettings(page);
  await page.getByLabel("Width (px)").fill("200");
  await page.getByLabel("Height (px)").fill("200");
  await page.getByRole("button", { name: "Resize images", exact: true }).click();
  const result = parseHeader((await contents(await exported(page))).buffer);
  expect(result).toEqual({ width: 200, height: 133, format: "image/png" });
  const { default: JSZip } = await import("jszip");
  const archive = await JSZip.loadAsync(await contents(await exported(page, "Download ZIP")));
  expect(Object.keys(archive.files)).toEqual(["first-resized.png", "second-resized.png"]);
});

test("rotates and exports a square crop with keyboard adjustment", async ({ page }) => {
  await page.goto("/crop/");
  await upload(page);
  await openSettings(page);
  await page.getByLabel("Aspect ratio").selectOption("1:1");
  await page.getByRole("button", { name: "Rotate 90°" }).click();
  const selection = page.getByRole("group", { name: /Crop selection/ });
  await selection.press("ArrowLeft");
  await page.getByRole("button", { name: "Crop image", exact: true }).click();
  const result = parseHeader((await contents(await exported(page))).buffer);
  expect(Math.abs(result.width - result.height)).toBeLessThanOrEqual(1);
  expect(result.width).toBeGreaterThan(400);
  expect(result.width).toBeLessThan(667);
});

test("creates a PDF with reordered landscape pages and configured paper", async ({ page }) => {
  const buffer = await readFile(sample);
  await page.goto("/image-to-pdf/");
  await upload(page, [{ name: "a.webp", mimeType: "image/webp", buffer }, { name: "b.webp", mimeType: "image/webp", buffer }]);
  await page.getByRole("button", { name: "Move up b.webp" }).click();
  await expect(page.getByRole("list", { name: "Selected files" }).locator("li").first()).toContainText("b.webp");
  await openSettings(page);
  await page.getByLabel("Page size").selectOption("letter");
  await page.getByLabel("Orientation").selectOption("landscape");
  await page.getByRole("button", { name: "Create PDF", exact: true }).click();
  const pdf = await PDFDocument.load(await contents(await exported(page, "Download PDF")));
  expect(pdf.getPageCount()).toBe(2);
  expect(pdf.getPage(0).getSize()).toEqual({ width: 792, height: 612 });
});

test("extracts a palette and exports HSL values as JSON", async ({ page }) => {
  await page.goto("/color-palette/");
  await upload(page);
  await page.getByRole("button", { name: "Extract colors", exact: true }).click();
  await expect(page.getByRole("button", { name: "Export JSON" })).toBeVisible();
  await openSettings(page);
  await page.getByLabel("Color format").selectOption("HSL");
  const json = JSON.parse(new TextDecoder().decode(await contents(await exported(page, "Export JSON"))));
  expect(json.space).toBe("HSL");
  expect(json.colors).toHaveLength(6);
  expect(json.colors[0]).toMatch(/^hsl\(/);
});

test("applies filters with undo and renders a watermark into pixels", async ({ page }) => {
  await page.goto("/filters/");
  await upload(page);
  await openSettings(page);
  await page.getByRole("slider", { name: "Saturation" }).press("Home");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByRole("slider", { name: "Saturation" })).toHaveValue("0");
  await page.getByRole("slider", { name: "Grayscale" }).press("End");
  await page.getByRole("button", { name: "Apply filters", exact: true }).click();
  const gray = await contents(await exported(page));
  await page.goto("/watermark/");
  await upload(page);
  await openSettings(page);
  await page.getByLabel("Watermark text").fill("Browser test");
  await page.getByLabel("Position").selectOption("center");
  await page.getByRole("button", { name: "Apply watermark", exact: true }).click();
  const marked = await contents(await exported(page));
  expect(marked).not.toEqual(gray);
  expect(parseHeader(marked.buffer)).toMatchObject({ width: 1000, height: 667 });
});

test("inspects JPEG EXIF and produces a clean file", async ({ page }) => {
  const exif = await readFile("tests/fixtures/metadata.jpg");
  const { default: exifr } = await import("exifr");
  expect(await exifr.parse(exif)).toMatchObject({ Make: "DuxImage fixture" });
  await page.goto("/remove-metadata/");
  await upload(page, { name: "metadata.jpg", mimeType: "image/jpeg", buffer: exif });
  await expect(page.getByText("Available metadata")).toBeVisible();
  await page.getByText("Available metadata").click();
  await expect(page.getByText("Make", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove metadata", exact: true }).click();
  await expect(page.getByText("Removed metadata")).toBeVisible();
  const clean = await contents(await exported(page));
  expect((await exifr.parse(clean))?.Make).toBeUndefined();
});
