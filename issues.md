# Issues

- [ ] The viewport size is fixed at 800 by 600.
- [x] Locale is set through the browser context. Pages that choose a language from the URL need a URL per locale. Fixed: `{locale}` URL placeholder and `--cookie NAME`.
- [ ] Direction is recorded but not forced on the page.
- [ ] Only Chromium is run.
- [ ] One locale that fails stops the run, so later locales are not captured. `index.html` and `manifest.json` are now written for the locales captured before the failure and record it (`failed` in the manifest); continuing past a failed locale is in backlog.md.
- [ ] Reported overflow widths include padding, which the README did not say (now documented). For `examples/overflow.html` the box is styled `width: 120px; padding: 4px`, and the manifest reports `"scrollWidth": 289, "clientWidth": 128`. Reproduction: `node dist/cli.js "file://$PWD/examples/overflow.html" --locales de-DE --out shots --chrome /usr/bin/google-chrome`, then read `shots/manifest.json`. This is the browser's `clientWidth`; the open question is whether the index should also show the CSS width.
