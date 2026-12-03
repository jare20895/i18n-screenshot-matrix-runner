import { describe, expect, it } from "vitest";
import { direction, fileFor, indexHtml, plan, urlFor } from "../src/index.js";

describe("plan", () => {
  it("marks right-to-left languages and leaves the rest left-to-right", () => {
    expect(["en-US", "ar-EG", "he-IL", "fa", "pt-BR"].map(direction)).toEqual(["ltr", "rtl", "rtl", "rtl", "ltr"]);
  });

  it("gives each locale a safe file name", () => {
    expect(fileFor("zh-Hant-TW")).toBe("zh-Hant-TW.png");
    expect(fileFor("en US")).toBe("en_US.png");
  });

  it("refuses an invalid tag and a locale listed twice", () => {
    expect(() => plan(["en_US"])).toThrow(/not a locale tag/);
    expect(() => plan(["en-US", "en-US"])).toThrow(/listed twice/);
  });

  it("refuses the same locale listed twice in different letter case (one file would overwrite the other)", () => {
    expect(() => plan(["en-US", "en-us"])).toThrow(/listed twice: en-us/);
    expect(() => plan(["zh-Hant-TW", "ZH-hant-tw"])).toThrow(/listed twice/);
  });
});

describe("indexHtml", () => {
  it("links one image per entry and escapes the title", () => {
    const html = indexHtml("<Matrix>", plan(["en-US", "ar-EG"]), "UTC");
    expect(html).toContain('<img src="en-US.png"');
    expect(html).toContain('<img src="ar-EG.png"');
    expect(html).toContain("&lt;Matrix&gt;");
    expect(html).toContain("Time zone: UTC");
  });
});

describe("urlFor", () => {
  it("replaces every {locale} placeholder with the encoded locale", () => {
    expect(urlFor("https://x.test/{locale}/home?lang={locale}", "de-DE")).toBe("https://x.test/de-DE/home?lang=de-DE");
    expect(urlFor("https://x.test/", "de-DE")).toBe("https://x.test/");
  });
});

describe("indexHtml overflow markers", () => {
  it("marks entries with overflow and lists each element, escaped", () => {
    const [en, de] = plan(["en-US", "de-DE"]);
    const html = indexHtml(
      "M",
      [
        { ...en, overflow: [] },
        { ...de, overflow: [{ selector: "#buy", text: "<lang>", scrollWidth: 300, clientWidth: 120 }] },
      ],
      "UTC",
    );
    expect(html).toContain("No overflowing text");
    expect(html).toContain('<figure class="has-overflow"><figcaption>de-DE (ltr)');
    expect(html).toContain("1 overflowing element (outlined in red)");
    expect(html).toContain('<code>#buy</code> "&lt;lang&gt;" (300px in 120px)');
  });

  it("records the locale that stopped the run, escaped", () => {
    const html = indexHtml("M", plan(["en-US"]), "UTC", { locale: "fr-FR", url: "file:///x/<fr>.html", error: "net::ERR_FILE_NOT_FOUND" });
    expect(html).toContain('<p class="failed">Run stopped at fr-FR (<code>file:///x/&lt;fr&gt;.html</code>): net::ERR_FILE_NOT_FOUND.');
    expect(html).toContain('<img src="en-US.png"');
    expect(indexHtml("M", plan(["en-US"]), "UTC")).not.toContain("Run stopped");
  });

  it("adds no overflow note when the entries were not probed", () => {
    const html = indexHtml("M", plan(["en-US"]), "UTC");
    expect(html).not.toContain("overflowing");
    expect(html).not.toContain("No overflowing text");
  });
});
