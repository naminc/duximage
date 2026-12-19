import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the compact header closes on Escape, an outside press, and navigation", async ({ page, isMobile }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/compress/");
  const banner = page.getByRole("banner");
  const toggle = banner.getByRole("button", { name: /menu/ });
  const navigation = banner.getByRole("navigation");
  const opener = banner.getByRole("button", { name: "Open menu" });
  await expect(opener).toHaveAttribute("aria-expanded", "false");
  await expect(opener).toHaveAttribute("aria-controls", /.+/);
  const panel = banner.locator(".header-panel");
  expect(await panel.getAttribute("id")).toBe(await opener.getAttribute("aria-controls"));
  await expect(navigation).toBeHidden();
  await expect(banner.getByLabel("Theme", { exact: true })).toBeHidden();

  await opener.focus();
  await page.keyboard.press("Tab");
  expect(await panel.evaluate(element => element.contains(document.activeElement))).toBe(false);
  await opener.press("Enter");
  await expect(toggle).toHaveAccessibleName("Close menu");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(navigation.getByRole("link")).toHaveText(["All tools", "Features", "About", "StackDux"]);
  await page.keyboard.press("Tab");
  expect(await panel.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await expect(navigation).toBeHidden();

  await opener.click();
  if (isMobile) await page.locator("main").tap({ position: { x: 2, y: 8 } });
  else await page.locator("main").click({ position: { x: 2, y: 8 } });
  await expect(panel).toBeHidden();

  await opener.click();
  const scan = await new AxeBuilder({ page }).include(".site-header").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(scan.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) }))).toEqual([]);
  await navigation.getByRole("link", { name: "Features" }).click();
  await expect(page).toHaveURL(/\/#features$/);
  await expect(page.locator("#features")).toBeInViewport();
  await expect(opener).toHaveAttribute("aria-expanded", "false");
});

test("the compact shell fits English and Vietnamese in both themes", async ({ page, browserName, isMobile }) => {
  test.skip(!isMobile && browserName !== "webkit", "The viewport matrix uses mobile Chromium and WebKit.");
  test.setTimeout(120_000);

  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const locale of ["en", "vi"]) {
      const prefix = locale === "vi" ? "/vi" : "";
      for (const path of ["/", "/compress/"]) {
        await test.step(`${locale} ${width}px ${path}`, async () => {
          await page.goto(prefix + path);
          const toggle = page.getByRole("banner").getByRole("button", { name: /menu/ });
          const panel = page.locator(".header-panel");
          const box = await toggle.boundingBox();
          expect(box?.width).toBeGreaterThanOrEqual(44);
          expect(box?.height).toBeGreaterThanOrEqual(44);
          const initialHeaderHeight = (await page.locator(".site-header").boundingBox())!.height;
          const footer = page.getByRole("contentinfo");
          const layout = await footer.locator(".footer-inner").evaluate(inner => {
            const [brand, navigation] = Array.from(inner.children, element => element.getBoundingClientRect());
            return {
              alignedLeft: brand.left === navigation.left,
              navigationBelow: navigation.top >= brand.bottom
            };
          });
          expect(layout).toEqual({ alignedLeft: true, navigationBelow: true });
          const links = footer.getByRole("navigation", { name: locale === "vi" ? "Điều hướng cuối trang" : "Footer navigation" }).getByRole("link");
          expect(await links.evaluateAll(items => items.map(item => item.getAttribute("href")))).toEqual(
            ["tools", "about", "privacy", "terms", "licenses"].map(slug => `${prefix}/${slug}/`)
          );
          const ecosystem = footer.getByRole("navigation", { name: locale === "vi" ? "Hệ sinh thái" : "Ecosystem" });
          await expect(ecosystem.getByRole("link")).toHaveText(["StackDux", "DuxBooth", "GitHub"]);
          await expect(footer.getByRole("link", { name: "naminc" })).toHaveAttribute("href", "https://naminc.dev");

          for (const colorScheme of ["light", "dark"] as const) {
            await page.emulateMedia({ colorScheme });
            await expect(page.locator("html")).toHaveCSS("color-scheme", colorScheme);
            await expect(panel).toBeHidden();
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
            await toggle.click();
            await expect(panel).toBeVisible();
            expect((await page.locator(".site-header").boundingBox())!.height).toEqual(initialHeaderHeight);
            expect(await panel.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
            await toggle.click();
          }
        });
      }
    }
  }
});

test("desktop shows the footer brand and navigation side by side", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const banner = page.getByRole("banner");
  await expect(banner.getByRole("button", { name: /menu/ })).toBeHidden();
  await expect(banner.getByRole("navigation").getByRole("link", { name: "Features" })).toBeVisible();
  await expect(banner.getByLabel("Theme", { exact: true })).toBeVisible();
  await expect(banner.getByRole("link", { name: "StackDux" })).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("navigation", { name: "Footer navigation" }).getByRole("link")).toHaveCount(5);
  const sideBySide = await footer.locator(".footer-inner").evaluate(inner => {
    const [brand, navigation] = Array.from(inner.children, element => element.getBoundingClientRect());
    return brand.right <= navigation.left && Math.abs(brand.top + brand.height / 2 - navigation.top - navigation.height / 2) < 1;
  });
  expect(sideBySide).toBe(true);
});
