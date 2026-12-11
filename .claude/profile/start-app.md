# Profile of /wh:start-app

## Services
static — start `python3 -m http.server <port>` at the repo root · stop `kill <pid>` · status and health `curl -fsS -o /dev/null http://127.0.0.1:<port>/index.html` (HTTP 200) · log: the server's stdout. [README]
Optional: the app also runs with no service at all (§ Client). Ports: `_common § Ports`. [README]

## Client
Browser (Chrome or Firefox) on `http://127.0.0.1:<port>/index.html`, or `index.html` opened straight from disk. [README]
It calls nothing but `./chacara.json` of the same folder, once at startup. [js/persistence.js]
Windowless alternative: the health `curl` only proves the page is served; the canvas has no headless check in the repo. [git ls-files]

## Alternative
—

## State
`./chacara.json` at the root: the owner's saved map, loaded at startup only over HTTP. [README]
Browser `localStorage` per origin (keys `chacara_autosave`, `chacara_autosave_ts`): the fallback when the file is not found. [js/persistence.js]
`stop` deletes nothing. Disposable state: serve on another port (another origin, empty `localStorage`) from a folder without `./chacara.json`. [js/persistence.js]

## Dev credentials
—

## Signals
The saved map does not load at startup → page opened from disk (the fetch of `./chacara.json` is blocked) → serve over HTTP, or use the "Carregar" button. [README]
The satellite image is gone after a reload → `localStorage` quota exceeded, the autosave dropped the image → save to file with `Ctrl+S`. [js/persistence.js]
