#!/usr/bin/env python3
"""Build the laptop-screen pictures for the website from raw PlugScope app captures.

Usage:
    python3 tools/make-screens.py <captures_dir> [--locales de-DE,ja] [--menu-icon PATH]
                                  [--icon PATH] [--copy-root DIR] [--quality 90]
                                  [--report FILE]

<captures_dir> holds one folder per App Store Connect store locale (en-GB, de-DE, ar-SA,
no, pt-BR, zh-Hans, ...), each with the raw window PNGs from the app's self-capture mode,
named plugscope-<scene>-mac-<light|dark>.png, for the four scenes in SCENES. See
"Screenshots" in the README for how to capture them.

For every locale, scene and appearance this draws the macOS desktop (wallpaper, menu bar,
PlugScope status item, the popover hanging from it) at the laptop display size
(2560 x 1664, the screen cut-out of the bezel image), with tools/make-screens.swift, plus
the marketing copy of the matching App Store panel in the empty area beside the popover:
the app icon, a headline and a sub-headline. Then it writes a half-size WebP (1280 x 832) to

    assets/images/screenshots/<site folder>/plugscope-<scene>-<light|dark>.webp

The picture has no device frame: the page supplies the bezel.

Inputs, all in the PlugScope app repo (../PlugScope):
  - the copy: `panels` (scene, headline, subheadline) in
    docs/marketing/Rendered/PlugScope/<store locale>/macOS/app_store.json, the same words
    as the App Store panels (--copy-root). Nothing is written or translated here, and a
    locale or scene with no copy stops the run;
  - the app icon: docs/icons/PlugScopeMacAppIcon Exports/PlugScopeMacAppIcon-macOS-Default-1024@1x.png,
    the export of the app's Icon Composer icon that the App Store panels use (--icon);
  - the menu-bar status item: PlugScope/Assets.xcassets/MenuIcon.imageset/MenuIcon.pdf
    (--menu-icon);
  - fonts: SF Pro (the system font) for Latin, Greek and Cyrillic and for digits and units,
    and a macOS system font per script (SCRIPT_FONTS below). None is bundled.

The renderer stops, naming the locale and scene, if a caption does not fit its column, a
character has no glyph, the text contrasts less than 4.5:1 with the wallpaper behind it,
or the copy block comes too close to the popover or the screen edge. `--report FILE`
writes what it measured for every picture (sizes, wrapped lines, ink extents, fonts,
contrast) as JSON.

Needs macOS (the swift command-line tools, for CoreGraphics and CoreText) and cwebp
(Homebrew: `brew install webp`). Only the Python standard library is used.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SWIFT_FILE = os.path.join(REPO_ROOT, "tools", "make-screens.swift")
OUTPUT_ROOT = os.path.join(REPO_ROOT, "assets", "images", "screenshots")
DEFAULT_MENU_ICON = os.path.normpath(os.path.join(
    REPO_ROOT, "..", "PlugScope", "PlugScope", "Assets.xcassets", "MenuIcon.imageset", "MenuIcon.pdf"))
# The app's icon as the App Store panels draw it. The app's icon is the Icon Composer file
# PlugScope/PlugScopeMacAppIcon.icon (ASSETCATALOG_COMPILER_APPICON_NAME in the project);
# this is its 1024 px export, with rounded corners. The AppIcon.appiconset in the asset
# catalog is an older, unused design, so it is not the source.
DEFAULT_ICON = os.path.normpath(os.path.join(
    REPO_ROOT, "..", "PlugScope", "docs", "icons", "PlugScopeMacAppIcon Exports",
    "PlugScopeMacAppIcon-macOS-Default-1024@1x.png"))
# Where each store locale's marketing copy (`panels` of app_store.json) lives.
DEFAULT_COPY_ROOT = os.path.normpath(os.path.join(
    REPO_ROOT, "..", "PlugScope", "docs", "marketing", "Rendered", "PlugScope"))
COPY_PLATFORM_FOLDER = "macOS"

# The scenes the page shows, in page order. They are the listing scenes of the app's
# screenshot lane (SCENES in fastlane/Fastfile). The paywall is left out: the app captures
# it for en-GB only, and its price is not per locale.
SCENES = ("overview", "alerts", "thunderbolt", "history")
STYLES = ("light", "dark")

# Output size: half the display's native 2560 x 1664, about three times the largest size
# the page shows the screen at.
OUTPUT_WIDTH = 1280
OUTPUT_HEIGHT = 832

# App Store Connect store locale -> (site folder, -AppleLocale). The site folders are
# the locale folders of this repo. The -AppleLocale is the value the app is captured with
# (APP_LOCALES in the app repo's fastlane/Fastfile); the clock in the menu bar is written
# in that locale's time format.
LOCALES = {
    "ar-SA": ("ar", "ar_SA"),
    "bn-BD": ("bn", "bn_BD"),
    "da": ("da", "da"),
    "de-DE": ("de", "de_DE"),
    "el": ("el", "el"),
    "en-GB": ("en", "en_GB"),
    "es-ES": ("es", "es_ES"),
    "fi": ("fi", "fi"),
    "fr-FR": ("fr", "fr_FR"),
    "hi": ("hi", "hi"),
    "id": ("id", "id"),
    "it": ("it", "it"),
    "ja": ("ja", "ja"),
    "ko": ("ko", "ko"),
    "no": ("no", "nb_NO"),
    "pa-IN": ("pa", "pa_IN"),
    "pl": ("pl", "pl"),
    "pt-BR": ("pt-br", "pt_BR"),
    "pt-PT": ("pt-pt", "pt_PT"),
    "sv": ("sv", "sv"),
    "zh-Hans": ("zh-hans", "zh_Hans"),
    "zh-Hant": ("zh-hant", "zh_Hant"),
}

# Right-to-left store locales: the desktop is mirrored, the app capture is not touched.
RTL_LOCALES = frozenset({"ar-SA"})

# Font families that carry each locale's script, tried before the system's own fallback.
# All ship with macOS. Latin, Greek, Cyrillic, digits and unit symbols ("20 Gb/s") come
# from the system UI font (SF Pro) in every locale, so locales not listed use it alone.
# The same table as SCRIPT_FONTS in the app repo's scripts/composite_appstore_screenshots.py.
# The renderer stops if a family is not installed ("SF Arabic" is not installable by name,
# so Arabic uses Geeza Pro).
SCRIPT_FONTS = {
    "ar-SA": ["Geeza Pro"],
    "bn-BD": ["Kohinoor Bangla"],
    "hi": ["Kohinoor Devanagari"],
    "pa-IN": ["Gurmukhi Sangam MN"],
    "ja": ["Hiragino Sans"],
    "ko": ["Apple SD Gothic Neo"],
    "zh-Hans": ["PingFang SC"],
    "zh-Hant": ["PingFang TC"],
}


def load_copy(copy_root: str, store_locale: str) -> dict[str, tuple[str, str]]:
    """Return {scene: (headline, subheadline)} from the locale's app_store.json.

    Any gap stops the run with the locale and scene named, so a picture is never drawn
    with a missing or English fallback caption."""
    path = os.path.join(copy_root, store_locale, COPY_PLATFORM_FOLDER, "app_store.json")
    if not os.path.isfile(path):
        sys.exit(f"ERROR locale {store_locale!r}: {path} not found, so there is no copy to draw")
    with open(path, encoding="utf-8") as handle:
        try:
            panels = json.load(handle).get("panels")
        except json.JSONDecodeError as error:
            sys.exit(f"ERROR locale {store_locale!r}: {path} is not valid JSON ({error})")
    if not isinstance(panels, list):
        sys.exit(f"ERROR locale {store_locale!r}: {path} has no `panels` list")
    by_scene = {panel.get("scene"): panel for panel in panels if isinstance(panel, dict)}
    copy: dict[str, tuple[str, str]] = {}
    for scene in SCENES:
        panel = by_scene.get(scene)
        if panel is None:
            sys.exit(f"ERROR locale {store_locale!r}, scene {scene!r}: no entry in `panels` of {path}")
        for key in ("headline", "subheadline"):
            value = panel.get(key)
            if not isinstance(value, str) or not value.strip():
                sys.exit(f"ERROR locale {store_locale!r}, scene {scene!r}: `{key}` is missing or empty in {path}")
        copy[scene] = (panel["headline"], panel["subheadline"])
    return copy


def selected_locales(value: str | None) -> list[str]:
    if not value:
        return list(LOCALES)
    requested = [item.strip() for item in value.split(",") if item.strip()]
    unknown = [item for item in requested if item not in LOCALES]
    if unknown:
        sys.exit(f"ERROR unknown locale(s) {', '.join(unknown)}. Store locales: {', '.join(LOCALES)}")
    return requested


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("captures_dir", help="folder of <store locale>/plugscope-<scene>-mac-<style>.png")
    parser.add_argument("--locales", help="comma-separated store locales (default: all 22)")
    parser.add_argument("--menu-icon", default=DEFAULT_MENU_ICON, help="MenuIcon.pdf of the app")
    parser.add_argument("--icon", default=DEFAULT_ICON, help="1024 px app icon PNG drawn above the headline")
    parser.add_argument("--copy-root", default=DEFAULT_COPY_ROOT,
                        help="folder of <store locale>/macOS/app_store.json holding the panel copy")
    parser.add_argument("--report", help="write what the renderer measured, as JSON, to this file")
    parser.add_argument("--quality", type=int, default=90, help="WebP quality 0 to 100 (default 90)")
    args = parser.parse_args()

    if not os.path.isfile(args.menu_icon):
        sys.exit(f"ERROR the menu-bar icon {args.menu_icon} does not exist (pass --menu-icon)")
    if not os.path.isfile(args.icon):
        sys.exit(f"ERROR the app icon {args.icon} does not exist (pass --icon)")
    if not os.path.isdir(args.copy_root):
        sys.exit(f"ERROR the copy folder {args.copy_root} does not exist (pass --copy-root)")
    if not os.path.isfile(SWIFT_FILE):
        sys.exit(f"ERROR {SWIFT_FILE} is missing")

    jobs = []
    with tempfile.TemporaryDirectory(prefix="plugscope-screens-") as scratch:
        for store_locale in selected_locales(args.locales):
            site_folder, apple_locale = LOCALES[store_locale]
            copy = load_copy(args.copy_root, store_locale)
            for scene in SCENES:
                for style in STYLES:
                    source = os.path.join(args.captures_dir, store_locale, f"plugscope-{scene}-mac-{style}.png")
                    if not os.path.isfile(source):
                        sys.exit(f"ERROR missing capture {source}")
                    jobs.append({
                        "src": source,
                        "dst": os.path.join(scratch, f"{site_folder}-{scene}-{style}.png"),
                        "style": style,
                        "label": f"{store_locale}/{scene}",
                        "rtl": store_locale in RTL_LOCALES,
                        "appleLocale": apple_locale,
                        "menuIcon": args.menu_icon,
                        "headline": copy[scene][0],
                        "subhead": copy[scene][1],
                        "icon": args.icon,
                        "scriptFonts": SCRIPT_FONTS.get(store_locale, []),
                        "site_folder": site_folder,
                        "scene": scene,
                    })

        jobs_path = os.path.join(scratch, "jobs.json")
        with open(jobs_path, "w", encoding="utf-8") as handle:
            json.dump(jobs, handle, ensure_ascii=False)
        render = subprocess.run(["swift", SWIFT_FILE, jobs_path], text=True, capture_output=True)
        if render.returncode != 0:
            sys.exit(f"ERROR the swift renderer failed: {render.stderr.strip()}")
        if args.report:
            reports = [json.loads(line[len("REPORT "):]) for line in render.stdout.splitlines()
                       if line.startswith("REPORT ")]
            with open(args.report, "w", encoding="utf-8") as handle:
                json.dump(reports, handle, ensure_ascii=False, indent=1)

        total_bytes = 0
        for job in jobs:
            folder = os.path.join(OUTPUT_ROOT, job["site_folder"])
            os.makedirs(folder, exist_ok=True)
            target = os.path.join(folder, f"plugscope-{job['scene']}-{job['style']}.webp")
            encode = subprocess.run(
                ["cwebp", "-quiet", "-q", str(args.quality), "-m", "6",
                 "-resize", str(OUTPUT_WIDTH), str(OUTPUT_HEIGHT), job["dst"], "-o", target],
                text=True, capture_output=True)
            if encode.returncode != 0:
                sys.exit(f"ERROR cwebp failed for {job['dst']}: {encode.stderr.strip()}")
            total_bytes += os.path.getsize(target)
        print(f"Wrote {len(jobs)} images, {total_bytes / 1024 / 1024:.1f} MiB, to {OUTPUT_ROOT}")


if __name__ == "__main__":
    main()
