# i18n-screenshot-matrix-runner

`i18n-shots` opens one page once for each locale you name, with that locale and time zone set in the browser, and saves a full-page screenshot of each. It also writes an `index.html` to compare them side by side and a `manifest.json` that records the direction of each locale. Use it to review dates, numbers, text direction, and layout across markets before release.

## Safe Public Boundary

Opens only the URL you give it, in a headless browser you have installed. It sends nothing. The screenshots show whatever the page shows, so review them before sharing, and do not run it against pages that show personal data you are not allowed to copy.

## Install

The package is not published to a registry yet. Build it and install the tarball:

```bash
npm install
npm run build
npm pack                                                   # writes i18n-screenshot-matrix-runner-0.1.0.tgz
npm install ./i18n-screenshot-matrix-runner-0.1.0.tgz      # in the other project
npm install playwright-core                                # the browser driver (peer dependency)
```

You also need a Chrome or Chromium executable, passed with `--chrome`.

Requires Node.js 20 or later (`engines` in `package.json`). The recorded runs used Node.js 22 and 24; Node.js 20 itself has not been run.

## Usage

```bash
i18n-shots https://staging.example.internal/checkout \
  --locales en-US,ar-EG,de-DE,ja-JP --out shots --timezone Europe/Paris --chrome /usr/bin/google-chrome
```

Open `shots/index.html` to compare the screenshots.

Demo, from the project folder (after `npm run build`):

```bash
node dist/cli.js "file://$PWD/examples/page.html" --locales en-US,ar-EG --out /tmp/shots --timezone Europe/Paris --chrome /usr/bin/google-chrome   # examples/expected-output.txt
```

The screenshots are not committed, because they depend on the fonts installed.

Overflow demo:

```bash
node dist/cli.js "file://$PWD/examples/overflow.html" --locales en-US,de-DE --out /tmp/shots --chrome /usr/bin/google-chrome   # examples/expected-overflow-output.txt
```

The German label is too wide for its box (styled `width: 120px` with 4px padding, so the browser reports `clientWidth` 128 and `scrollWidth` 289 in `manifest.json`), so `de-DE` is reported with `[1 overflowing]` and the box is outlined in red in `de-DE.png`.

## Locale in the URL or a cookie

- Put `{locale}` in the URL to open a different URL per locale, for example `https://staging.example.internal/{locale}/checkout` or `...?lang={locale}`. Every placeholder is replaced with the URL-encoded locale.
- `--cookie NAME` sets a cookie `NAME=<locale>` for the page URL before it loads. It needs an `http` or `https` URL (browsers do not keep cookies for `file://`).

## Overflow markers

After the page loads, every element with its own text whose content is wider than its box (`scrollWidth > clientWidth`) is reported. The element is outlined in red before the screenshot, listed under the screenshot in `index.html` (with a CSS selector and the widths), and stored in `manifest.json` under each entry's `overflow`. The CLI adds `[N overflowing]` to the locale's line. `--no-annotate` keeps the screenshot unmarked but still reports the elements. The widths are the browser's `scrollWidth` and `clientWidth`, so they include padding and are not the CSS `width`. Overflow does not change the exit code; to fail a CI job on overflow, read `manifest.json`.

## What is set for each locale

- The browser language (`navigator.language`) and the matching `Accept-Language` header, from the locale.
- The time zone, from `--timezone` (default UTC), the same for every locale.
- A fresh browser context per locale, so cookies and storage from one locale do not affect the next.

The text direction is recorded in the manifest and index (`ltr` or `rtl`) from the language. The page is not changed to be right-to-left; that depends on the page's own `dir` handling, which the screenshot shows.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Screenshots written. |
| 2 | Missing URL, locales, or output directory; an invalid or repeated locale tag (tags are compared ignoring case, so `en-US,en-us` is refused); an invalid cookie name or `--cookie` with a non-http(s) URL; an invalid `--timezone`; the browser could not run; or a page failed to load. |

Input errors (locales, cookie, time zone) are reported before the browser starts and before the output directory is created. A failure on any locale stops the whole run with code 2 and the first line of the browser's error. Later locales are not captured, but `index.html` and `manifest.json` are still written for the locales captured so far, and both record the locale that stopped the run (in `manifest.json`, a `failed` object with `locale`, `url` and `error`; it is absent when every locale succeeds).

## Limits

- Only Chromium is driven. Other engines are not run.
- The page is loaded as it is. Pages that show a language choice on first load need their own setup; the URL placeholder and `--cookie` cover pages that read the locale from the URL or a cookie.
- The overflow probe checks horizontal overflow of elements with their own text. Vertical clipping and text cut off by a parent are not detected.
- Layout is captured at 800 by 600 for the viewport and full page height. Other sizes need a change in the code (the library's `run()` accepts a `viewport` option; the CLI has no flag for it).
- One URL per run (optionally templated with `{locale}`). There is no config file and no list of routes; run the command once per route into separate folders.
- One page that fails to load stops the run: later locales are not captured. The index and manifest list the locales captured before it and record the failure.
- Options are parsed by hand: unknown flags are ignored, and there is no `--help` option (on its own it prints the usage line, because the URL is missing, and exits 2).

## Non-goals

- Checking text. Use `icu-message-format-linter` and the other checks in this repository for messages.
- Comparing screenshots pixel by pixel. The output is for human review.

## Development

```bash
npm install
npm test          # runs from the project folder; browser tests need SHOTS_CHROME
npm run lint
npm run build
```

See [validation.md](validation.md) for the executed evidence, [issues.md](issues.md) for known defects, and [backlog.md](backlog.md) for planned work.
