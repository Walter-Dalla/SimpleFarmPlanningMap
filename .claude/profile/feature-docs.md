# Profile of /wh:feature-docs

## Folder
`docs/features/README.md` (index) + `docs/features/<feature>.md`. Language: Portuguese, like the `README.md`. [docs/features]
Line limits: file ~50, index ~80. [template default]

## Format
File name in kebab-case, no accents (`docs/features/grade-e-vista.md`). [docs/features]
Frontmatter: `aliases: [a, b, c]` on a single line; the prompt-graph hook reads only that form. [prompt_graph.py]
Links: relative `[x.md](x.md)` between notes of the folder; identifiers and every other path in backticks. [docs/features]

## Template
Frontmatter `aliases`, `# Title`, one summary line, `## Símbolos de entrada` (identifiers in backticks), `## Interações` (one line per linked feature). [docs/features/formas.md]
The hook finds the sections by those two names and `## Armadilhas` in the glossary. [prompt_graph.py]

## Rule sources
`README.md` — user-visible behaviour and the saved file format. [README]
`docs/GLOSSARY.md` — names and pitfalls. [docs/GLOSSARY.md]
Status/roadmap: —. Changelog: —.

## Layers
One layer, the client: `js/*.js` (global functions) and the handlers in `index.html`; gather with `grep`/`Read` (`_common § Navigation`). [index.html]
Names to cite: the global function or constant, or `state.<field>`; no path or line. [docs/features]

## Index
One part: the table (file, feature, keywords). It changes when a feature is born, renamed or removed, or gains a word the owner uses for it. [docs/features/README.md]

## Verification
`wc -l docs/features/*.md` [template default]
