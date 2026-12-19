import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { parseHeader } from "../../src/lib/validate";

test("homepage categories, fuzzy accents, localization, themes, and direct tool navigation work", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Powerful image tools.");
  const slider = page.getByRole("slider", { name: /Compare original iris/ });
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "53%");
  await page.getByRole("button", { name: "AI Tools", exact: true }).click();
  await expect(page.locator(".tool-card")).toHaveCount(1);
  await page.getByLabel("Search tools").fill("xyz");
  await expect(page.getByText("No matching tools")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.locator(".tool-card")).toHaveCount(10);
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByLabel("Theme", { exact: true }).selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: /Switch to Vietnamese/ }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Tìm công cụ").fill("nen anh");
  await expect(page.locator(".tool-card")).toHaveCount(1);
  await page.locator(".tool-card").click();
  await expect(page).toHaveURL(/\/vi\/compress\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nén ảnh");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://image.stackdux.com/vi/compress/");
});

test("home and workspace meet automated accessibility checks without overflow", async ({ page }) => {
  for (const pathname of ["/", "/compress/"]) {
    await page.goto(pathname);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(overflow).toBe(false);
    const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(scan.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) }))).toEqual([]);
  }
});

test("visited tools process new images offline after warming their assets", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Offline network emulation verified in Chromium.");
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => { navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }); });
  });
  await page.goto("/compress/");
  const select = page.getByLabel("Choose image files");
  await select.setInputFiles("public/images/iris-original.webp");
  const run = page.getByRole("button", { name: "Compress images", exact: true });
  await run.click();
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Image Compressor");
  await select.setInputFiles("tests/fixtures/metadata.jpg");
  await run.click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download image", exact: true }).click()]);
  expect(parseHeader(new Uint8Array(await readFile((await download.path())!)).buffer)).toMatchObject({ width: 48, height: 32 });
  await context.setOffline(false);
});

test("processes a 6-megapixel image and keeps worker output responsive", async ({ page, browserName, isMobile }) => {
  test.skip(browserName !== "chromium" || isMobile, "Representative performance test uses desktop Chromium.");
  await page.goto("/resize/");
  const large = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 3000;
    canvas.height = 2000;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#6153ae");
    gradient.addColorStop(1, "#e1bbd0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const start = Date.now();
  await page.getByLabel("Choose image files").setInputFiles({ name: "large.png", mimeType: "image/png", buffer: Buffer.from(large, "base64") });
  await page.getByRole("button", { name: "Resize images", exact: true }).click();
  await expect(page.getByRole("link", { name: "Download image", exact: true })).toBeVisible();
  expect(Date.now() - start).toBeLessThan(20_000);
});
