# Validation

Run from the project folder on Linux with Node.js 24.13.0 and npm 11.6.2, using the system Chrome at `/usr/bin/google-chrome` (version 148) through `playwright-core`.

## Commands Run

```bash
SHOTS_CHROME=/usr/bin/google-chrome npm test
npm run lint
npm run build
node dist/cli.js "file://$PWD/examples/page.html" --locales en-US,ar-EG --out <scratch>/shots --timezone Europe/Paris --chrome /usr/bin/google-chrome   # output saved to examples/expected-output.txt
```

## Output Produced

> Note: this first section is the original run. The suite has since grown to 18 tests; see "Release check (2026-12-03)" at the end for the current figures.

- `npm test`: `Tests 6 passed (6)`.
  - Plan (pure): right-to-left languages marked (ar, he, fa) and others left-to-right; safe file names; invalid tags and a repeated locale refused.
  - Index (pure): one image per entry, the title escaped, the time zone shown.
  - Run (browser): screenshots for `en-US` and `ar-EG`, the directions `ltr` and `rtl`, the index linking `ar-EG.png`, and the manifest recording `Europe/Paris`.
  - Context (browser): a context created with `locale: ar-EG` and `timezoneId: Europe/Paris` reports `navigator.language` `ar-EG` and the resolved time zone `Europe/Paris` to the page.
- `npm run lint` and `npm run build`: clean.
- The CLI output (`examples/expected-output.txt`): `en-US (ltr): en-US.png` and `ar-EG (rtl): ar-EG.png`, exit 0.
- The `ar-EG.png` screenshot, checked by viewing it: the line reads `ar-EG | Europe/Paris | ٢٣ أكتوبر ٢٠٢٦`, with Arabic-Indic digits and the Arabic month, so the locale changed the rendering.

## Why the output is correct

- The Arabic screenshot shows the locale and time zone the page read, so the context options took effect.
- The date uses Arabic-Indic digits and the Arabic month name for `ar-EG`, which is the locale's formatting.
- The heading "Hello" stays in English, because the example page does not translate itself; the tool does not translate pages.

## Bugs found during validation

No defects were found in this project's checks. The first run produced the two screenshots and the expected text output.

> Note (2026-11-24): a later review found that one failing locale stopped the run before `index.html` and `manifest.json` were written. It was reproduced under "Documentation check" below and fixed on 2026-12-03 (see "Release check").

## Overflow markers, URL and cookie switching (2026-11-24)

Run with Node.js 22.23.5 and the system Chrome at `/usr/bin/google-chrome`.

```
$ SHOTS_CHROME=/usr/bin/google-chrome npm test
 ✓ tests/plan.test.ts (7 tests)
 ✓ tests/run.test.ts (1 test)
 ✓ tests/context.test.ts (1 test)
 ✓ tests/switch.test.ts (4 tests)
 Test Files  4 passed (4)
      Tests  13 passed (13)

$ npm run lint      # tsc --noEmit, clean
$ npm run build     # clean

$ node dist/cli.js "file://$PWD/examples/page.html" --locales en-US,ar-EG --out <scratch>/shots1 --timezone Europe/Paris --chrome /usr/bin/google-chrome | diff - examples/expected-output.txt && echo SAME
SAME

$ node dist/cli.js "file://$PWD/examples/overflow.html" --locales en-US,de-DE --out <scratch>/shots2 --chrome /usr/bin/google-chrome
en-US (ltr): en-US.png
de-DE (ltr): de-DE.png [1 overflowing]
exit=0

$ node dist/cli.js "file://$PWD/examples/overflow.html" --locales en-US --out <scratch>/shots3 --cookie lang
i18n-shots: --cookie needs an http or https URL
exit=2
```

- `tests/switch.test.ts` serves `examples/overflow.html` from a local HTTP server. The page shows a long German label in a 120px box only when it reads `de` from its language source. With the browser locale held constant, the `{locale}` URL template (`?source=url&lang={locale}`) and `--cookie lang` (`?source=cookie`) each make the German label appear only for `de-DE`, which the overflow probe reports (`[0, 1]`). Without the cookie, `de-DE` reports no overflow, so the cookie is what changes the page.
- The overflow probe reports `#buy` with the full German text and `scrollWidth > clientWidth`; the index page gets `class="has-overflow"` and "1 overflowing element"; the manifest records the finding.
- `de-DE.png` was viewed: the clipped label "Jetzt kaufen und" is outlined in red; `en-US.png` has no outline.
- The original example output is unchanged (`SAME`).

## Not Verified

- Pages that read the locale from the URL or a cookie on a real product (only the local fixture was used).
- Engines other than Chromium.
- Full review of the screenshots for layout problems on a real product.

## Documentation check (2026-11-24)

Run with Node.js 22.23.5 and the system Chrome at `/usr/bin/google-chrome`, to check the README against the code. No code was changed.

```
$ SHOTS_CHROME=/usr/bin/google-chrome npm test
 Test Files  4 passed (4)
      Tests  13 passed (13)
$ npm run lint      # tsc --noEmit, clean
$ npm run build     # clean

$ node dist/cli.js "file://$PWD/examples/page.html" --locales en-US,ar-EG --out <scratch>/s1 --timezone Europe/Paris --chrome /usr/bin/google-chrome | diff - examples/expected-output.txt && echo SAME
SAME

$ node dist/cli.js "file://$PWD/examples/overflow.html" --locales en-US,de-DE --out <scratch>/s2 --chrome /usr/bin/google-chrome
en-US (ltr): en-US.png
de-DE (ltr): de-DE.png [1 overflowing]
exit 0
# manifest.json, de-DE entry:
#   "selector": "#buy", "text": "Jetzt kaufen und Versandkosten sparen", "scrollWidth": 289, "clientWidth": 128

$ node dist/cli.js "file://<scratch>/site/page-{locale}.html" --locales en-US,fr-FR --out <scratch>/s5 --chrome /usr/bin/google-chrome
i18n-shots: page.goto: net::ERR_FILE_NOT_FOUND at file://<scratch>/site/page-fr-FR.html
exit 2
$ ls <scratch>/s5
en-US.png
```

