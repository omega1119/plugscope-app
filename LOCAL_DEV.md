# Local Development (Python Static Server)

This site is a static HTML/CSS/JS site served from the repo root. The fastest way to preview locally is with Python's built-in HTTP server.

## Prerequisites
- macOS with Python 3 installed (`python3 --version`)
- Default shell: zsh

## Start the server
```zsh
cd "/Users/simonwhite/Documents/repos/plugscope-app"
python3 -m http.server 8080
```

## Open in the browser
- Visit: `http://localhost:8080/` (redirects by browser language, then by the visitor's country from ipapi.co, English otherwise). With an English browser this makes a real request to `https://ipapi.co/country/` from your machine. Only the root pages do this, never `/en/` or any other language folder, so open a folder directly to avoid it.
- English landing: `http://localhost:8080/en/`
- Privacy policy: `http://localhost:8080/en/privacy.html`
- Any other language: `http://localhost:8080/<folder>/` and `http://localhost:8080/<folder>/privacy.html`,
  for example `de`, `pt-br`, `zh-hans` and the right-to-left `ar` (see the folder list in the README)

The live site also answers to the extensionless URLs that App Store Connect uses
(`/de`, `/de/privacy`) because GitHub Pages resolves them. Python's server does not:
`/de` redirects to `/de/` as expected, but `/de/privacy` is a 404 locally. Use the `.html`
name while previewing.

## Check the site
```zsh
python3 .github/scripts/check-site.py .
```
This checks that every locale folder has the same pages, that `HREFLANG_LANGS` in `main.js`
matches the folders, that each `data-languages` link resolves, and the basic markup rules.

## Screenshots
The laptop pictures are WebP files in `assets/images/screenshots/<folder>/`, committed, so
previewing needs no build step. Rebuilding them (after the app's interface or wording
changes, or when a panel headline in the app repo changes) is described under "Screenshots"
in the [README](README.md). It needs the app repo beside this one (`../PlugScope`) for the
copy and the app icon, macOS for the fonts, and `cwebp`.

## Stop the server
- Press `Ctrl+C` in the terminal.

## Troubleshooting
- Clear cache/hard refresh if assets look stale.
- If port 8080 is in use, pick another port:
```zsh
python3 -m http.server 9000
```

## Optional: Node http-server
```zsh
npm install -g http-server
cd "/Users/simonwhite/Documents/repos/plugscope-app"
http-server -p 8080
```
