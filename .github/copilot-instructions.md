<!-- BEGIN GENERATED (web-common/agents/copilot-instructions.md -- edits here are overwritten by tools/sync-agent-config.sh) -->

# Agent instructions

This is a static site: hand-written HTML, CSS, and vanilla JS, deployed to GitHub
Pages from the `main` branch. There is no build step, no npm, no bundler, and no
framework (React, Vue, a static site generator's templating, etc.). Edit the HTML
files directly: do not introduce a build pipeline to "improve" this.

## Never change these without explicit approval

These are load-bearing. Changing them silently breaks live URLs, analytics history,
or JS that reads them by exact string:

- **URL slugs and file paths** (e.g. `en/products/metric.html`). Renaming or moving
  a page breaks bookmarks, search rankings, and inbound links from the App Store or
  other sites.
- **Anchor IDs** (`id="..."` targeted by in-page links or external deep links).
- **The Google Analytics measurement ID** (`G-XXXXXXXXXX` in the `gtag.js` snippet).
  Changing it silently orphans historical analytics data.
- **`data-*` attribute contracts** read by `assets/js/main.js` and
  `assets/js/redirect.js`, e.g. `data-languages`, `data-active-lang`,
  `data-footer-type`, `data-store` / `data-store-product`, `data-redirect-<lang>`,
  `data-theme` on `<source>` elements. These scripts parse specific attribute names
  and values; renaming or restructuring one without updating the JS (and every HTML
  file that uses it) breaks the feature with no error.

## General conventions

- No external `<script src>` beyond Google's `gtag.js`: do not add other
  third-party scripts without asking first.
- Fonts are self-hosted (`assets/fonts/*.woff2` + `@font-face` in `styles.css`), not
  loaded from Google Fonts or any other external stylesheet host. Every repo used to
  load its body font (usually Inter) from `fonts.googleapis.com`; all were migrated
  to self-hosted `@font-face` declarations in Sep 2026. Don't reintroduce an external
  font `<link>`: add a new self-hosted woff2 instead.
- When adding a page, copy an existing locale's page as the template rather than
  writing one from scratch, to keep markup structure consistent across locales.
- Copy must not read as generic AI text: follow
  `.github/instructions/copy.instructions.md` for any visitor-facing wording
  (specifics over adjectives, no filler patterns, no invented claims).
- Privacy and terms pages follow `.github/instructions/legal.instructions.md`: same
  sections and clause wording on every site, describing only what the site actually does.

<!-- END GENERATED -->

<!-- Per-repo notes go below this line. Never touched by the sync script. -->

## plugscope-app specifics

- Domain `plugscope.app`. Publisher Greenwood IT Consultancy Ltd. One product:
  PlugScope, a macOS menu-bar utility that maps USB and Thunderbolt topology. Mac App
  Store only (no iOS version).
- Google Analytics measurement ID `G-WMME265SQC`: unique to this repo. It is NOT shared
  with `harmonic-tools` (`G-JQ9FPYHNVR`).
- All 22 app languages are live, one folder each (`en`, `de`, `es`, `fr`, `pl`, `ja`, `ko`,
  `pt-br`, `pt-pt`, `zh-hans`, `zh-hant`, `ar`, `bn`, `da`, `el`, `fi`, `hi`, `id`, `it`,
  `no`, `pa`, `sv`). The folder names are the segments in the PlugScope app repo's App
  Store Connect metadata (`marketing_url`, `support_url` and `privacy_url`), which are
  `https://plugscope.app/<folder>` and `https://plugscope.app/<folder>/privacy`. Do not
  rename a folder or a page without changing that metadata too. `main.js` has `LANG_NAMES`,
  `UI_STRINGS`, `NAV_STRINGS`, `FOOTER_STRINGS`, `SKIP_STRINGS`, `COOKIE_STRINGS`,
  `STORE_BADGE_DATA`, `STORE_URLS`, `HREFLANG_LANGS` and `resolveLang()`, and `redirect.js`
  has `SUPPORTED_LANGS` and `LOCALE_ALIASES`. Adding a locale means touching all of them
  (see the README, and `prompts/add-locale.prompt.md` in `web-common`), plus `sitemap.xml`.
- `redirect.js` redirects by browser language first and, only when that does not name a
  non-English version, looks the visitor's country up with a GET to
  `https://ipapi.co/country/` (`COUNTRY_TO_LANG`; unmapped country, failure or timeout means
  English). This sends the visitor's IP address to a third party and runs only on the root
  `index.html` and `privacy.html`. Sections 2, 3, 5, 6 and 7 of every `privacy.html` describe
  it, so any change to the lookup (a different provider or endpoint, extra data, storing the
  result) needs the policy changed in all 22 folders in the same commit.
- Arabic (`ar`) sets `dir="rtl"`. Keep any new layout rule in `styles.css` logical or give it
  a `[dir="rtl"]` counterpart.
- Canonical URLs, hreflang alternates and the sitemap use the extensionless forms
  (`/de/`, `/de/privacy`) that App Store Connect uses. Page-to-page links keep the
  `.html` names so the site also works on a plain local server.
- Root `index.html` and `privacy.html` are redirect shells into the locale folders. The real
  pages are `<folder>/index.html` and `<folder>/privacy.html`. There is no terms page.
  The landing page doubles as the support page (the `#support` section carries the
  contact email), because App Store Connect uses it as the support URL.
- Store badge behaviour: `STORE_URLS` maps a product name to its App Store URL. A
  product without an entry renders a non-clickable badge. `data-store` and
  `data-store-product` on the page drive this, so keep them in step with the JS.
- `assets/css/styles.css` shares rules with `harmonic-tools` but also contains
  PlugScope-specific styles. If you change shared rules here, say so in the PR.
- Cache-busting: CSS and JS are referenced with a `?v=N` query string. Bump it when
  you change `styles.css` or `main.js`.
- Screenshots: the four laptops on each language page show
  `assets/images/screenshots/<folder>/plugscope-<scene>-<light|dark>.webp`. These desktop
  pictures (wallpaper, menu bar, PlugScope popover, in that language) fill the screen
  cut-out of the bezel image and carry no device frame. They are drawn at 2560 x 1664
  and stored at 1280 x 832. The empty area beside the popover carries the app icon, a
  headline and a sub-headline: the locale's App Store panel copy, read from `panels` in the
  app repo's `docs/marketing/Rendered/PlugScope/<store locale>/macOS/app_store.json`
  (never written or translated on this site; change it there). They are built by
  `tools/make-screens.py` from the app's own demo-data captures (never real devices), the
  copy, the app icon export and the Mac's system fonts (SF Pro, plus a font per script), see
  "Screenshots" in the README. Do not put a screenshot of a real Mac in that folder, and keep every language on
  the same four scenes (the paywall is captured for en-GB only, so it is not one). The
  `.device-shot__screen` percentages in `styles.css` are the bezel image's cut-out.
  `tools/` is a build helper, not part of the site.

## How to build it

Rules for the code itself.

- **Skeleton first.** Get the thinnest end-to-end path running (entry point, one real input,
  one real output) before filling anything in. Stub the rest. It runs at every step, not
  only at the end.
- **Build what the task needs, the obvious way.** No option, layer, config switch or
  abstraction for a case nobody asked for. Optimise only after measuring a problem.
- **Two copies are fine, extract on the third.** The wrong abstraction costs more than a
  duplicated block.
- **Fail loudly.** No error handler that swallows the failure or returns an empty value, no
  default that hides a missing setting, no retry loop that ends in silence. Put the
  offending value in the error message.
- **Delete what your change made dead:** imports, helpers, flags, files. Leave code you did
  not touch and do not understand, and ask before removing it.
- **Names say what they do.** Parameters, flags, config keys and public functions get the
  long name: `wait_until_saved`, not `wait` (in the case style the repo already uses).
  Loop indices can stay short.
- **The human owns the architecture.** Do not change the stack, data model, public
  interface or folder layout on your own initiative. Propose it, say why, wait. Once
  agreed, record the decision where this repo records decisions: `docs/decisions/` if it
  exists, otherwise the README or the nearest docs folder. If there is none, ask.
- **Review against the checklist, not from memory.** Before reporting done, walk the diff
  through `.github/review-checklist.md`, in a fresh context or a second agent where you
  can. When a defect gets past it, add a line.

Sources for each rule are in `.github/review-checklist.md`.
