/**
 * Open the page once for each locale and save a screenshot. Requires playwright-core and a Chromium executable.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { indexHtml, plan, urlFor, type Failure, type OverflowFinding, type Shot } from "./plan.js";

export interface RunOptions {
  outDir: string;
  timezone: string;
  executablePath?: string;
  viewport?: { width: number; height: number };
  /** Also set a cookie with this name to the locale before loading (http and https URLs only). */
  cookie?: string;
  /** Outline overflowing elements in red before the screenshot (default true). */
  annotate?: boolean;
}

/**
 * Runs in the page: finds elements with their own text whose content is wider than the box
 * (`scrollWidth > clientWidth`) and, when asked, outlines them so the screenshot shows the problem.
 */
function probeOverflow(annotate: boolean): OverflowFinding[] {
  const skip = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HTML", "BODY"]);
  const pathOf = (el: Element): string => {
    const parts: string[] = [];
    let node: Element | null = el;
    while (node && node.tagName !== "BODY" && node.tagName !== "HTML") {
      if (node.id) {
        parts.unshift(`#${node.id}`);
        break;
      }
      const tag = node.tagName.toLowerCase();
      const parent: Element | null = node.parentElement;
      const same = parent ? Array.from(parent.children).filter((c) => c.tagName === node!.tagName) : [];
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(node) + 1})` : tag);
      node = parent;
    }
    return parts.join(" > ");
  };
  const found: OverflowFinding[] = [];
  for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
    if (skip.has(el.tagName)) continue;
    const ownText = Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent ?? "")
      .join("")
      .trim();
    if (!ownText || el.clientWidth === 0) continue;
    if (el.scrollWidth > el.clientWidth + 1) {
      found.push({ selector: pathOf(el), text: ownText.slice(0, 80), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
      if (annotate) {
        el.style.outline = "3px solid #d00";
        el.style.outlineOffset = "-3px";
      }
    }
  }
  return found;
}

export async function run(url: string, locales: readonly string[], options: RunOptions): Promise<Shot[]> {
  const entries = plan(locales);
  if (options.cookie !== undefined) {
    if (!/^[A-Za-z0-9_.-]+$/.test(options.cookie)) throw new Error(`not a valid cookie name: ${options.cookie}`);
    if (!/^https?:/i.test(url)) throw new Error("--cookie needs an http or https URL");
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: options.timezone });
  } catch {
    throw new Error(`not a valid time zone: ${options.timezone}`);
  }
  mkdirSync(options.outDir, { recursive: true });
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ executablePath: options.executablePath, args: ["--no-sandbox"] });
  const shots: Shot[] = [];
  let failed: Failure | undefined;
  try {
    for (const entry of entries) {
      const pageUrl = urlFor(url, entry.locale);
      try {
        const context = await browser.newContext({
          locale: entry.locale,
          timezoneId: options.timezone,
          viewport: options.viewport ?? { width: 800, height: 600 },
        });
        try {
          if (options.cookie !== undefined) {
            await context.addCookies([{ name: options.cookie, value: entry.locale, url: pageUrl }]);
          }
          const page = await context.newPage();
          await page.goto(pageUrl, { waitUntil: "load" });
          const overflow = await page.evaluate(probeOverflow, options.annotate ?? true);
          await page.screenshot({ path: join(options.outDir, entry.file), fullPage: true });
          shots.push({ ...entry, url: pageUrl, overflow });
        } finally {
          await context.close();
        }
      } catch (error) {
        failed = { locale: entry.locale, url: pageUrl, error: firstLine(error) };
        throw new Error(failed.error);
      }
    }
  } finally {
    await browser.close().catch(() => undefined);
    // Written even when a locale fails, so the screenshots already taken are listed and the failure is recorded.
    writeFileSync(join(options.outDir, "index.html"), indexHtml("Screenshot matrix", shots, options.timezone, failed));
    const manifest = { url, timezone: options.timezone, cookie: options.cookie ?? null, entries: shots, ...(failed ? { failed } : {}) };
    writeFileSync(join(options.outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  }
  return shots;
}

/** The first line of an error message, without the terminal colour codes Playwright adds to its call log. */
function firstLine(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\u001b\[[0-9;]*m/g, "").split("\n")[0].trim();
}