- The overflow box in `examples/overflow.html` is styled `width: 120px` with 4px padding; the reported `clientWidth` is 128. The README now says the widths include padding.
- Only `page-en-US.html` existed, so `fr-FR` failed: `en-US.png` was kept and no `index.html` or `manifest.json` was written. Recorded in issues.md; the README now documents it.
- The installed command is `i18n-shots` (`bin` in `package.json`). There is no config file, YAML support, route list, or pseudo-locale handling, and the build uses `tsc` (not tsup) with `tsc --noEmit` as the only lint (no ESLint or Prettier); the planning docs now say so in an "As built" note.

## Release check (2026-12-03)

Run on Linux with Node.js 22.23.5, npm 10.9.9 and Google Chrome for Testing 158.0.8127.36 at `/usr/bin/google-chrome`, in a scratch copy of the project.

### Bugs fixed

- **A failed locale lost the index and manifest.** Reproduced with only `site/page-en-US.html` present: `--locales en-US,fr-FR` exited 2 with `en-US.png` and no `index.html` or `manifest.json`. `run()` now writes both in a `finally` block, for the locales captured so far, and records the failure (`failed: { locale, url, error }` in the manifest, a "Run stopped at fr-FR" line in the index). The run still stops at the failed locale and exits 2. The error is cut to its first line, so the CLI no longer prints Playwright's multi-line call log with terminal colour codes. Regression test: `tests/run.test.ts` "still writes index.html and manifest.json ...".
- **An invalid `--timezone` was only caught by the browser.** `--timezone Bogus/Zone` exited 2 with `browserContext.newPage: Invalid timezone ID: Bogus/Zone` after creating the output directory and launching Chrome. It is now checked with `Intl.DateTimeFormat` first: `not a valid time zone: Bogus/Zone`, no output directory. Regression test: `tests/run.test.ts` "refuses an invalid time zone ...".
- **The same locale in different letter case was accepted twice.** `--locales en-US,en-us` captured both, as `en-US.png` and `en-us.png`, which are the same file on case-insensitive file systems (macOS, Windows), so one screenshot overwrote the other. Locale tags are case-insensitive, so the repeat check now ignores case: `locale listed twice: en-us`, exit 2. Regression test: `tests/plan.test.ts` "refuses the same locale listed twice in different letter case ...".

Each new test failed against the previous source and passes now.

### Release test command

```
$ npm ci && npm run build && npm test && npm run lint && npm pack && npm audit --omit=dev --audit-level=low
added 49 packages, and audited 50 packages in 2s
 ✓ tests/plan.test.ts (9 tests)
 ✓ tests/run.test.ts (4 tests | 3 skipped)
 ↓ tests/switch.test.ts (4 tests | 4 skipped)
 ↓ tests/context.test.ts (1 test | 1 skipped)
 Test Files  2 passed | 2 skipped (4)
      Tests  10 passed | 8 skipped (18)
i18n-screenshot-matrix-runner-0.1.0.tgz
found 0 vulnerabilities
exit 0
```

The browser tests skip without `SHOTS_CHROME`. With it:

```
$ SHOTS_CHROME=/usr/bin/google-chrome npm test
 ✓ tests/plan.test.ts (9 tests)
 ✓ tests/context.test.ts (1 test)
 ✓ tests/run.test.ts (4 tests)
 ✓ tests/switch.test.ts (4 tests)
 Test Files  4 passed (4)
      Tests  18 passed (18)
```

`npm ci` reports 6 vulnerabilities in the development dependencies (the Vitest 2 toolchain); `npm audit --omit=dev` finds none in what the package ships.

### CLI

```
$ node dist/cli.js "file://$PWD/examples/page.html" --locales en-US,ar-EG --out <scratch>/o1 --timezone Europe/Paris --chrome /usr/bin/google-chrome | diff - examples/expected-output.txt && echo SAME
SAME
$ node dist/cli.js "file://$PWD/examples/overflow.html" --locales en-US,de-DE --out <scratch>/o2 --chrome /usr/bin/google-chrome | diff - examples/expected-overflow-output.txt && echo SAME
SAME
# manifest.json, de-DE entry: "selector": "#buy", "text": "Jetzt kaufen und Versandkosten sparen", "scrollWidth": 289, "clientWidth": 128

$ node dist/cli.js "file://<scratch>/site/page-{locale}.html" --locales en-US,fr-FR --out <scratch>/o3 --chrome /usr/bin/google-chrome
i18n-shots: page.goto: net::ERR_FILE_NOT_FOUND at file://<scratch>/site/page-fr-FR.html
exit=2
$ ls <scratch>/o3
en-US.png  index.html  manifest.json
# manifest.json: "entries" holds en-US; "failed": { "locale": "fr-FR", "url": "file://<scratch>/site/page-fr-FR.html", "error": "page.goto: net::ERR_FILE_NOT_FOUND at ..." }

$ node dist/cli.js "file://$PWD/examples/page.html" --locales en-US --out <scratch>/o4 --timezone Bogus/Zone --chrome /usr/bin/google-chrome
i18n-shots: not a valid time zone: Bogus/Zone
exit=2
$ node dist/cli.js "file://$PWD/examples/page.html" --locales en-US,en-us --out <scratch>/o5 --chrome /usr/bin/google-chrome
i18n-shots: locale listed twice: en-us
exit=2
```

The committed example outputs are unchanged.
