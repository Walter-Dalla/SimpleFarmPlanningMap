---
aliases: [camadas, camada atual, camada futuro, filtro de camadas, visibilidade]
---
# Camadas e visibilidade

Cada forma pertence à camada Atual ou Futuro (`tab`); "Ambos / Atual / Futuro" na barra superior escolhe as camadas e um olho por grupo (Construção, Árvores) no painel "Mostrar no mapa" liga e desliga o grupo. A forma aparece quando a camada E o grupo dela estão ligados e o projeto dela (ou o mapa base) não está oculto. Réguas, instalações e fotos têm linha própria em "Mostrar no mapa".

## Símbolos de entrada

- `setLayerMode`, `toggleLayer`
- `layerVisible`, `objectHiddenByProject`, `setBaseVisible`
- `state.activeLayers`
- `getVisiblePolygons`
- `getVisibleCircles`, `circleHitTest`

## Interações

- [formas.md](formas.md): `drawPolygons` e `polygonHitTest` leem `getVisiblePolygons`; os círculos passam por `getVisibleCircles` em `drawCircles` e `circleHitTest`; as duas listas filtram por `layerVisible`.
- [projetos.md](projetos.md): olho de cada projeto e do mapa base.
- [fotos.md](fotos.md): `drawPhotoMarkers` segue só `activeLayers.fotos`.
- [painel-lateral.md](painel-lateral.md): o campo Camada do painel grava `tab` por `updateSelected`.
