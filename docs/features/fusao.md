---
aliases: [fusão, fundir, união de polígonos, merge]
---
# Fusão de formas

Une a forma selecionada a uma segunda forma clicada; o resultado é um polígono novo que herda as propriedades da primeira.

## Símbolos de entrada

- `enterMergeMode`, `cancelMergeMode`, `mergeSelectedWith`
- `computePolygonUnion`, `shapeToVerts`, `segIntersectU`, `ensureSameWinding`

## Interações

- [formas.md](formas.md): usa `findShapeById`, `createPolygon`, `addPolygon`, `deletePolygon`, `deleteCircle` e `pointInPolygon`; o clique da segunda forma chega pelo `mousedown` com `state.mergeMode`.
- [painel-lateral.md](painel-lateral.md): o botão de fusão vive no painel e `renderSidebar` o restaura ao cancelar.
