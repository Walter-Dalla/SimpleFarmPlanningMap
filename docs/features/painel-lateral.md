---
aliases: [painel lateral, sidebar, propriedades da forma, legenda]
---
# Painel lateral e legenda

Edita as propriedades da forma selecionada (nome, categoria, status, camada, cor, raio, descrição) e mostra a legenda com a contagem por categoria.

## Símbolos de entrada

- `renderSidebar`, `updateLegend`
- `updateSelected`, `applyDefaultColor`, `updateCircleRadius`
- `CATEGORY_DEFAULTS`, `CATEGORY_LABELS`

## Interações

- [formas.md](formas.md): `updateSelected` despacha para `updatePolygon` ou `updateCircle`.
- [fusao.md](fusao.md): o painel abre o modo de fusão com `enterMergeMode`.
- [grade-e-vista.md](grade-e-vista.md): os campos de colunas e linhas da grade ficam no mesmo painel.
- [satelite.md](satelite.md): os controles de visibilidade e opacidade ficam no mesmo painel.
