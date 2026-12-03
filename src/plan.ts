/**
 * The plan for a screenshot matrix: one entry per locale, with its text direction and the file it will be saved to.
 * Pure, so it can be tested without a browser.
 */

const RTL_LANGUAGES = new Set(["ar", "he", "fa", "ur", "ps", "sd", "yi", "dv", "ckb"]);

export interface Entry {
  locale: string;
  dir: "ltr" | "rtl";
  file: string; // relative file name, safe for any file system
}

/** A text element whose content is wider than its box (`scrollWidth > clientWidth`). */
export interface OverflowFinding {
  selector: string;
  text: string;
  scrollWidth: number;
  clientWidth: number;
}

/** One captured locale: the planned entry, the URL that was opened, and the overflow found on the page. */
export interface Shot extends Entry {
  url: string;
  overflow: OverflowFinding[];
}

export function direction(locale: string): "ltr" | "rtl" {
  const language = locale.split("-")[0].toLowerCase();
  return RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
}

export function fileFor(locale: string): string {
  return `${locale.replace(/[^A-Za-z0-9_-]+/g, "_")}.png`;
}

/** Replace every `{locale}` placeholder in a URL template with the (URL-encoded) locale. */
export function urlFor(template: string, locale: string): string {
  return template.split("{locale}").join(encodeURIComponent(locale));
}

export function plan(locales: readonly string[]): Entry[] {
  const seen = new Set<string>();
  return locales.map((raw) => {
    const locale = raw.trim();
    if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(locale)) throw new Error(`not a locale tag: ${raw}`);
    // Locale tags are case-insensitive (en-US and en-us are the same locale, and would share a file
    // name on case-insensitive file systems), so compare them case-insensitively.
    const key = locale.toLowerCase();
    if (seen.has(key)) throw new Error(`locale listed twice: ${locale}`);
    seen.add(key);
    return { locale, dir: direction(locale), file: fileFor(locale) };
  });
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function overflowNote(overflow: readonly OverflowFinding[] | undefined): string {
  if (!overflow) return "";
  if (overflow.length === 0) return `<p class="ok">No overflowing text</p>`;
  const items = overflow
    .map((f) => `<li><code>${esc(f.selector)}</code> "${esc(f.text)}" (${f.scrollWidth}px in ${f.clientWidth}px)</li>`)
    .join("");
  return `<p class="overflow">⚠ ${overflow.length} overflowing element${overflow.length === 1 ? "" : "s"} (outlined in red)</p><ul>${items}</ul>`;
}

/** The locale that stopped a run, recorded in the index and manifest. */
export interface Failure {
  locale: string;
  url: string;
  error: string;
}

export function indexHtml(
  title: string,
  entries: readonly (Entry & { overflow?: readonly OverflowFinding[] })[],
  timezone: string,
  failed?: Failure,
): string {
  const items = entries
    .map(
      (e) =>
        `  <figure${e.overflow && e.overflow.length > 0 ? ' class="has-overflow"' : ""}><figcaption>${esc(e.locale)} (${e.dir})</figcaption>${overflowNote(e.overflow)}<img src="${esc(e.file)}" alt="Screenshot in ${esc(e.locale)}"></figure>`,
    )
    .join("\n");
  const style =
    "<style>figure{display:inline-block;vertical-align:top;margin:8px;padding:8px;border:2px solid #ccc}figure.has-overflow{border-color:#d00}.overflow{color:#d00;font-weight:bold}.ok{color:#070}.failed{color:#d00;font-weight:bold}img{max-width:420px;display:block}</style>";
  const failure = failed
    ? `<p class="failed">Run stopped at ${esc(failed.locale)} (<code>${esc(failed.url)}</code>): ${esc(failed.error)}. Later locales were not captured.</p>\n`
    : "";
  return `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${esc(title)}</title>${style}</head>\n<body>\n<h1>${esc(title)}</h1>\n<p>Time zone: ${esc(timezone)}</p>\n${failure}${items}\n</body>\n</html>\n`;
}
