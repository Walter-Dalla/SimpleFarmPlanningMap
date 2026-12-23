---
aliases: [persistência, salvar, carregar, autosave, chacara.json, localStorage]
---
# Salvar e carregar

Exporta e importa o mapa base como `chacara.json` (`version: 2`, lê também `version: 1`) com o manifesto dos projetos, mais um `projeto-<nome>.json` por projeto; salva sozinho no `localStorage` e, no Chrome/Edge, no arquivo escolhido.

## Símbolos de entrada

- `saveToJSON`, `buildSaveData`, `writeSaveTarget`
- `registerDocSection`, `onDocChange`, `buildAutosaveData`, `slimAutosaveData`
- `triggerLoad`, `loadFromJSON`, `deserializeState`
- `replaceBaseMap`, `baseMapError`, `loadListedProjectFiles`, `autosaveProjectFiles`
- `reloadFromJSONFile`, `normalizeForHash`, `sortedStringify`, `simpleHash`
- `scheduleAutosave`, `tryLoadDefaultFile`, `loadDefaultFile`, `blockEditing`, `restoreFromLocalStorage`
- `askLocalOrFolder`, `locallyChangedProjects`, `sameSatelliteImage`, `applyLocalAutosave`, `applyLocalView`
- `allImagesPresent`, `satelliteKept`, `_satelliteUnknown`

## Invariantes

- Cada parte nova do documento entra no salvar, no autosave e no desfazer por `registerDocSection`.
- Só um cancelamento real (`AbortError`) interrompe o salvar; outro erro da janela de salvar baixa o arquivo.
- "Carregar" e "Recarregar JSON" passam por `replaceBaseMap`: com projeto alterado, perguntam antes de descartar.
- Por HTTP, um projeto listado cujo arquivo não abre volta do autosave, marcado como alterado.
- Na abertura por HTTP, autosave mais novo que a pasta e diferente dela abre a pergunta "alterações locais ou arquivos da pasta"; até a resposta nada é aplicado e o autosave fica parado (`_autosaveHeld`).
- Um campo novo com valor padrão precisa contar como igual ao ausente em `normalizeForHash` e em `locallyChangedProjects`; senão um arquivo antigo abre a pergunta sem motivo.
- Na abertura por HTTP a edição fica bloqueada (`blockEditing`) até a leitura da pasta terminar, com ou sem erro: a carga troca o documento, e o que fosse desenhado se perderia.
- Projeto ativo e olho dos projetos são vista, não conteúdo: sozinhos não abrem a pergunta, e a vista do navegador fica por cima dos arquivos da pasta (`applyLocalView`).
- O autosave leva duas marcas que nunca vão para arquivo, e só o `false` literal garante: `reduced`, o satélite e todas as imagens citadas; `satelliteReduced`, só o satélite. Sem a garantia, "Usar alterações locais" completa com a pasta o que falta: o satélite por `satelliteKept`, as imagens por `reduced`. Assim, uma imagem que nenhum arquivo tem não traz de volta um satélite removido.
- A migração para "Sem projeto" feita pela carga da pasta não é gravada no autosave.

## Interações

- [projetos.md](projetos.md): manifesto, arquivos por projeto e galeria.
- [especies.md](especies.md), [fotos.md](fotos.md): seções `species`, `photos` e `images`.

- [formas.md](formas.md): `deserializeState` reconstrói os polígonos com `createPolygon`; os círculos entram como vieram no arquivo.
- [satelite.md](satelite.md): `deserializeState` recria a imagem a partir do `dataUrl`.
- [grade-e-vista.md](grade-e-vista.md): repõe `gridCols` e `gridRows`.
- [painel-lateral.md](painel-lateral.md): ao carregar, limpa a seleção e chama `renderSidebar` e `updateLegend`.
