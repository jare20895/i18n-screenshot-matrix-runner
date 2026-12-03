import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { run } from "../src/index.js";

const chrome = process.env.SHOTS_CHROME;
const PAGE = join(process.cwd(), "examples", "page.html");

describe.skipIf(!chrome)("run with a real browser", () => {
  it("screenshots each locale, writes the index and manifest, and the locale reaches the page", async () => {
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    const entries = await run(pathToFileURL(PAGE).href, ["en-US", "ar-EG"], { outDir: out, timezone: "Europe/Paris", executablePath: chrome });
    expect(entries.map((e) => e.dir)).toEqual(["ltr", "rtl"]);
    expect(existsSync(join(out, "en-US.png"))).toBe(true);
    expect(existsSync(join(out, "ar-EG.png"))).toBe(true);
    expect(readFileSync(join(out, "index.html"), "utf8")).toContain("ar-EG.png");
    expect(JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")).timezone).toBe("Europe/Paris");
  }, 90_000);
});

describe("run input checks (no browser needed)", () => {
  it("refuses an invalid time zone before creating the output directory", async () => {
    const out = join(mkdtempSync(join(tmpdir(), "shots-")), "out");
    await expect(run(pathToFileURL(PAGE).href, ["en-US"], { outDir: out, timezone: "Bogus/Zone" })).rejects.toThrow(
      "not a valid time zone: Bogus/Zone",
    );
    expect(existsSync(out)).toBe(false);
  });
});

describe.skipIf(!chrome)("a locale that fails to load (real browser)", () => {
  it("still writes index.html and manifest.json for the locales captured, with the failure recorded", async () => {
    const site = mkdtempSync(join(tmpdir(), "site-"));
    writeFileSync(join(site, "page-en-US.html"), "<p>en</p>");
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    const template = `${pathToFileURL(site).href}/page-{locale}.html`;
    const error = await run(template, ["en-US", "fr-FR", "de-DE"], { outDir: out, timezone: "UTC", executablePath: chrome }).catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/^page\.goto: net::ERR_FILE_NOT_FOUND at file:.*page-fr-FR\.html$/);
    expect(readdirSync(out).sort()).toEqual(["en-US.png", "index.html", "manifest.json"]);
    const manifest = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8"));
    expect(manifest.entries.map((e: { locale: string }) => e.locale)).toEqual(["en-US"]);
    expect(manifest.failed).toEqual({ locale: "fr-FR", url: `${pathToFileURL(site).href}/page-fr-FR.html`, error: (error as Error).message });
    const index = readFileSync(join(out, "index.html"), "utf8");
    expect(index).toContain('<img src="en-US.png"');
    expect(index).toContain("Run stopped at fr-FR");
  }, 90_000);

  it("records no failure in the manifest of a run that succeeds", async () => {
    const out = mkdtempSync(join(tmpdir(), "shots-"));
    await run(pathToFileURL(PAGE).href, ["en-US"], { outDir: out, timezone: "UTC", executablePath: chrome });
    expect(JSON.parse(readFileSync(join(out, "manifest.json"), "utf8"))).not.toHaveProperty("failed");
  }, 90_000);
});
