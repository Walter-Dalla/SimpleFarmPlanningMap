---
aliases: [painel lateral, sidebar, propriedades da forma, legenda]
---
# Painel lateral e legenda

Dois painéis fixos de 280 px. O esquerdo, "Mostrar no mapa", tem os grupos com contagem e olho, satélite, grade e a legenda. O direito, "Elemento selecionado", edita as propriedades da forma selecionada (nome, categoria, status, camada, cor, raio, notas) com pílulas marcadas por `markPills`.

## Símbolos de entrada

- `renderSidebar`, `updateLegend`, `markPills`
- `updateSelected`, `applyDefaultColor`, `updateCircleRadius`
- `CATEGORY_DEFAULTS`, `CATEGORY_LABELS`

## Interações

- [formas.md](formas.md): `updateSelected` despacha para `updatePolygon` ou `updateCircle`.
- [fusao.md](fusao.md): o painel abre o modo de fusão com `enterMergeMode`.
- [grade-e-vista.md](grade-e-vista.md): os campos de colunas e linhas da grade ficam no mesmo painel.
- [satelite.md](satelite.md): os controles de visibilidade e opacidade ficam no mesmo painel.
