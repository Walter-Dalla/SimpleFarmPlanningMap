# Common profile

## Clone
—

## Toolchain
No build tool and no package manager: plain HTML, CSS and JS loaded by the browser. [README]
Python is `python3` (no `python` on PATH here; the README writes `python -m http.server 8080`). [which]
Local HTTP: `curl`. Syntax check: `node --check` (Node 22 on PATH; the app itself never needs Node). [which]
Kill a process: `kill <pid>`. [linux]

## Git
Main branch: `main`. PR remote: `origin` (github.com/Walter-Dalla/SimpleFarmPlanningMap). [git remote]
Protected branches: —
Checkout shared with other sessions: `git branch --show-current` before committing or switching branch. [template]

## Ports
The owner's (never used by a skill): `8080`. [README]
Range for the `/wh:implementation` agents (6 ports): `8100–8105`. [owner]
Visual/e2e QA: from `8108` up (first free one). [owner]

## Navigation
`.codegraph/` absent: `grep`/`Read` over `js/*.js`, `js/ui/*.js` and `index.html`. [ls]
Every function is a global in one shared scope (a duplicate name silently replaces the earlier one); callers also live in the inline `onclick`/`oninput` handlers of the `js/ui/` fragments, so grep there too. [pending-001-006]
Entry symbols per area: `docs/features/README.md`. [docs/features]

## Docs
`CLAUDE.md` — repo map: layers, how to run, which doc to read.
`README.md` — user doc: tools, shortcuts, shape properties, the saved file format. Still names the page `mapa_chacara.html`.
`docs/GLOSSARY.md` — business name ↔ identifier, and the pitfalls.
`docs/features/README.md` — feature map (index + one file per feature).
`pending/` — the owner's open items and the intake of `/wh:implementation` (local, gitignored).
`retro/` — retros saved by `/wh:retro` (local, gitignored).

## Limits
`./chacara.json` at the root: the owner's saved map, gitignored; never read, edited or deleted by an agent. [.gitignore]
The owner's browser `localStorage` (keys `chacara_autosave`, `chacara_autosave_ts`) on port `8080` and on the page opened from disk: an agent serves on its own port, which is another origin. [js/persistence.js]
No production, no server, no secrets. [README]
