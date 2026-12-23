# Profile of /wh:implementation

## Commands
build: —
suite: `python3 tests/check_run.py && python3 tests/run.py --jobs 4` [pending-026-028]
typecheck: `for f in js/*.js js/ui/*.js; do node --check "$f" || exit 1; done && python3 check_globals.py` [owner; js/ui added by pending-001-006 retro; check_globals by pending-008-020]
service: `python3 -m http.server <port>` [README]
health: `curl -fsS -o /dev/null http://127.0.0.1:<port>/index.html` [index.html]

## Build
No build: the browser loads `index.html` and the scripts as they are. [README]

## Tests
Area: `python3 tests/run.py <name…>`; a name is a file of `tests/steps/` (page opened from disk) or `tests/http/` (served with a data folder); format in the header of `tests/run.py`. Needs Node 22 and a Chromium. [pending-006-025] `--jobs N` runs N files at a time, output in name order. [pending-026-028] `--page <file>` runs the same files on another page of the root, e.g. `mapa-chacara.html`. [pending-026-028] A `tests/http` scenario may start from `tests/fixtures/pasta.json` with `"base": "pasta"`. [pending-026-028]
A prototype measurement takes the shape of a `tests/http/*.json` or `tests/steps/*.json` file, so a lane can copy it as its test. [pending-006-025]
Suite: the `suite` key of § Commands (`tests/check_run.py` proves the runner fails when it must). CI runs it on every PR: `.github/workflows/ci.yml`. [pending-006-025]
Acceptance of an item = the `typecheck` key green plus its behaviour in a test of `tests/`. [pending-006-025]

## Checks
The `typecheck` key of § Commands: per item. It catches syntax errors, a top-level name declared by two scripts, a `js/` file no `<script>` loads and a name cited in `docs/GLOSSARY.md` or `docs/features/` that no script has (`check_globals.py`); a global used before its script loads passes it. [owner]
Script order: a new `js/` file needs its `<script>` tag in `index.html`, after the files whose globals it uses at load time. End of lane. [index.html]

## Disposable service
The `service` key serves the worktree root; stop it with `kill <pid>`. [README]
No server state. The app state is the browser's `localStorage` per origin, so each port starts empty; a worktree has no `./chacara.json` (gitignored), so nothing auto-loads. [js/persistence.js]

## Contract
The saved file, `version: 2` (base `chacara.json` with a `projects` manifest, plus one `projeto-<nome>.json` per project, `kind: 'project'`; old version-1 files still load): written by `buildSaveData`, read by `deserializeState`; the owner's existing `./chacara.json` and `localStorage` must keep loading. [js/persistence.js]
Documented in `README.md` (section "Formato chacara.json"). [README]
`localStorage` keys `chacara_autosave` and `chacara_autosave_ts`. [js/persistence.js]
A new persisted field with a default must compare equal to an absent one in `normalizeForHash` and `locallyChangedProjects`; otherwise an old file opens the startup question. [pending-008-020]
Startup and autosave tests: `tests/http/abertura-*.json`, `tests/steps/abertura-local-ou-pasta.json`. [pending-006-025]

## Union files
`index.html` `js/state.js` [owner]

## Protected files
`CLAUDE.md`, `.claude/profile/`, `.claude/agents/`, `docs/features/`, `docs/GLOSSARY.md`. [owner]

## Enricher reading
Always: `CLAUDE.md`, `docs/features/README.md`, `docs/GLOSSARY.md`. [CLAUDE.md]
When the task touches saving or loading: `README.md` (sections "Salvar e carregar" and "Formato chacara.json"). [README]
Code index before any grep: the feature file's "Símbolos de entrada" (no CodeGraph index: `_common § Navigation`). [docs/features]

## Visual or e2e QA
`node <PLUGIN_ROOT>/skills/qa-visual/scripts/cdp.mjs <steps.json> --console show` against `file://<worktree>/index.html` (headless Chromium from `~/.cache/ms-playwright`); run the layout scenarios of the touched areas. [sync-mockup-v2 retro]
Folder fixtures (`chacara.json`, `projeto-*.json`) carry every key the app saves; a hand-written file that lacks some can open the startup question. [pending-008-020] So can a hand-written shape without the defaults the page adds (`category`, `color`, `createdAt`, `wall`): start from `tests/fixtures/pasta.json`. [pending-026-028]
Persistence touched: also run save → reload (Carregar / Recarregar JSON) → restart over HTTP with a changed project and a missing project file; no unsaved project work may be lost. [pending-001-006 retro]

## Closing docs
Changelog: —. Feature status: —. Conventions: —.
Owner's open items: `pending/`. [_common § Docs]
Glossary: `docs/GLOSSARY.md`. Feature map: `/wh:feature-docs`. Cleanup: `/wh:cleanup`. [_common § Docs]
User-visible change (tool, shortcut, field, file format): `README.md`. [README]

## Report
`docs/reports/<date>-<slug>.md` [template default]

## Models
—

## Worktree commands
—
