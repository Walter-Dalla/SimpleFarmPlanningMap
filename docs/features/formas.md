---
aliases: [formas, polígono, círculo, desenhar, vértices]
---
# Desenho e edição de formas

Criar, selecionar, mover, redimensionar e apagar polígonos e círculos no canvas, com vértices presos à grade.

## Símbolos de entrada

- `createPolygon`, `addPolygon`, `updatePolygon`, `deletePolygon`
- `createCircle`, `addCircle`, `updateCircle`, `deleteCircle`, `updateCircleRadius`
- `finalizePolygon`, `deleteSelected`, `state.vertexDrag`
- `polygonHitTest`, `circleHitTest`, `findShapeById`, `findSelected`
- `drawPolygon`, `drawCircle`, `drawDrawingPreview`
- `setTool`

## Interações

- [grade-e-vista.md](grade-e-vista.md): `snapToGrid` e `screenToWorld` convertem o mouse em célula.
- [camadas.md](camadas.md): a forma nova nasce em `futuro` quando só esse filtro está ligado; o clique só acerta formas visíveis.
- [painel-lateral.md](painel-lateral.md): selecionar chama `renderSidebar`; criar e apagar chamam `updateLegend`.
- [persistencia.md](persistencia.md): toda mudança chama `scheduleAutosave`.
- [projetos.md](projetos.md), [especies.md](especies.md): `projectId` e `speciesId` são campos extras da forma (`SHAPE_EXTRA_FIELDS`, `copyShapeExtras`).
