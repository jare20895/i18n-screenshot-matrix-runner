# Backlog

- [x] A URL template with a `{locale}` placeholder.
- [x] A locale cookie (`--cookie NAME`).
- [x] Overflow probe with markers on the screenshots and index page.
- [ ] Vertical overflow and clipping by a parent in the overflow probe.
- [ ] Several routes per run (the plan's contact sheet of routes x locales).
- [ ] Configurable viewport sizes.
- [ ] Firefox and WebKit through Playwright.
- [x] Write `index.html` and `manifest.json` for the locales captured before a failure, with the failed locale recorded.
- [ ] Keep going when one locale fails, and capture the later locales (see issues.md).
- [ ] A config file (from the original spec: base URL, routes, locales, switch strategy). The spec named YAML; JSON would avoid a dependency.
- [ ] Pseudo-locales as first-class locales (from the original spec), for example an expanded-text pseudo-locale to find overflow before translations exist.
- [ ] An opt-in non-zero exit code when overflow is found, for CI.
- [ ] Publish and tag `v0.1.0` (deferred until the repository is published).
