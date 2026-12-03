import { describe, expect, it } from "vitest";

const chrome = process.env.SHOTS_CHROME;

describe.skipIf(!chrome)("the locale and time zone options reach the page", () => {
  it("sets navigator.language and the resolved time zone for a context", async () => {
    const { chromium } = await import("playwright-core");
    const browser = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
    try {
      const context = await browser.newContext({ locale: "ar-EG", timezoneId: "Europe/Paris" });
      const page = await context.newPage();
      await page.setContent("<p>x</p>");
      const seen = await page.evaluate(() => ({ language: navigator.language, zone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
      expect(seen).toEqual({ language: "ar-EG", zone: "Europe/Paris" });
    } finally {
      await browser.close();
    }
  }, 60_000);
});
