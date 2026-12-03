#!/usr/bin/env node
// i18n-shots URL --locales en-US,ar-EG --out DIR [--timezone UTC] [--chrome PATH] [--cookie NAME] [--no-annotate]
// URL may contain {locale}, replaced for each locale.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { run } from "./run.js";

export async function main(argv: string[]): Promise<number> {
  const valueOf = (flag: string) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const valueFlags = new Set(["--locales", "--out", "--timezone", "--chrome", "--cookie"]);
  const url = argv.find((a, i) => !a.startsWith("--") && !valueFlags.has(argv[i - 1]));
  const locales = (valueOf("--locales") ?? "").split(",").filter(Boolean);
  const out = valueOf("--out");
  if (!url || locales.length === 0 || !out) {
    process.stderr.write("usage: i18n-shots URL --locales en-US,ar-EG --out DIR [--timezone UTC] [--chrome PATH] [--cookie NAME] [--no-annotate]\n");
    return 2;
  }
  try {
    const entries = await run(url, locales, {
      outDir: out,
      timezone: valueOf("--timezone") ?? "UTC",
      executablePath: valueOf("--chrome"),
      cookie: valueOf("--cookie"),
      annotate: !argv.includes("--no-annotate"),
    });
    const line = (e: (typeof entries)[number]) =>
      `${e.locale} (${e.dir}): ${e.file}${e.overflow.length > 0 ? ` [${e.overflow.length} overflowing]` : ""}`;
    process.stdout.write(entries.map(line).join("\n") + "\n");
    return 0;
  } catch (error) {
    process.stderr.write(`i18n-shots: ${(error as Error).message}\n`);
    return 2;
  }
}

const isEntry = process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
