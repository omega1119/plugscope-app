# PlugScope

Marketing website for **PlugScope**: a lightweight macOS menu-bar utility that maps and
explains your Mac's USB and Thunderbolt topology (buses, hubs, devices, link speeds, power
budgets, live disk throughput, and attached storage) in one clean, glanceable view.

Published by **Greenwood IT Consultancy Ltd**. Live at [plugscope.app](https://plugscope.app).

## Structure

Static HTML/CSS/JS site hosted on GitHub Pages.

```
plugscope-app/
├── index.html          # Root redirect shell (browser language, then ipapi.co country, then /en/)
├── privacy.html        # Root redirect shell for the privacy policy
├── sitemap.xml         # Every locale page, with hreflang alternates
├── robots.txt          # Points crawlers at sitemap.xml
├── CNAME               # plugscope.app
├── _config.yml         # Jekyll/GitHub Pages metadata
├── favicon.svg
├── assets/
│   ├── css/styles.css  # Shared stylesheet (dark/light theme, right-to-left rules)
│   ├── js/main.js      # Nav, footer, language dropdown, hreflang, theme toggle, cookie consent, store badge, JSON-LD
│   ├── js/redirect.js  # Root-page redirect: browser language, then ipapi.co country lookup, then English
│   └── images/         # Bezels, Mac App Store badges, screenshots/<locale>/*.webp
├── tools/              # make-screens.py + make-screens.swift: builds the screenshots (see Screenshots)
└── <locale>/           # One folder per language, 22 in all (see Localization)
    ├── index.html      # Landing page, also the marketing and support page
    └── privacy.html    # Privacy policy
```

## Localization

The site ships 22 languages, one folder each, with the same two pages in every folder:
`en`, `de`, `es`, `fr`, `pl`, `ja`, `ko`, `pt-br`, `pt-pt`, `zh-hans`, `zh-hant`, `ar`,
`bn`, `da`, `el`, `fi`, `hi`, `id`, `it`, `no`, `pa` and `sv`. The folder names are the
website segments that the App Store Connect metadata in the PlugScope app repo
(`fastlane/metadata/*/{marketing,support,privacy}_url.txt`, built by
`scripts/prepare_appstore_metadata.py`) points at, so do not rename them:

| Page | URL | File |
| --- | --- | --- |
| Marketing and support | `https://plugscope.app/<folder>` (GitHub Pages redirects to `/<folder>/`) | `<folder>/index.html` |
| Privacy policy | `https://plugscope.app/<folder>/privacy` | `<folder>/privacy.html` |

GitHub Pages serves `/de/privacy` from `de/privacy.html`. The simple local server does
not, see [LOCAL_DEV.md](LOCAL_DEV.md). Pages link to each other with the `.html` names,
while the canonical URL, the hreflang alternates and the sitemap use the extensionless
form that App Store Connect uses.

Arabic (`ar`) is right to left: its pages set `dir="rtl"` and `styles.css` has a
`[dir="rtl"]` block. `no` is Norwegian Bokmål (the app calls it `nb`), and `pt-br`,
`pt-pt`, `zh-hans` and `zh-hant` set `lang` to `pt-BR`, `pt-PT`, `zh-Hans` and `zh-Hant`.

The language dropdown in the header is built by `main.js` from the `data-languages`
attribute on each page. It is plain links, so it keeps no state: choosing a language
opens the same page in that language. The root `index.html` and `privacy.html` pick a
language from the browser's language list first. Only when that list does not name one of
the 21 non-English languages (an English browser, or a language the site does not have) does
`redirect.js` ask `https://ipapi.co/country/` for the visitor's country and map it to a
language with `COUNTRY_TO_LANG`. Any country not in the map, a failed or blocked lookup, or a
reply that takes longer than 2.5 s (`data-country-timeout-ms` on the script tag) goes to
English, and each failure is logged with `console.warn`. The lookup sends the visitor's IP
address to ipapi.co (Kloudend, Inc.), keeps no cookie or storage, and runs only on the two
root pages, never on a language page. The privacy policy discloses it in sections 2, 3, 5, 6
and 7 of every language, so change the script and all 22 `privacy.html` files together.

Google Analytics does not load on the redirect shells. On a language page, `main.js`
loads it only after the visitor accepts analytics cookies, or if that choice was
already saved. Advertising consent stays denied.

Copy was reused from the app's App Store Connect translations
(`docs/marketing/Rendered/PlugScope/<store locale>/macOS/app_store.json`) and, for the
legal clauses, from the `harmonic-tools` privacy pages. USB, Thunderbolt, SuperSpeed,
Gb/s, mA, IOKit and `system_profiler` stay untranslated, as in the app.

To add a language:

1. Copy `en/index.html` and `en/privacy.html` into a new folder named after the App
   Store Connect segment, set `<html lang="…" dir="…">`, the canonical and `og:`
   URLs, `og:locale`, and translate the copy. Translate the privacy policy from the
   English clause for clause.
2. Add the folder to the `data-languages` JSON on every page (and set `data-active-lang`
   on the new ones).
3. Add translated strings to the dictionaries in `assets/js/main.js` (`LANG_NAMES`,
   `UI_STRINGS`, `FOOTER_STRINGS`, `NAV_STRINGS`, `SKIP_STRINGS`, `COOKIE_STRINGS`,
   `STORE_BADGE_DATA`) and the code to `HREFLANG_LANGS`.
4. Add the code to `SUPPORTED_LANGS` (and `LOCALE_ALIASES` if browsers use other codes)
   in `assets/js/redirect.js`, and a `data-redirect-<lang>` attribute to the root
   `index.html` and `privacy.html`.
5. Add the folder's two pages to `sitemap.xml`, with the new alternate on every entry.
6. Bump the `?v=` number on `styles.css` and `main.js` in every page if either changed,
   then run `python3 .github/scripts/check-site.py .`.

## Screenshots

Each language page shows four laptops (overview, alerts, Thunderbolt, history). The laptop is
the bezel image `assets/images/Bezels/MacBook Air 13" - 4th Gen - Midnight.png`, and the
screen is a picture of the app running on a macOS desktop in that language, filling the
bezel's screen cut-out edge to edge. It is drawn at 2560 x 1664 px, which is exactly the
cut-out (the camera notch is part of the bezel, above the picture), and stored as 1280 x 832
WebP, about three times the size the page shows it at. It has no device frame, because the
page supplies the bezel. The popover hangs from the status item on the right (on the left in
Arabic, where the desktop is mirrored), and the empty area beside it carries the marketing
copy of the matching App Store panel in that language: the app icon, a headline (about 3.9 %
of the picture width) and a sub-headline, in light text on the dark desktop and dark text on
the light one. The words are not written here: they are the `panels` (scene, headline,
subheadline) of each locale's `app_store.json` in the app repo, so the site and the App Store
say the same thing. To change a line, change it there.

Files are `assets/images/screenshots/<locale folder>/plugscope-<scene>-<light|dark>.webp`,
for the 22 locale folders and the scenes `overview`, `alerts`, `thunderbolt` and `history`:
176 files, about 8.5 MiB in all (33 to 67 KiB each), of which a visitor loads the four for the current theme. The
`<picture>` in each page names the dark file in a `<source data-theme="dark">` (with a
`prefers-color-scheme: dark` media query, so a dark browser fetches only the dark files) and
the light one as the `<img>`, and `main.js` swaps them with the theme toggle. The screen box in
`styles.css` (`.device-shot__screen`) is the cut-out of the bezel image in percentages. If the
bezel image or the picture size changes, measure the cut-out again. The laptop is the same
in every language: the Arabic page uses the same bezel, and only the desktop inside the
picture is mirrored, as macOS mirrors its menu bar.

The pictures come from the app's own screenshot mode, which draws fixed demo data (made-up
device names, never the machine's real devices) in the language it is launched in. They are
rebuilt in two steps.

1. Capture the app in the PlugScope app repo (`../PlugScope`), for both appearances. The
   `fastlane mac screenshots` lane captures dark only, so the website uses the same capture
   with light added:

   ```zsh
   cd ../PlugScope
   xcodebuild -project PlugScope.xcodeproj -scheme PlugScope -configuration Debug \
     -destination 'platform=macOS,arch=arm64' -derivedDataPath /tmp/plugscope-build \
     CODE_SIGN_IDENTITY="-" CODE_SIGNING_REQUIRED=NO build
   ```

   Copy the built app (`/tmp/plugscope-build/Build/Products/Debug/PlugScope.app`) to
   `/tmp/plugscope-capture/` and re-sign the copy without the App Sandbox, as the lane's
   `unsandboxed_capture_copy` does (`ditto`, then `codesign --force --deep --sign -
   --entitlements <plist with only com.apple.security.device.usb>`), so the capture can write
   to a plain folder. Then run it once per store locale (`APP_LOCALES` in
   `../PlugScope/fastlane/Fastfile` lists the `-AppleLanguages` and `-AppleLocale` values;
   Arabic also needs `-AppleTextDirection YES`):

   ```zsh
   SCREENSHOT_SELF_CAPTURE=1 SCREENSHOT_OUTPUT=/tmp/plugscope-captures \
   UITEST_SCENES=alerts,overview,thunderbolt,history UITEST_STYLES=dark,light UITEST_LANG=de-DE \
   /tmp/plugscope-capture/PlugScope.app/Contents/MacOS/PlugScope -uiTestScreenshots 1 \
   -AppleLanguages "(de)" -AppleLocale de_DE
   ```

   This needs no Screen Recording or Automation permission. `UITEST_LANG` is the store
   locale and names the output folder, `/tmp/plugscope-captures/<store locale>/`.

2. Build the website pictures from those captures:

   ```zsh
   python3 tools/make-screens.py /tmp/plugscope-captures            # all 22 locales
   python3 tools/make-screens.py /tmp/plugscope-captures --locales de-DE,ja
   ```

   `tools/make-screens.py` uses only the Python standard library, the `swift` command-line
   tools (for `tools/make-screens.swift`, which draws the desktop and sets the text with
   CoreGraphics and CoreText) and `cwebp` (`brew install webp`). Besides the captures it reads,
   all from the app repo (`../PlugScope`):

   - the copy: `docs/marketing/Rendered/PlugScope/<store locale>/macOS/app_store.json`, its
     `panels` (`--copy-root` points at the folder of the locale folders);
   - the app icon: `docs/icons/PlugScopeMacAppIcon Exports/PlugScopeMacAppIcon-macOS-Default-1024@1x.png`,
     the export of the app's Icon Composer icon that the App Store panels use (`--icon`). It
     is drawn with a soft white glow on the dark desktop and a soft shadow on the light one.
     The `AppIcon.appiconset` in the asset catalog is an older design the app no longer uses;
   - the status item: `PlugScope/Assets.xcassets/MenuIcon.imageset/MenuIcon.pdf`
     (`--menu-icon`).

   Fonts are the Mac's own, none is bundled: SF Pro (the system font) for Latin, Greek,
   Cyrillic, digits and units such as "Gb/s", and per script Geeza Pro (Arabic), Kohinoor
   Bangla, Kohinoor Devanagari (Hindi), Gurmukhi Sangam MN (Punjabi), Hiragino Sans
   (Japanese), Apple SD Gothic Neo (Korean), PingFang SC and PingFang TC (Chinese). The text
   is shaped by Core Text (Arabic and the Indic scripts included), wrapped between words, or
   between characters for Chinese and Japanese, never inside a word or a unit, and balanced
   over its lines. The headline is 100 px at most and shrinks to 72 px to fit; the
   sub-headline is 46 px.

   The run stops, naming the locale and scene, if a capture or a caption is missing, a caption
   does not fit its column, a character has no glyph in its font, the text has less than
   4.5:1 contrast with the wallpaper behind it, or the copy block leaves its column (150 px
   from the screen edge, 100 px from the popover) or comes within 80 px of the menu bar or the
   bottom edge. `--report FILE` writes what was measured
   for every picture (sizes, wrapped lines, ink extents, fonts, contrast) as JSON. The output
   is the same on every run.

The paywall is not one of the scenes. The app captures it for en-GB only (it is the In-App
Purchase review screenshot, and its price is not per locale), so there is no paywall picture
for the other 21 languages. The one-time purchase is described in the page text instead.

`og:image` and `twitter:image` on every page are the app icon, which is the same in every
language, and the JSON-LD has no image. The screen pictures are 1.54:1 WebP, not the 1.91:1
that social cards use, so they are not used there.

## Local preview

See [LOCAL_DEV.md](LOCAL_DEV.md).