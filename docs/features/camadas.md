---
aliases: [camadas, camada atual, camada futuro, filtro de camadas, visibilidade]
---
# Camadas e visibilidade

Cada forma pertence à camada Atual ou Futuro (`tab`); "Ambos / Atual / Futuro" na barra superior escolhe as camadas e um olho por grupo (Construção, Árvores) no painel "Mostrar no mapa" liga e desliga o grupo. A forma aparece quando a camada E o grupo dela estão ligados.

## Símbolos de entrada

- `setLayerMode`, `toggleLayer`
- `layerVisible`
- `state.activeLayers`
- `getVisiblePolygons`
- `getVisibleCircles`, `circleHitTest`

## Interações

- [formas.md](formas.md): `drawPolygons` e `polygonHitTest` leem `getVisiblePolygons`; os círculos passam por `getVisibleCircles` em `drawCircles` e `circleHitTest`; as duas listas filtram por `layerVisible`.
- [painel-lateral.md](painel-lateral.md): o campo Camada do painel grava `tab` por `updateSelected`.
