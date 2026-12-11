---
aliases: [camadas, camada atual, camada futuro, filtro de camadas, visibilidade]
---
# Camadas e visibilidade

Cada forma pertence à camada Atual ou Futuro (`tab`); quatro botões da toolbar ligam e desligam o que aparece no mapa.

## Símbolos de entrada

- `toggleLayer`
- `state.activeLayers`
- `getVisiblePolygons`
- `drawCircles`, `circleHitTest`

## Interações

- [formas.md](formas.md): `drawPolygons` e `polygonHitTest` leem `getVisiblePolygons`; os círculos repetem o mesmo filtro em `drawCircles` e `circleHitTest`.
- [painel-lateral.md](painel-lateral.md): o campo Camada do painel grava `tab` por `updateSelected`.
