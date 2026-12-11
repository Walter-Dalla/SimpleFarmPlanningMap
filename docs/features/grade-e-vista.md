---
aliases: [grade, célula, zoom, pan, mover mapa, ajustar vista, coordenadas]
---
# Grade e vista

A grade de células de 30 cm, as conversões entre tela, mundo e célula, e a navegação do mapa (zoom, pan, ajustar).

## Símbolos de entrada

- `applyGridSize`, `updateGridHint`
- `screenToWorld`, `worldToScreen`, `snapToGrid`, `cellToWorld`, `canvasPos`
- `zoomAt`, `fitView`, `resizeCanvas`
- `render`, `scheduleRender`
- `drawGridLines`, `drawBorderLabels`, `drawScaleIndicator`, `updateCoordDisplay`
- `CELL_PX`, `MIN_ZOOM`, `MAX_ZOOM`

## Interações

- [satelite.md](satelite.md): `drawSatellite` estica a imagem sobre `gridCols` × `gridRows`.
- [persistencia.md](persistencia.md): `gridCols` e `gridRows` entram no arquivo salvo; `deserializeState` os repõe e chama `updateGridHint`.
