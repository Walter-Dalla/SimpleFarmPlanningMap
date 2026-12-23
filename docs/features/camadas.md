---
aliases: [camadas, camada atual, camada futuro, filtro de camadas, visibilidade]
---
# Camadas e visibilidade

Cada forma, porta e instalação pertence à camada Atual ou Futuro (`tab`); "Ambos / Atual / Futuro" na barra superior escolhe as camadas e um olho por grupo (Construção, Árvores) no painel "Mostrar no mapa" liga e desliga o grupo. A forma aparece quando a camada E o grupo dela estão ligados e o projeto dela (ou o mapa base) não está oculto. Portas e instalações seguem a camada e têm também linha própria em "Mostrar no mapa"; as de Futuro são desenhadas mais transparentes (`FUTURE_OBJECT_ALPHA`). Réguas e fotos têm só a linha própria. Um elemento escondido continua selecionado, e o painel avisa com um botão para mostrá-lo; com vários selecionados, o botão tira os escondidos da seleção.

## Símbolos de entrada

- `setLayerMode`, `toggleLayer`
- `layerVisible`, `objectHiddenByProject`, `setBaseVisible`
- `state.activeLayers`
- `utilityIsVisible`
- `hiddenSelectionReason`, `hiddenSelected`, `renderHiddenNotice`, `HIDDEN_GROUP_NAMES`
- `categoryGroupKey`, `groupKeyOf`
- `getVisiblePolygons`
- `getVisibleCircles`, `circleHitTest`

## Interações

- [satelite.md](satelite.md): com a foto aparecendo, as portas ganham um contorno claro (`DOOR_HALO_COLOR`).
- [formas.md](formas.md): `drawPolygons` e `polygonHitTest` leem `getVisiblePolygons`; os círculos passam por `getVisibleCircles` em `drawCircles` e `circleHitTest`; as duas listas filtram por `layerVisible`.
- [projetos.md](projetos.md): olho de cada projeto e do mapa base.
- [fotos.md](fotos.md): `drawPhotoMarkers` segue só `activeLayers.fotos`.
- [painel-lateral.md](painel-lateral.md): o campo Camada do painel grava `tab` por `updateSelected`.
