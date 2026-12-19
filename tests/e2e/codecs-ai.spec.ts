import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { parseHeader } from "../../src/lib/validate";

test.use({ serviceWorkers: "block" });

test("encodes AVIF, WebP and GIF with their actual signatures", async ({ page, browserName }) => {
  await page.goto("/convert/");
  await page.getByLabel("Choose image files").setInputFiles("public/images/iris-original.webp");
  const settings = page.getByRole("button", { name: "Settings", exact: true });
  if (await settings.isVisible()) await settings.click();
  for (const format of ["image/avif", "image/webp", "image/gif"]) {
    await test.step(format, async () => {
      await page.getByLabel("Output format").selectOption(format);
      await page.getByRole("button", { name: "Convert images", exact: true }).click();
      // The Windows Firefox harness can encode these formats and reliably saves them in ZIP archives.
      const viaZip = browserName === "firefox";
      const save = viaZip ? page.getByRole("button", { name: "Download ZIP", exact: true }) :
        page.getByRole("link", { name: "Download image", exact: true });
      await expect(save).toBeVisible();
      const [file] = await Promise.all([page.waitForEvent("download", { timeout: 15_000 }), save.click()]);
      let bytes = new Uint8Array(await readFile((await file.path())!));
      if (viaZip) {
        const { default: Zip } = await import("jszip");
        const archive = await Zip.loadAsync(bytes);
        bytes = new Uint8Array(await archive.file("iris-original." + format.split("/")[1])!.async("uint8array"));
      }
      expect(parseHeader(bytes.buffer)).toEqual({ format, width: 1000, height: 667 });
    });
  }
});

test("cancels an in-flight model download and can start a new run", async ({ page, context, browserName, isMobile }) => {
  test.skip(browserName !== "chromium" || isMobile);
  const held = Promise.withResolvers<void>();
  const sawDownload = Promise.withResolvers<void>();
  const model = "**/models/u2netp.onnx";
  await context.route(model, async route => {
    sawDownload.resolve();
    await held.promise;
    await route.abort().catch(() => {});
  }, { times: 1 });
  await page.goto("/remove-background/");
  await page.getByLabel("Choose image files").setInputFiles("public/images/iris-original.webp");
  const button = page.getByRole("button", { name: "Remove background", exact: true });
  await button.click();
  try {
    await sawDownload.promise;
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByText("Processing cancelled.")).toBeVisible();
  } finally { held.resolve(); }
  await button.click();
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toBeVisible({ timeout: 45_000 });
});

test("local model inference exports actual alpha and caches the model", async ({ page, baseURL, browserName, isMobile }) => {
  test.skip(isMobile, "Desktop browser inference coverage is reported separately.");
  test.setTimeout(120_000);
  const uploadRequests: string[] = [];
  const modelRequests: string[] = [];
  page.context().on("request", request => {
    if (request.url().includes("/models/u2netp.onnx")) modelRequests.push(request.url());
    if (request.url().startsWith("http") && (new URL(request.url()).origin !== new URL(baseURL!).origin || !["GET", "HEAD"].includes(request.method()) || request.postDataBuffer())) uploadRequests.push(request.method() + " " + request.url());
  });
  await page.goto("/remove-background/");
  await page.getByLabel("Choose image files").setInputFiles("public/images/iris-original.webp");
  const button = page.getByRole("button", { name: "Remove background", exact: true });
  const output = page.getByRole("link", { name: "Download image", exact: true });
  await button.click();
  await expect(output).toBeVisible({ timeout: 70_000 });
  const [file] = await Promise.all([page.waitForEvent("download"), output.click()]);
  const bytes = await readFile((await file.path())!);
  const alpha = await page.evaluate(async (input) => {
    const blob = new Blob([Uint8Array.from(atob(input), character => character.charCodeAt(0))], { type: "image/png" });
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    return [context.getImageData(0, 0, 1, 1).data[3], context.getImageData(500, 300, 1, 1).data[3]];
  }, bytes.toString("base64"));
  expect(alpha[0]).toBeLessThan(40);
  expect(alpha[1]).toBeGreaterThan(210);
  expect(modelRequests.length).toBe(1);
  expect(uploadRequests).toEqual([]);
  if (browserName === "chromium") {
    await button.click();
    await expect(output).toBeVisible({ timeout: 45_000 });
    expect(modelRequests.length).toBe(1);
  }
});
