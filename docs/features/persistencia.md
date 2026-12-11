---
aliases: [persistência, salvar, carregar, autosave, chacara.json, localStorage]
---
# Salvar e carregar

Exporta e importa o mapa como `chacara.json` (formato `version: 1`), salva sozinho no `localStorage` e, no Chrome/Edge, no arquivo escolhido.

## Símbolos de entrada

- `saveToJSON`, `buildSaveData`
- `triggerLoad`, `loadFromJSON`, `deserializeState`
- `reloadFromJSONFile`, `normalizeForHash`, `sortedStringify`, `simpleHash`
- `scheduleAutosave`, `tryLoadDefaultFile`, `restoreFromLocalStorage`

## Interações

- [formas.md](formas.md): `deserializeState` reconstrói os polígonos com `createPolygon`; os círculos entram como vieram no arquivo.
- [satelite.md](satelite.md): `deserializeState` recria a imagem a partir do `dataUrl`.
- [grade-e-vista.md](grade-e-vista.md): repõe `gridCols` e `gridRows`.
- [painel-lateral.md](painel-lateral.md): ao carregar, limpa a seleção e chama `renderSidebar` e `updateLegend`.
