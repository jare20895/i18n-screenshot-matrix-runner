import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { run } from "../src/index.js";

const chrome = process.env.SHOTS_CHROME;
const PAGE = join(process.cwd(), "examples", "overflow.html");

describe.skipIf(!chrome)("locale switching by URL and cookie, and the overflow probe (real browser)", () => {
  let server: Server;
  let base = "";

  beforeAll(async () => {
    server = createServer((_req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(readFileSync(PAGE));
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    base = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it("flags overflowing text for the locale whose label is too long (navigator.language)", async () => {
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    const shots = await run(pathToFileURL(PAGE).href, ["en-US", "de-DE"], { outDir: out, timezone: "UTC", executablePath: chrome });
    expect(shots[0].overflow).toEqual([]);
    expect(shots[1].overflow).toHaveLength(1);
    expect(shots[1].overflow[0].selector).toBe("#buy");
    expect(shots[1].overflow[0].text).toBe("Jetzt kaufen und Versandkosten sparen");
    expect(shots[1].overflow[0].scrollWidth).toBeGreaterThan(shots[1].overflow[0].clientWidth);
    const index = readFileSync(join(out, "index.html"), "utf8");
    expect(index).toContain('class="has-overflow"');
    expect(index).toContain("1 overflowing element");
    expect(JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")).entries[1].overflow[0].selector).toBe("#buy");
  }, 90_000);

  it("fills a {locale} URL template so a page that reads the language from the URL changes", async () => {
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    // The browser locale is en-US for both, so only the URL can make the German label appear.
    const shots = await run(`${base}/?source=url&lang={locale}`, ["en-US", "de-DE"], { outDir: out, timezone: "UTC", executablePath: chrome });
    expect(shots.map((s) => s.url)).toEqual([`${base}/?source=url&lang=en-US`, `${base}/?source=url&lang=de-DE`]);
    expect(shots.map((s) => s.overflow.length)).toEqual([0, 1]);
  }, 90_000);

  it("sets a locale cookie so a page that reads the language from a cookie changes", async () => {
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    const without = await run(`${base}/?source=cookie`, ["de-DE"], { outDir: out, timezone: "UTC", executablePath: chrome });
    expect(without[0].overflow).toEqual([]);
    const withCookie = await run(`${base}/?source=cookie`, ["en-US", "de-DE"], {
      outDir: out,
      timezone: "UTC",
      executablePath: chrome,
      cookie: "lang",
    });
    expect(withCookie.map((s) => s.overflow.length)).toEqual([0, 1]);
    expect(JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")).cookie).toBe("lang");
  }, 90_000);

  it("refuses a cookie for a file URL and an invalid cookie name", async () => {
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    await expect(run(pathToFileURL(PAGE).href, ["en-US"], { outDir: out, timezone: "UTC", cookie: "lang" })).rejects.toThrow(/http or https/);
    await expect(run(`${base}/`, ["en-US"], { outDir: out, timezone: "UTC", cookie: "bad name" })).rejects.toThrow(/cookie name/);
  });
});
